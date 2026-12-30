-- The position trigger runs *before* rwa_confirm_contribution increments the pool.
-- Advance credit on the actual aggregate write, including single-payment funding.
create function public.rwa_sync_funded_credit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.rwa_credit_assets set state = 'partially_funded'
  where id = new.credit_asset_id and state in ('issued', 'active');
  if new.funded_principal_units = new.target_principal_units then
    update public.rwa_credit_assets set state = 'fully_funded'
    where id = new.credit_asset_id and state = 'partially_funded';
  end if;
  return new;
end;
$$;
revoke execute on function public.rwa_sync_funded_credit() from public, anon, authenticated;
create trigger rwa_sync_funded_credit after update of funded_principal_units on public.rwa_assets
  for each row when (new.credit_asset_id is not null and new.lifecycle = 'open'
    and new.funded_principal_units > old.funded_principal_units)
  execute function public.rwa_sync_funded_credit();

-- Preserve the funding lock while allowing the supplier's normal shipment action.
-- Completion belongs to the verified last redemption, never an indexer refresh.
create or replace function public.enforce_rwa_funding_authority() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (old.funding_mode is distinct from 'rwa' and new.funding_mode is distinct from 'rwa')
     or auth.jwt() ->> 'role' = 'service_role' then
    return new;
  end if;
  if (new.funding_mode, new.investor_id, new.funded_at, new.funding_tx_hash,
      new.rwa_asset_row_id, new.escrow_contract_address)
     is distinct from
     (old.funding_mode, old.investor_id, old.funded_at, old.funding_tx_hash,
      old.rwa_asset_row_id, old.escrow_contract_address) then
    raise exception 'RWA funding columns are server-authorised' using errcode = '42501';
  end if;
  if new.status is distinct from old.status and not (
    old.status = 'funded' and new.status = 'in_progress'
    and old.shipped_at is null and new.shipped_at is not null
    and (exists (select 1 from public.supplier_companies where id = old.supplier_id and owner_id = auth.uid())
      or exists (select 1 from public.profiles where id = auth.uid() and user_type = 'admin'))
  ) then
    raise exception 'RWA funding status is server-authorised' using errcode = '42501';
  end if;
  return new;
end;
$$;

-- Serialize redemptions for the entire credit so simultaneous final releases
-- cannot each see the other position as still active. One tranche per position.
create or replace function public.rwa_redeem_position(
  p_position_id uuid, p_amount_atomic bigint, p_network text, p_registry_contract text,
  p_tx_hash text, p_operation_or_event_id text, p_ledger_seq bigint
) returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_credit public.rwa_credit_assets%rowtype;
  v_settlement uuid;
begin
  perform public.rwa_assert_backend_actor();
  select c.* into v_credit from public.rwa_credit_assets c
    join public.rwa_investor_positions p on p.credit_asset_id = c.id
    join public.rwa_assets a on a.id = c.pool_asset_row_id
    join public.deals d on d.id = c.deal_id and d.rwa_asset_row_id = a.id
    where p.id = p_position_id and c.network = p_network and c.registry_contract = p_registry_contract
      and a.lifecycle = 'settled' and d.delivered_at is not null
    for update of c;
  if not found then
    raise exception 'position_not_ready' using errcode = '23514';
  end if;

  select id into v_settlement from public.rwa_position_settlements
    where position_id = p_position_id and tx_hash = p_tx_hash
      and network = p_network and registry_contract = p_registry_contract
      and operation_or_event_id = p_operation_or_event_id and ledger_seq = p_ledger_seq
      and amount_atomic = p_amount_atomic;
  if found then return v_settlement; end if;

  if v_credit.state not in ('fully_funded', 'settling') or not exists (
    select 1 from public.rwa_investor_positions where id = p_position_id and state = 'active'
  ) then
    raise exception 'position_not_active' using errcode = '23514';
  end if;
  v_settlement := public.rwa_record_position_settlement(
    p_position_id, 'principal', p_amount_atomic, p_network, p_registry_contract,
    p_tx_hash, p_operation_or_event_id, p_ledger_seq, now()
  );
  update public.rwa_investor_positions set state = 'settled', reconciliation_state = 'reconciled'
    where id = p_position_id;
  update public.rwa_credit_assets set state = 'settling'
    where id = v_credit.id and state = 'fully_funded';

  update public.deals d set repayment_milestones = (
    select coalesce(jsonb_agg(
      case when m ->> 'positionId' = p_position_id::text
        then m || '{"released":true}'::jsonb else m end order by ord
    ), '[]'::jsonb)
    from jsonb_array_elements(d.repayment_milestones) with ordinality as x(m, ord)
  ) where d.id = v_credit.deal_id;

  if not exists (select 1 from public.rwa_investor_positions
                 where credit_asset_id = v_credit.id and state not in ('settled', 'cancelled')) then
    update public.rwa_credit_assets set state = 'settled' where id = v_credit.id;
    insert into public.rwa_issuance_events (credit_asset_id, event_type, payload)
      values (v_credit.id, 'settled', jsonb_build_object('tx_hash', p_tx_hash));
    update public.deals set status = 'completed', repayment_status = 'released',
      escrow_status = 'completed', completed_at = coalesce(completed_at, now()), updated_at = now()
      where id = v_credit.deal_id;
  end if;
  return v_settlement;
end;
$$;

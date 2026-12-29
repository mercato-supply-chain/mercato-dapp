-- Keep both ends of the deal/pool link and the investor's funding evidence.
-- Take the locks in one transaction, with a short wait on busy deployments.
set local lock_timeout = '5s';

alter table public.deals
  drop constraint deals_rwa_asset_row_id_fkey,
  add constraint deals_rwa_asset_row_id_fkey
    foreign key (rwa_asset_row_id) references public.rwa_assets(id) on delete restrict;

alter table public.rwa_assets
  drop constraint rwa_assets_deal_id_fkey,
  add constraint rwa_assets_deal_id_fkey
    foreign key (deal_id) references public.deals(id) on delete restrict;

alter table public.rwa_contributions
  drop constraint rwa_contributions_asset_row_id_fkey,
  add constraint rwa_contributions_asset_row_id_fkey
    foreign key (asset_row_id) references public.rwa_assets(id) on delete restrict,
  drop constraint rwa_contributions_investor_id_fkey,
  add constraint rwa_contributions_investor_id_fkey
    foreign key (investor_id) references public.profiles(id) on delete restrict;

alter table public.rwa_positions
  drop constraint rwa_positions_asset_row_id_fkey,
  add constraint rwa_positions_asset_row_id_fkey
    foreign key (asset_row_id) references public.rwa_assets(id) on delete restrict,
  drop constraint rwa_positions_investor_id_fkey,
  add constraint rwa_positions_investor_id_fkey
    foreign key (investor_id) references public.profiles(id) on delete restrict;

alter table public.rwa_receipts
  drop constraint rwa_receipts_asset_row_id_fkey,
  add constraint rwa_receipts_asset_row_id_fkey
    foreign key (asset_row_id) references public.rwa_assets(id) on delete restrict,
  drop constraint rwa_receipts_investor_id_fkey,
  add constraint rwa_receipts_investor_id_fkey
    foreign key (investor_id) references public.profiles(id) on delete restrict;

-- Support parent-row checks without scanning the evidence tables.
create index idx_rwa_positions_asset_row on public.rwa_positions (asset_row_id);
create index idx_rwa_receipts_asset_row on public.rwa_receipts (asset_row_id);
create index idx_rwa_receipts_investor on public.rwa_receipts (investor_id);
create index idx_rwa_issuance_events_actor on public.rwa_issuance_events (actor_profile_id);
create index idx_rwa_issuance_attempts_credit on public.rwa_issuance_attempts (credit_asset_id);
create index idx_rwa_payout_intents_deal on public.rwa_repayment_payout_intents (deal_id);

-- Preserve RLS-filtered reads, including the invoker's reservation count in
-- rwa_get_asset_state. Issuance attempts are exclusively server-side.
revoke all on public.rwa_assets, public.rwa_contributions, public.rwa_positions,
  public.rwa_receipts, public.rwa_issuance_attempts from public, anon, authenticated;
grant select on public.rwa_assets, public.rwa_contributions, public.rwa_positions,
  public.rwa_receipts to anon, authenticated;
grant select, insert, update on public.rwa_issuance_attempts to service_role;

-- The application verifies the actor and chain evidence before calling these
-- operations with a service client. PUBLIC grants would bypass role revocations.
revoke execute on function
  public.assert_rwa_writer(),
  public.rwa_reserve_contribution(uuid,text,uuid,uuid,text,bigint,integer),
  public.rwa_record_submission(uuid,text,integer),
  public.rwa_confirm_contribution(uuid,text,text,integer,integer,text,bigint,bigint,bigint,bigint,text,integer),
  public.rwa_mark_attempt_failed(uuid,text),
  public.rwa_mark_supplier_paid(uuid,text,integer),
  public.rwa_record_refund(uuid,integer,text,bigint,integer)
from public, anon, authenticated;
grant execute on function
  public.rwa_reserve_contribution(uuid,text,uuid,uuid,text,bigint,integer),
  public.rwa_record_submission(uuid,text,integer),
  public.rwa_confirm_contribution(uuid,text,text,integer,integer,text,bigint,bigint,bigint,bigint,text,integer),
  public.rwa_mark_attempt_failed(uuid,text),
  public.rwa_mark_supplier_paid(uuid,text,integer),
  public.rwa_record_refund(uuid,integer,text,bigint,integer)
to service_role;

-- Trigger execution does not require direct EXECUTE for the calling user.
alter function public.touch_rwa_repayment_payout_intent() set search_path = '';
revoke execute on function
  public.enforce_rwa_credit_asset_immutability(),
  public.enforce_rwa_deal_delete_rules(),
  public.enforce_rwa_evidence_append_only(),
  public.enforce_rwa_funding_authority(),
  public.enforce_rwa_opt_in_before_issuance(),
  public.enforce_rwa_position_immutability(),
  public.enforce_rwa_terms_locked(),
  public.enforce_deal_terms_edit_rules(),
  public.rwa_mirror_pool_position(),
  public.touch_rwa_repayment_payout_intent()
from public, anon, authenticated;

-- Keep the original privilege checks and policy dependencies on the same
-- function OIDs outside the Data API. Expose only invoker entry points with
-- identical argument names, return columns and volatility for PostgREST.
create schema rwa_private;
revoke all on schema rwa_private from public, anon, authenticated;
grant usage on schema rwa_private to anon, authenticated, service_role;

do $migration$
declare
  fn regprocedure;
  meta record;
  callers text;
begin
  foreach fn in array array[
    'public.rwa_is_admin()'::regprocedure,
    'public.rwa_is_deal_party(uuid)'::regprocedure,
    'public.rwa_is_asset_party(uuid)'::regprocedure,
    'public.rwa_issue_credit_asset(uuid,text,text,text,text,text,smallint,bigint,bigint,bigint,integer,integer,jsonb,jsonb,text,text,text,bigint,jsonb)'::regprocedure,
    'public.rwa_activate_issuance(uuid)'::regprocedure,
    'public.admin_get_rwa_issuance(uuid)'::regprocedure,
    'public.rwa_get_my_positions()'::regprocedure,
    'public.get_rwa_deal_summary(uuid)'::regprocedure
  ] loop
    select proname, pg_get_function_arguments(oid) as args,
      pg_get_function_result(oid) as result, oidvectortypes(proargtypes) as types,
      case provolatile when 's' then 'stable' else 'volatile' end as volatility,
      (select string_agg('$' || i, ', ' order by i) from generate_series(1, pronargs) i) as params
    into strict meta from pg_proc where oid = fn;

    callers := case when meta.proname = 'get_rwa_deal_summary'
      then 'anon, authenticated, service_role' else 'authenticated, service_role' end;

    execute format('alter function public.%I(%s) set schema rwa_private', meta.proname, meta.types);
    execute format('alter function rwa_private.%I(%s) set search_path = pg_catalog, public, pg_temp',
      meta.proname, meta.types);
    execute format(
      'create function public.%I(%s) returns %s language sql %s security invoker set search_path = %L as %L',
      meta.proname, meta.args, meta.result, meta.volatility, '',
      format('select * from rwa_private.%I(%s)', meta.proname, meta.params)
    );
    execute format(
      'revoke execute on function public.%1$I(%2$s), rwa_private.%1$I(%2$s) from public, anon, authenticated',
      meta.proname, meta.types
    );
    execute format(
      'grant execute on function public.%1$I(%2$s), rwa_private.%1$I(%2$s) to %3$s',
      meta.proname, meta.types, callers
    );
  end loop;
end;
$migration$;

notify pgrst, 'reload schema';

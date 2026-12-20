-- Read-only full-portfolio aggregates. The UI fetches independent bounded pages;
-- neither the API row cap nor the chosen page can change these calculations.
create index if not exists idx_deals_investor_active_page
  on public.deals (investor_id, funded_at desc, id)
  where status in ('funded', 'in_progress');
create index if not exists idx_rwa_investor_positions_page
  on public.rwa_investor_positions (investor_profile_id, id);

create or replace function public.get_investor_portfolio_rollups(p_investor_id uuid)
returns table (
  allocation jsonb,
  maturities jsonb,
  maturity_principal numeric,
  maturity_yield numeric,
  rwa_total bigint,
  rwa_principal_atomic text,
  rwa_units_atomic text,
  rwa_settled_atomic text
)
language plpgsql
stable
security invoker
set search_path = ''
as $$
begin
  -- Deals can be publicly visible. RLS alone is not sufficient to make this
  -- aggregate API private to the investor whose portfolio is requested.
  if p_investor_id is null or auth.uid() is null or auth.uid() <> p_investor_id then
    raise exception 'Investor portfolio access denied' using errcode = '42501';
  end if;

  return query
  with active as (
    select d.id, d.pyme_id,
      coalesce(nullif(p.company_name, ''), nullif(p.full_name, ''), nullif(p.contact_name, '')) as smb_name,
      coalesce(nullif(d.product_name, ''), nullif(d.title, '')) as title,
      coalesce(d.contribution_amount, d.amount) as principal,
      d.interest_rate, d.term_days,
      case when d.term_days > 0 and d.interest_rate > 0
        then round(coalesce(d.contribution_amount, d.amount) * d.interest_rate / 100, 2)
        else 0 end as expected_yield,
      case when d.funded_at is not null and d.term_days > 0
        then d.funded_at + d.term_days * interval '24 hours' end as maturity_date
    from public.deals d
    left join public.profiles p on p.id = d.pyme_id
    where d.investor_id = p_investor_id and d.status in ('funded', 'in_progress')
  ), grouped as (
    select coalesce(a.pyme_id::text, '__unknown__') as id,
      max(a.smb_name) as label, sum(a.principal) as amount, count(*) as deal_count
    from active a group by a.pyme_id
  ), ranked as (
    select g.*, row_number() over (order by g.amount desc, g.id) as rank
    from grouped g
  ), slices as (
    select r.id, r.label, r.amount, r.deal_count, r.rank from ranked r where r.rank <= 5
    union all
    select '__other__', 'Other', sum(r.amount), sum(r.deal_count), 6
    from ranked r where r.rank > 5 having count(*) > 0
  ), upcoming as (
    select a.* from active a where a.maturity_date is not null
    order by a.maturity_date, a.id limit 6
  ), position_totals as (
    select count(*) as total,
      coalesce(sum(p.confirmed_principal_atomic), 0)::text as principal,
      coalesce(sum(p.units_atomic), 0)::text as units,
      coalesce(sum(p.confirmed_principal_atomic) filter (where p.state = 'settled'), 0)::text as settled
    from public.rwa_investor_positions p where p.investor_profile_id = p_investor_id
  )
  select
    coalesce((select jsonb_agg(jsonb_build_object(
      'id', s.id, 'label', s.label, 'amount', s.amount, 'dealCount', s.deal_count,
      'percent', case when (select sum(a.principal) from active a) > 0
        then s.amount * 100 / (select sum(a.principal) from active a) else 0 end
    ) order by s.rank) from slices s), '[]'::jsonb),
    coalesce((select jsonb_agg(jsonb_build_object(
      'id', u.id, 'title', u.title, 'smb_name', u.smb_name,
      'principal', u.principal, 'interest_rate', u.interest_rate, 'term_days', u.term_days,
      'maturity_date', u.maturity_date
    ) order by u.maturity_date, u.id) from upcoming u), '[]'::jsonb),
    coalesce((select sum(a.principal) from active a where a.maturity_date is not null), 0),
    coalesce((select sum(a.expected_yield) from active a where a.maturity_date is not null), 0),
    t.total, t.principal, t.units, t.settled
  from position_totals t;
end;
$$;

revoke all on function public.get_investor_portfolio_rollups(uuid) from public, anon;
grant execute on function public.get_investor_portfolio_rollups(uuid) to authenticated;

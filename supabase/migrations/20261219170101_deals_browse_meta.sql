-- Aggregate before PostgREST applies its row limit. SECURITY INVOKER keeps
-- the same deals visibility as the caller's paginated marketplace query.
create or replace function public.deals_browse_meta()
returns table (
  total bigint,
  open_count bigint,
  expired bigint,
  active bigint,
  completed bigint,
  total_value numeric,
  categories text[]
)
language sql
stable
security invoker
set search_path = ''
as $$
  -- now() is fixed for the transaction. Open includes extended windows.
  select
    count(*),
    count(*) filter (where seeking and (funding_expires_at is null or funding_expires_at > now())),
    count(*) filter (where seeking and funding_expires_at <= now()),
    count(*) filter (where status in ('funded', 'in_progress')),
    count(*) filter (where status in ('completed', 'cancelled')),
    coalesce(sum(amount), 0),
    coalesce(
      array_agg(distinct category order by category) filter (where category <> ''),
      '{}'::text[]
    )
  from (
    select status, amount, category, funding_expires_at,
      status = 'seeking_funding' and investor_id is null and funded_at is null as seeking
    from public.deals
  ) as visible_deals;
$$;

revoke execute on function public.deals_browse_meta() from public;
grant execute on function public.deals_browse_meta() to anon, authenticated;

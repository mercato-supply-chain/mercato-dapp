-- Apply the fixture, then the new migration, then this file in the same scratch DB.
set role authenticated;
set request.jwt.claim.sub = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
do $$
declare r record; total numeric; deals bigint;
begin
  select * into strict r from public.get_investor_portfolio_rollups(auth.uid());
  select sum((v->>'amount')::numeric), sum((v->>'dealCount')::bigint) into total, deals
    from jsonb_array_elements(r.allocation) v;
  assert total = 750000, 'Allocation must include all 1250 A holdings';
  assert deals = 1250, 'Grouped counts must include holdings beyond API cap';
  assert jsonb_array_length(r.allocation) = 6, 'Only top five SMBs plus Other returned';
  assert (r.allocation->5->>'id') = '__other__', 'Tail groups are rolled into Other';
  assert r.maturity_principal = 750000 and r.maturity_yield = 37500, 'Complete maturity totals';
  assert jsonb_array_length(r.maturities) = 6, 'Only six earliest maturities returned';
  assert (r.maturities->0->>'id')::uuid = (select id from deals where investor_id=auth.uid() and status='funded' order by id limit 1), 'Stable maturity tie order';
  assert r.rwa_total = 1120, 'All RWA positions counted above cap';
  assert r.rwa_principal_atomic = '10088063165309912160', 'Atomic principal stays exact above JS safe integer';
  assert r.rwa_units_atomic = '1120' and r.rwa_settled_atomic = '90071992547409930', 'Full RWA totals';
  begin
    perform * from public.get_investor_portfolio_rollups('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb');
    raise exception 'Cross-investor read was permitted';
  exception when insufficient_privilege then null; end;
end $$;

set request.jwt.claim.sub = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
do $$
declare r record;
begin
  select * into strict r from public.get_investor_portfolio_rollups(auth.uid());
  assert r.maturity_principal = 400400 and r.maturity_yield = 40040, 'B sees B-only totals';
  assert jsonb_array_length(r.allocation) = 1, 'B has one SMB';
  assert r.rwa_total = 1001 and r.rwa_principal_atomic = '400400', 'B RWA totals above API cap';
  assert r.rwa_units_atomic = '2002' and r.rwa_settled_atomic = '0', 'B independent exact totals';
end $$;

set request.jwt.claim.sub = 'dddddddd-dddd-dddd-dddd-dddddddddddd';
do $$
declare r record;
begin
  select * into strict r from public.get_investor_portfolio_rollups(auth.uid());
  assert r.allocation = '[]'::jsonb and r.maturities = '[]'::jsonb, 'Empty portfolio is successful empty data';
  assert r.maturity_principal = 0 and r.rwa_total = 0, 'Empty totals are zero';
end $$;

set request.jwt.claim.sub = 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee';
do $$
declare r record;
begin
  select * into strict r from public.get_investor_portfolio_rollups(auth.uid());
  assert r.maturity_principal = 1 and r.maturity_yield = 0.13, 'Only scheduled principal and cent-rounded yields';
  assert jsonb_array_length(r.maturities) = 1, 'Non-positive terms do not create maturities';
end $$;

set request.jwt.claim.sub = '';
do $$ begin
  begin
    perform * from public.get_investor_portfolio_rollups('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa');
    raise exception 'Missing identity was permitted';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
do $$ begin
  assert not has_function_privilege('anon', 'public.get_investor_portfolio_rollups(uuid)', 'execute'), 'Anonymous execution revoked';
  assert not (select prosecdef from pg_proc where oid='public.get_investor_portfolio_rollups(uuid)'::regprocedure), 'Function must remain security invoker';
end $$;

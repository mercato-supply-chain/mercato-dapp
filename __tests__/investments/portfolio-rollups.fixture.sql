-- Run ONLY in a fresh, disposable PostgreSQL database. Minimal fixture schema;
-- no production data, no schema drops, and no transaction/issuance code.
create schema auth;
create role anon;
create role authenticated;
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema public, auth to authenticated, anon;
create table public.profiles (id uuid primary key, company_name text, full_name text, contact_name text);
create table public.deals (
  id uuid primary key, investor_id uuid, pyme_id uuid references public.profiles(id),
  title text, product_name text, status text, amount numeric, contribution_amount numeric,
  interest_rate numeric, term_days integer, funded_at timestamptz
);
create table public.rwa_investor_positions (
  id uuid primary key, investor_profile_id uuid, confirmed_principal_atomic bigint,
  units_atomic bigint, state text
);
alter table public.profiles enable row level security;
alter table public.deals enable row level security;
alter table public.rwa_investor_positions enable row level security;
create policy profile_read on public.profiles for select to authenticated using (true);
-- Marketplace deals can be public: the RPC must still enforce investor ownership.
create policy deal_read on public.deals for select to authenticated using (true);
create policy own_positions on public.rwa_investor_positions for select to authenticated
  using (investor_profile_id = (select auth.uid()));
grant select on public.profiles, public.deals, public.rwa_investor_positions to authenticated;

insert into profiles select md5('smb-' || i)::uuid, 'SMB ' || i, null, null from generate_series(1,7) i;
insert into deals
select md5('a-' || i)::uuid, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', md5('smb-' || (1 + i % 7))::uuid,
  'A deal ' || i, null, 'funded', 1000, 600, 5, 30, '2026-12-01 00:00:00Z'
from generate_series(1,1250) i;
insert into deals
select md5('b-' || i)::uuid, 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', md5('smb-1')::uuid,
  'B deal ' || i, null, 'in_progress', 1000, 400, 10, 30, '2026-11-01 00:00:00Z'
from generate_series(1,1001) i;
insert into deals values
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee1', 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', null,
  'Rounded yield', null, 'funded', 1000, 1, 12.5, 30, '2026-12-01Z'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee2', 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', null,
  'No schedule', null, 'funded', 1000, 2, 12.5, 0, '2026-12-01Z');
insert into deals values
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', null,
  'History excluded', null, 'completed', 99000000, null, 50, 30, '2020-01-01Z');
insert into rwa_investor_positions
select md5('pa-' || i)::uuid, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 9007199254740993, 1,
  case when i <= 10 then 'settled' else 'active' end from generate_series(1,1120) i;
insert into rwa_investor_positions
select md5('pb-' || i)::uuid, 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 400, 2, 'active'
from generate_series(1,1001) i;

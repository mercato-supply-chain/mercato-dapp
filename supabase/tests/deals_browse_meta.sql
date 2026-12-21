-- Run against a local test database with pgTAP. All fixtures and policy
-- changes, including the nullable category edge case, roll back together.
begin;
create extension if not exists pgtap;
select plan(6);

alter table public.deals alter column category drop not null;
create policy browse_meta_fixture on public.deals as restrictive for select to anon
  using (pyme_id = '33400000-0000-4000-8000-000000000001' and title <> 'hidden');

create policy browse_meta_other_view on public.deals as restrictive for select to authenticated
  using (pyme_id = '33400000-0000-4000-8000-000000000001' and title = 'hidden');

set local role anon;
select results_eq(
  'select * from public.deals_browse_meta()',
  $$values (0::bigint, 0::bigint, 0::bigint, 0::bigint, 0::bigint, 0::numeric, '{}'::text[])$$,
  'an empty marketplace returns one row with zeros and an empty category list'
);
reset role;

insert into auth.users (id, email, aud, role, raw_user_meta_data, instance_id, created_at, updated_at)
values ('33400000-0000-4000-8000-000000000001', 'browse334@example.test', 'authenticated',
        'authenticated', '{}', '00000000-0000-0000-0000-000000000000', now(), now());
insert into public.profiles (id, email, user_type)
values ('33400000-0000-4000-8000-000000000001', 'browse334@example.test', 'pyme')
on conflict (id) do nothing;

insert into public.deals (
  pyme_id, title, description, category, product_name, product_quantity, product_unit_price,
  supplier_name, amount, interest_rate, term_days, status, extension_count,
  funding_expires_at, funded_at, investor_id
)
select
  '33400000-0000-4000-8000-000000000001',
  case when n = 1011 then 'hidden' else 'Deal ' || n end, 'fixture',
  case n when 1 then null when 2 then '' when 1010 then 'Apples'
         when 1011 then 'Private' else 'tools' end,
  'Product', 1, 1.25, 'Supplier', case when n = 1010 then 3.75 else 1.25 end, 5, 30,
  case n when 1007 then 'funded' when 1008 then 'in_progress'
         when 1009 then 'completed' when 1010 then 'cancelled' else 'seeking_funding' end,
  case when n = 1002 then 1 else 0 end,
  case n when 1002 then now() + interval '1 day' when 1003 then now()
         when 1004 then now() - interval '1 day' end,
  case when n = 1005 then now() end,
  case when n = 1006 then '33400000-0000-4000-8000-000000000001'::uuid end
from generate_series(1, 1011) as rows(n);

set local role anon;
select is((select count(*) from public.deals_browse_meta()), 1::bigint,
          'the result stays one row beyond the API cap');
select results_eq(
  'select total, open_count, expired, active, completed from public.deals_browse_meta()',
  'values (1010::bigint, 1002::bigint, 2::bigint, 2::bigint, 2::bigint)',
  'include extended deals, expire at equality, and exclude funded or invested seekers'
);
select is((select total_value from public.deals_browse_meta()), 1265::numeric,
          'sum every visible deal including the final row beyond the cap');
select is((select categories from public.deals_browse_meta()), array['Apples', 'tools'],
          'deduplicate categories and exclude null, empty and RLS-hidden values');
reset role;

set local role authenticated;
select results_eq(
  'select total, total_value, categories from public.deals_browse_meta()',
  $$values (1::bigint, 1.25::numeric, array['Private'])$$,
  'a second caller sees only the row allowed by its own policy'
);
reset role;
select * from finish();
rollback;

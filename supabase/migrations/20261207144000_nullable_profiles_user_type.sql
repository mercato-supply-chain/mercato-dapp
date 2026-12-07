-- Pollar sign-in creates the account before onboarding chooses a role.
-- 20260520000100 was not applied on the live project, so profiles.user_type
-- stayed NOT NULL and auth.users insert failed inside handle_new_user.

alter table public.profiles
  alter column user_type drop not null;

alter table public.profiles
  drop constraint if exists profiles_user_type_check;

alter table public.profiles
  add constraint profiles_user_type_check
    check (
      user_type is null
      or user_type in ('pyme', 'investor', 'supplier', 'admin')
    );

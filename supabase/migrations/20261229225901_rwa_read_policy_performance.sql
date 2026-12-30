-- These values depend on the session, not the row. Scalar subqueries let
-- PostgreSQL compute them once per statement. Keep the original policy roles,
-- ownership predicates and per-row receipt/settlement joins.
set local lock_timeout = '5s';

alter policy rwa_contributions_select_own on public.rwa_contributions
  using (investor_id = (select auth.uid()));

alter policy rwa_positions_select_own on public.rwa_positions
  using (investor_id = (select auth.uid()));

alter policy rwa_receipts_select_own on public.rwa_receipts
  using (investor_id = (select auth.uid()));

alter policy rwa_contribution_attempts_select_own on public.rwa_contribution_attempts
  using ((select rwa_private.rwa_is_admin()) or investor_profile_id = (select auth.uid()));

alter policy rwa_investor_positions_select_own on public.rwa_investor_positions
  using ((select rwa_private.rwa_is_admin()) or investor_profile_id = (select auth.uid()));

alter policy rwa_contribution_receipts_select_own on public.rwa_contribution_receipts
  using (
    (select rwa_private.rwa_is_admin()) or exists (
      select 1 from public.rwa_contribution_attempts a
      where a.id = rwa_contribution_receipts.attempt_id
        and a.investor_profile_id = (select auth.uid())
    )
  );

alter policy rwa_position_settlements_select_own on public.rwa_position_settlements
  using (
    (select rwa_private.rwa_is_admin()) or exists (
      select 1 from public.rwa_investor_positions p
      where p.id = rwa_position_settlements.position_id
        and p.investor_profile_id = (select auth.uid())
    )
  );

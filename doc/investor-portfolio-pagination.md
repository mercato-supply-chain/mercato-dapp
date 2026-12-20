# Investor portfolio reads

`/dashboard/investments` keeps history's `page` parameter and adds independent
`activePage` and `rwaPage` parameters. Every table query is investor-filtered,
ordered deterministically (funded date plus ID for deals, ID for credit positions),
and limited to 10 rows by default. The server helper accepts at most 50 rows per
section; invalid or unsafe page inputs fall back to page 1. Each pager preserves
the other sections' selected pages. A page beyond the end remains empty and has
a Previous link. Offset pagination gives deterministic ordering for a fixed data
set; concurrent inserts/removals can move rows between pages.

Apply `20261220144333_investor_portfolio_bounded_rollups.sql` before deploying the
page changes. It adds a read-only, security-invoker RPC and two paging indexes.
The RPC explicitly requires the requested investor to equal `auth.uid()` even
when marketplace deals are broadly readable. It preserves table RLS and grants
execution only to `authenticated`. No issuance, servicing, or transaction writes
are changed.

Existing KPI totals continue to come from `get_investor_portfolio_summary`.
The new rollup RPC aggregates the complete active portfolio in PostgreSQL, then
returns at most five SMB allocations plus Other and six earliest maturity rows.
The maturity total includes all dated positive-term active holdings, with yields
rounded to cents per holding. Maturity cards use the existing JavaScript yield
formatter. Full RWA principal, units and settled principal totals are decimal
strings, so sums above JavaScript's safe integer range are not rounded. Settled
principal retains the existing `state = 'settled'` meaning; this is not a new
settlement calculation.

The helper's `rowCounts` reports rows returned by each request independently of
the exact matching counts: `summary`, `rollups`, `active`, `history`, and `rwa`.
A full default page returns **1 + 1 + 10 + 10 + 10 = 32 rows** across five requests;
the helper's maximum is **152**. Each rollup row contains at most six allocation
slices and six maturity entries. No second all-holdings fetch or client-side
full-portfolio accumulation is used. Count/aggregate queries still scan the
matching database rows; paging bounds transferred rows, not database work.

Failed lists show a labeled retry alert rather than a successful empty state.
A failed rollup shows an allocation/maturity alert without page-derived totals;
independent lists and existing KPIs remain available. A failed required KPI
summary reaches the route error boundary instead of displaying zero balances.
RWA-only portfolios remain visible even when the direct-deal count is zero.

## Regression checks

```sh
bun test __tests__/investments
bun typecheck
bun lint
bun run build
```

For SQL checks, create a **fresh disposable PostgreSQL database** and run these
files in order with `psql -v ON_ERROR_STOP=1 -d <scratch-db> -f <file>`:

1. `__tests__/investments/portfolio-rollups.fixture.sql`
2. `supabase/migrations/20261220144333_investor_portfolio_bounded_rollups.sql`
3. `__tests__/investments/portfolio-rollups.assert.sql`

The fixture creates only a minimal isolated schema. Do not run it in an existing
application database. It exercises real SQL/RLS with 1,250 active holdings and
1,120 credit positions for investor A, 1,001 of each for B, aggregate values beyond
the usual 1,000-row API cap, exact atomic sums, empty data, cent rounding, and
cross-account/anonymous access rejection. The loader test separately checks
bounded requests, exact fetched row counts, page invariance and failure handling;
render tests check navigation, alerts and RWA-only visibility.

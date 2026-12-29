# Admin queue pagination — issue #337

![Measured fixture results and rendered queue controls](admin-queue-337.png)

The image shows the actual pagination, company filters, and error components rendered with synthetic data and the application stylesheet. It is a local component/fixture report, not an authenticated production screenshot or evidence of an escrow transaction.

The fixture uses the real Supabase client with a controlled HTTP transport, 3,000 creation-eligible deals, 3,000 release-eligible deals, and a simulated 1,000-row PostgREST cap. The old loader's two capped JSON responses total **1,177,892 bytes**; the new release page returns **25 deals / 17,501 bytes** in one request (**98.51% less**). This measures uncompressed response JSON, not latency. The old layout's duplicate loader calls are excluded from that comparison.

Reproduce the measurements and rendered component markup:

```sh
QUEUE_EVIDENCE_PATH=/tmp/admin-queue-metrics.json \
QUEUE_UI_EVIDENCE_PATH=/tmp/admin-queue-ui.json \
bun test lib/admin/get-admin-queue-data.test.ts
bun lint
bun typecheck
bun run build
```

The ten focused tests cover route eligibility, every milestone on a deal page, timestamp ties in both sort directions, discovery beyond the API cap, both company filters, active-page refresh, recovery from PostgREST's out-of-range response, request errors, URL controls, and post-command refresh ordering. Nineteen existing dashboard/Stellar/trustline tests also pass. Lint completes with no errors and 44 existing warnings.

Pagination is by deal, with 25 deals per page. Filter chips reflect companies on the current page; All and sort controls remain available even when there are no results. Filter/sort changes restart pagination. Exact totals describe matching deals, not expanded milestones. The shared admin layout no longer loads both queues for navigation badges; dashboard overview reads and summary semantics stay separate from route pagination. Offset pagination has deterministic ordering for a fixed dataset; concurrent inserts/removals can shift page boundaries. Existing escrow signing, dispute, and initialization behavior is unchanged and was not exercised against live services.

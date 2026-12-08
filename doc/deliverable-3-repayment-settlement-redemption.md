# Deliverable 3 — Repayment allocation, settlement, redemption, and the end-to-end lifecycle

This document describes how money moves through Mercato, who does each step, and how an opted-in credit deal is allocated, settled, and redeemed. It is written from the running code. Companion documents: [how-money-moves.md](./how-money-moves.md) (screen-by-screen), [rwa-architecture.md](./rwa-architecture.md) (schema and commitments), [rwa-repayment-capability.md](./rwa-repayment-capability.md) (Trustless Work boundary).

The Testnet registry is deployed. A full two-investor issuance, funding, supplier settlement, and two-receiver release is not recorded. [rwa-testnet-evidence.md](./rwa-testnet-evidence.md) sections 5–6 and 9 are the evidence template for that run. The hashes in those tables are placeholders.

## 1. What this deliverable covers

Deliverable 3 is the second half of a deal: the supplier has been, or is about to be, paid, and investors are paid back in proportion to what they funded. The SOW evidence rows for this deliverable are transactions 7–11 and assertions 6.5–6.8: partial repayment, no premature close, final net payouts, redemption, and asset closure.

In this repository those outcomes are produced by three systems that stay separate:

| System | What it settles | Where the USDC sits until then |
|---|---|---|
| Classic Stellar payment | One investor pays the supplier invoice plus a 1% platform fee | Investor wallet, then supplier and platform wallets |
| `credit-funding` pool | Opt-in investors fund a target. `settle` pays the supplier the target and the platform the funding fees | The pool contract |
| Trustless Work multi-release escrow | The PyME repays investors. Each release pays a milestone receiver | The escrow contract |

Investor redemption is a database record of a Trustless Work release. There is no SEP-41 position token and no second on-chain repayment ledger. `POST /api/rwa/repayment/confirm` calls `rwa_redeem_position`, which writes `rwa_position_settlements` and closes the credit asset when every position has been redeemed.

SOS names map onto `rwa_credit_assets.state` (`lib/rwa/bindings.ts`):

| SOS name | Persisted state |
|---|---|
| FUNDED | `fully_funded` |
| ACTIVE | `active` |
| REPAYING | `settling` |
| REPAID / REDEEMED | `settled` |

`rwa_assets.lifecycle = settled` means the supplier was paid from the pool. Investor redemption is `rwa_credit_assets.state = settled`.

## 2. Two money paths

```mermaid
flowchart TD
  create["PyME creates a deal in Supabase"]
  create --> branch{"deals.rwa_opted_in"}
  branch -->|false, the default| classic["Investor signs one classic USDC payment"]
  classic --> supplierNow["Supplier receives the invoice immediately"]
  supplierNow --> fulfill["Supplier ships, PyME confirms delivery"]
  fulfill --> escrow["Admin deploys Trustless Work escrow"]
  escrow --> pymeFund["PyME funds the grossed repayment"]
  pymeFund --> release["Admin approves and releases milestones"]
  release --> done["Deal status completed"]

  branch -->|true, and RWA_ENABLED| issue["Admin register_asset then create_funding_pool"]
  issue --> contribute["Up to two investors sign contribute"]
  contribute --> target{"Funded principal equals target"}
  target -->|yes| poolSettle["Anyone calls pool settle"]
  poolSettle --> record["Admin POST /api/rwa/settlements/supplier"]
  record --> fulfillRwa["Supplier ships, PyME confirms delivery"]
  fulfillRwa --> schedule["Admin deploys one Trustless Work milestone per position"]
  schedule --> pymeFundRwa["PyME funds the grossed schedule"]
  pymeFundRwa --> releaseRwa["Admin releases each milestone"]
  releaseRwa --> redeem["POST /api/rwa/repayment/confirm"]
  redeem --> closed["Credit asset settled when every position is redeemed"]
```

The create-deal form does not set `rwa_opted_in`. A default deal stays on classic USDC. An opted-in deal is a database flag plus `RWA_ENABLED=true`. `deals.investor_id` stays null on that path. Ownership lives in `rwa_positions` and `rwa_investor_positions`.

## 3. People and the screens that move money

| Role | `profiles.user_type` | What they do in the lifecycle |
|---|---|---|
| PyME | `pyme` | Creates the deal, confirms delivery, funds the repayment escrow |
| Supplier | `supplier` | Publishes catalog stock, ships, receives the invoice |
| Investor | `investor` | Funds a default deal, or signs `contribute` on an opted-in deal, then receives milestone releases |
| Admin | `admin` | Deploys and releases the escrow. On the credit path, issues the asset, records supplier settlement, and confirms redemption |

Shipping, delivery confirmation, and deal creation write Postgres. They do not sign a transaction.

Role is chosen once in Settings onboarding. Admin is not one of those choices. It is set on `profiles.user_type`.

### 3.1 PyME and supplier

1. The supplier creates a company and a product with price and available stock at `/dashboard/supplier-profile`. Create-deal only lists products that still have stock.
2. The PyME opens `/create-deal`, picks category, supplier, product, and quantity, then term days and funding-window days, and submits. `deals.status` becomes `seeking_funding`. No escrow exists yet.
3. After funding (section 4 or section 5), the supplier adds a tracking id. `deals.status` becomes `in_progress`.
4. The PyME confirms arrival. `repayment_status` becomes `order_confirmed`, and only from `none`. That is the gate for `/dashboard/admin/approvals`.
5. After the admin deploys the escrow, the PyME funds it from the deal page (`components/deals/actions/pyme-repay-actions.tsx`). The wallet must be able to sign the Trustless Work transaction. Stellar Wallets Kit does. Pollar is limited.

### 3.2 Investor

**Default deal.** On `/deals/[id]` the investor signs one classic USDC transaction built by `lib/stellar/build-usdc-split-payment.ts`. The invoice goes to the supplier. One percent goes to `NEXT_PUBLIC_MERCATO_PLATFORM_ADDRESS` (`investorFundingTotal` in `lib/deals/fees.ts`). The update sticks only while `status` is `seeking_funding` and `investor_id` is null. The app then sets `investor_id`, `status = funded`, `funded_at`, and `funding_tx_hash`, and saves the investor address on the profile. Later releases pay that address (`lib/deals/investor-wallet.ts`). Freighter, Albedo, and Pollar can sign this payment.

**Opt-in deal.** Fund calls `POST /api/rwa/contributions/prepare`. The caller must be `user_type = investor`, the wallet must belong to that profile, and Pollar is refused. The server chooses the nonce and the contribution reference. The investor signs `contribute` on the pool. Submit stores the hash. Confirm re-reads the transaction, checks the `contrib_v1` event, and writes the position. A third new investor is refused (`RWA_MAX_INVESTORS = 2`). An investor who already has a position may top up. Reaching the target does not pay the supplier.

Idle USDC can sit in the DeFindex vault at `/dashboard/vault`. A vault withdrawal does not fund a deal and does not repay one.

### 3.3 Admin

| Screen or route | Effect |
|---|---|
| `/dashboard/admin/approvals` | Deploys the Trustless Work escrow. Signer must be `NEXT_PUBLIC_MERCATO_PLATFORM_ADDRESS`. A reviewed draft is required. |
| `/dashboard/admin/releases` | Approves a milestone, then releases it. On a position-bound milestone, release then calls `POST /api/rwa/repayment/confirm`. |
| `POST /api/rwa/issuance/prepare`, `submit`, `status` | `register_asset`, then `create_funding_pool`. No page collects this. |
| `POST /api/rwa/settlements/supplier` | Records a pool `settle` that already succeeded on chain. |
| `POST /api/rwa/refunds` | Records a pool refund that already succeeded on chain. |
| `POST /api/rwa/reconcile` | Re-reads submitted or unknown issuance and contribution attempts. |

## 4. Default deal: one investor, time-sliced repayment

Fee constants in `lib/deals/fees.ts`:

| Fee | When | Rate |
|---|---|---|
| Platform | At investor funding, and again on escrow release | 1% (`PLATFORM_FEE_PERCENT`) |
| Trustless Work | On escrow release | 0.3% (`TW_PROTOCOL_FEE_PERCENT`) |

`repaymentEscrowAmount(principal, interest)` is the deposit that leaves the investor with principal plus interest after both release fees. The first milestone defaults to 50% of that grossed total (`DEFAULT_FIRST_MILESTONE_PERCENT`). Further milestones are added by the admin until the grossed total is scheduled. Releases pay the single investor address.

`repayment_status` values `funding`, `ready_to_release`, `partially_released`, and `released` are derived from the Trustless Work indexer (`lib/deals/repayment-escrow-helpers.ts`) and written back when the app syncs. When every milestone is released, `repayment_status` becomes `released` and `deals.status` becomes `completed`.

| `deals.status` | Set by |
|---|---|
| `seeking_funding` | Create deal. The UI label is `awaiting_funding`. |
| `funded` | Classic fund, or a verified pool settlement |
| `in_progress` | Supplier ships |
| `completed` | Every repayment milestone released |

| `deals.repayment_status` | Meaning |
|---|---|
| `none` | Delivery not confirmed |
| `order_confirmed` | Waiting for escrow deploy |
| `escrow_initialized` | Escrow exists. Waiting for the PyME deposit |
| `funding` | Deposit in progress, from the indexer |
| `ready_to_release` | Funded. Admin can approve and release |
| `partially_released` | At least one milestone paid |
| `released` | All milestones paid |

On this path, “partial repayment” is a released milestone while another milestone on the same escrow is still open. The deal stays short of `completed` until the last release.

## 5. Credit path up to supplier settlement

Contracts:

- `contracts/credit-registry` — one registry. Constructor `(admin, funding_wasm_hash, usdc_sac)`.
- `contracts/credit-funding` — one pool per asset, deployed by the registry.
- `contracts/credit-protocol` — shared types. Not deployed.

Testnet ids already recorded: registry `CAABHTWL6HWU7GXM2LQT5BG5B7QIKEZLQTOYUBLONE6OY7XPUOJ4SC7O`, admin `GAGZSSVI7IJ7G4B57SCOPHFYV3YSS76ONOC22XOOEF47SP4OZJPG4BXS`, USDC SAC `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`.

### 5.1 Issuance

`prepareIssuance` (`lib/rwa/issuance.ts`) refuses unless `RWA_ENABLED=true`, the registry and USDC SAC are configured, the platform address is set, the deal is opted in, it is not cancelled, `investor_id` and `funded_at` are empty, a supplier is attached, and `escrow_contract_address` is already set. The PyME profile and the supplier company must be verified, and the supplier company must have an address.

The signer is `RWA_REGISTRY_ADMIN_ADDRESS`. The asset id is deterministic for `(network, registry, deal id)` (`assetIdForDeal`). The registry stores `deal_hash`, `snapshot_hash`, and `document_root`. After `create_funding_pool` is confirmed, `rwa_commit_verified_issuance` writes `rwa_credit_assets` and `rwa_assets` and sets `deals.funding_mode = rwa`. `investor_id` stays null.

### 5.2 Contributions

`contribute(investor, principal_units, nonce, contribution_ref)` pulls USDC from the investor for principal plus the incremental 1% funding fee. The pool must be open and before the deadline, and the amount must fit the remaining target. Hitting the target moves the pool to `ReadyToSettle`. The supplier is still unpaid.

The mirror trigger copies a confirmed pool position into `rwa_investor_positions` and steps the credit asset `issued → partially_funded → fully_funded`. `issued` cannot jump straight to `fully_funded`.

### 5.3 Supplier settlement

`settle` on the pool is permissionless. It succeeds only when the lifecycle is `ReadyToSettle` and funded principal equals the target. It calls `mark_settled` on the registry, transfers `target_principal` to the frozen supplier address, and transfers accrued funding fees to the frozen fee recipient. A second settle fails because the lifecycle is no longer `ReadyToSettle`.

The app does not build that transaction. `POST /api/rwa/settlements/supplier` (`lib/rwa/settlement.ts`) requires an admin, a pool that is already past `open`, and a successful transaction that emitted `settle_v1` for that pool, supplier, and target amount. `rwa_mark_supplier_paid` then sets `rwa_assets.lifecycle = settled` and `deals.status = funded`. That is when the supplier can ship.

The deal-page button (`admin-settle-supplier-action.tsx`) renders at `ready_to_settle` and posts `{ assetId }` without a transaction hash. The route requires `txHash`, so that click cannot finish settlement. The hash has to be posted after `settle` has confirmed.

`cancel` is permissionless once the pool is still open, the target was not reached, and the deadline has passed. `refund` pays the wallet stored on the position. `POST /api/rwa/refunds` records that event. No screen builds `cancel` or `refund`.

### 5.4 Pool lifecycle versus credit lifecycle

```mermaid
stateDiagram-v2
  direction LR
  state "Pool rwa_assets.lifecycle" as Pool {
    [*] --> open
    open --> ready_to_settle: target reached
    ready_to_settle --> settled: verified settle
    open --> cancelled: deadline, target missed
  }
  state "Credit rwa_credit_assets.state" as Credit {
    [*] --> issued
    issued --> partially_funded
    partially_funded --> fully_funded
    fully_funded --> settling: last open position redeemed
    settling --> settled
  }
```

Funding deadline (`deals.funding_expires_at`) and repayment maturity (`rwa_credit_assets.actual_due_at`) are different clocks. Maturity is delivery-relative: `delivered_at + term_days`, set once by `rwa_activate_issuance`.

## 6. Repayment allocation

Allocation runs in `buildServicingSchedule` (`lib/rwa/position-servicing.ts`) and `allocatePositionNets` (`lib/rwa/bindings.ts`).

Inputs are the frozen return ratio on the credit asset (`return_numerator` / `return_denominator`) and each position’s `confirmed_principal_atomic`. The ratio must be below 1. It is the flat return for the frozen term, as a fraction of principal.

Rules:

1. Positions are ordered by position id, byte-wise (`localeCompare`).
2. Total interest is `(sum of principals * numerator) / denominator`, integer division.
3. Every position except the last receives `principal + (principal * numerator) / denominator`.
4. The last position receives its principal plus whatever interest is still unassigned. Dust lands there.
5. That sum is the position’s **net** entitlement: principal plus its share of interest.
6. **Gross** is the smallest atomic amount that still yields that net after a combined 130 bps release fee (`grossAtomicForNet`, 100 bps platform + 30 bps Trustless Work). The helper rounds the gross up. It does not claim that a deployed Trustless Work contract rounds the same way.

Worked with the evidence-template economics, if the return ratio is `50/1000` and principals are 600 and 400 in atomic units of the same scale:

| Position, in id order | Principal | Interest | Net |
|---|---:|---:|---:|
| First | 600 | 30 | 630 |
| Last | 400 | 20 | 420 |
| Total | 1,000 | 50 | 1,050 |

The last row is whichever position id sorts last. It is not “investor B” unless that position’s id happens to sort last. The sum of nets equals total principal plus total interest.

`buildPositionPayoutSchedule` (`lib/trustless/repayment-position-payout.ts`) then freezes one tranche per position (`trancheIndex` 0). It rejects a receiver that differs from the wallet stored on the position, a receiver override, a duplicate tranche, and a schedule whose nets do not add up to the frozen total. The schedule commitment is SHA-256 over `mercato.rwa.repayment_payout_schedule.v1`. Intents for each tranche are stored in `rwa_repayment_payout_intents`. Service role writes. Admins can read. There is no client write policy.

`GET /api/rwa/repayment/schedule?dealId=` loads that schedule for an admin. It returns a schedule only when the pool lifecycle is `ready_to_settle` or `settled` and at least one credit position exists. Before that it returns null, or it errors with the target-not-reached code while a credit asset exists and the pool is still `open`.

## 7. Escrow deploy, release, and redemption

`deployRepaymentEscrow` signs a Trustless Work multi-release initialize. If the schedule request returned a schedule, `planPositionPayoutDeploy` replaces the reviewed draft: one milestone per position, receiver equal to that position’s funding wallet, amount equal to that position’s gross. The milestone cache stores position id, tranche index, receiver, net amount, and the schedule commitment. If no schedule is returned, the reviewed single-investor draft is what gets deployed, and the first milestone is usually 50% to one receiver.

Deploy refuses a second contract once `deals.escrow_contract_address` is set.

Issuance also refuses to start until `escrow_contract_address` is set. The position schedule does not exist until after contributions have reached the target. Those two gates describe the current code:

- An escrow address has to be on the deal before `register_asset`.
- A position-accurate milestone list is available only at deploy time, and only after the pool is `ready_to_settle` or `settled`.
- A deal that already has an escrow address cannot be deployed again.

An admin can add a later milestone from the release UI (`planAddMilestone`). That update takes an explicit receiver and amount. It is a separate Trustless Work update, not a second call to `planPositionPayoutDeploy`.

After the PyME funds the escrow, the admin approves a milestone and then releases it. `app/dashboard/admin/pending-approvals.tsx` does the release, and when the queue item carries `positionId` and `netAtomic` it posts:

```json
{
  "positionId": "<rwa_investor_positions.id>",
  "amountAtomic": "<net atomic units>",
  "txHash": "<release transaction hash>",
  "operationId": "milestone:<index>"
}
```

`POST /api/rwa/repayment/confirm` is admin-only. It calls `rwa_redeem_position` with the configured network and registry. The route currently passes ledger sequence `1` rather than the ledger of the release transaction.

`rwa_redeem_position` (`supabase/migrations/20261110120000_rwa_credit_pool_link.sql`):

1. Requires the service-role backend actor.
2. Inserts `rwa_position_settlements` with kind `principal` via `rwa_record_position_settlement`.
3. Sets that investor position to `state = settled`.
4. If any other position on the same credit asset is still `active`, it stops. The asset stays open. That is the partial-repayment case for a two-investor deal: one receiver has been paid, the other has not, and the credit asset is not closed.
5. When no position remains `active`, and the credit asset is `fully_funded`, it steps `fully_funded → settling → settled` in the same call and writes an issuance event `settled`.

There is no extra Soroban “redeem” or “close asset” transaction. Evidence rows 9–11 in the testnet template are this database transition, paired with the Trustless Work release hashes. The USDC the investor receives comes from the escrow release. The pool already paid the supplier at `settle` and does not hold the repayment.

`rwa_record_position_settlement` checks that the position exists and that the amount is positive. It does not compare the amount to the frozen net entitlement. The entitlement check lives in the payout-schedule builder before deploy. A release confirm should send the net stored on that milestone.

Closure of the credit asset rejects further contribution only because the pool is already `settled` or `cancelled` on chain. The credit row being `settled` is the app-side close.

## 8. End-to-end sequence

### Default deal

| Step | Who | Chain | Database |
|---|---|---|---|
| 1. Create deal | PyME | none | `seeking_funding` |
| 2. Fund | Investor | classic USDC split | `funded`, `investor_id` set |
| 3. Ship | Supplier | none | `in_progress` |
| 4. Confirm delivery | PyME | none | `repayment_status = order_confirmed` |
| 5. Deploy escrow | Admin | Trustless Work initialize | `escrow_initialized`, milestones cached |
| 6. Fund escrow | PyME | Trustless Work fund | indexer → `funding` / `ready_to_release` |
| 7. Release a milestone | Admin | approve, then release | `partially_released` while milestones remain |
| 8. Release the last milestone | Admin | approve, then release | `released`, `deals.status = completed` |

### Opt-in credit deal

| Step | Who | Chain | Database |
|---|---|---|---|
| 1. Opt in and create | PyME, plus a flag on the row | none | `rwa_opted_in`, `seeking_funding`, `investor_id` null |
| 2. Escrow address present | Admin | Trustless Work, if this is the deploy | `escrow_contract_address` set. Issuance requires this. |
| 3. Issue | Registry admin | `register_asset`, `create_funding_pool` | `rwa_credit_assets` issued, `rwa_assets` open |
| 4. Contribute | Each investor | `contribute` | positions mirrored, credit asset `partially_funded` then `fully_funded` |
| 5. Settle supplier | Any account calls `settle`. Admin records the hash. | pool pays supplier and fee recipient | pool `settled`, deal `funded` |
| 6. Ship and confirm | Supplier, then PyME | none | `in_progress`, then `order_confirmed` |
| 7. Position schedule | Admin, at deploy if no escrow address is stored yet | one milestone per position | schedule commitment on the milestone cache |
| 8. PyME funds escrow | PyME | Trustless Work fund of the grossed schedule | indexer status |
| 9. Release one position | Admin | release to that position’s wallet | `rwa_redeem_position` marks that position `settled`. Asset stays open while another position is `active`. |
| 10. Release the last position | Admin | release | credit asset `settling` then `settled`. Deal `completed` when every escrow milestone is released. |

A partial-funding failure takes the other branch: after the deadline, `cancel`, then `refund` to each stored wallet, recorded by `POST /api/rwa/refunds`. Those investors are not repaid through Trustless Work. They are paid back their contribution from the pool.

## 9. Source of truth

| Fact | Authority |
|---|---|
| Commercial terms before issuance | `deals` |
| Frozen economics after issuance | `rwa_credit_assets.financial_snapshot` and `financial_snapshot_hash` |
| Confirmed contribution | chain receipt, then `rwa_positions` / `rwa_investor_positions` |
| Supplier paid from the pool | `settle_v1` event, then `rwa_assets.lifecycle = settled` |
| Who receives a repayment | wallet on the position, copied onto the Trustless Work milestone |
| Investor redeemed | `rwa_position_settlements` and `rwa_investor_positions.state = settled` |
| Credit asset closed | `rwa_credit_assets.state = settled` |
| Deal commercially finished | `deals.status = completed` after every escrow milestone is released |
| Escrow balance and milestone flags | Trustless Work indexer |

The browser does not insert contribution, settlement, or redemption rows. Those writes go through service-role RPCs.

## 10. What a completed Deliverable 3 run still has to show

The code paths above are wired. The evidence package is not filled. A run that closes this deliverable records, in [rwa-testnet-evidence.md](./rwa-testnet-evidence.md), real Testnet hashes for:

- the supplier `settle` transaction and the matching `rwa_assets.lifecycle = settled` row
- the PyME escrow-funding transaction
- the first investor release, with that position `settled` and the credit asset still short of `settled`
- the second investor release, with both nets equal to the frozen schedule and the credit asset `settled`
- a rejected attempt to close or redeem the remaining position before its release

`doc/rwa-repayment-capability.md` also records that two distinct receivers paid on Testnet, and the deployed contract’s fee rounding, are not yet evidenced. Do not invent those hashes.

## 11. Files

| Question | File |
|---|---|
| Which button is which path | `components/deals/actions/investor-fund-actions.tsx` |
| Classic USDC split | `lib/stellar/build-usdc-split-payment.ts` |
| Fee percents and gross-up | `lib/deals/fees.ts` |
| Interest split and investor cap | `lib/rwa/bindings.ts` |
| Schedule for a deal | `lib/rwa/position-servicing.ts`, `app/api/rwa/repayment/schedule/route.ts` |
| Milestone binding and commitment | `lib/trustless/repayment-position-payout.ts` |
| Deploy payload from a schedule | `lib/trustless/repayment-position-payout-deploy.ts` |
| Escrow commands | `hooks/use-repayment-escrow.ts`, `lib/deals/repayment-escrow-commands.ts` |
| Release then redeem | `app/dashboard/admin/pending-approvals.tsx`, `app/api/rwa/repayment/confirm/route.ts` |
| Redeem and close | `rwa_redeem_position` in `supabase/migrations/20261110120000_rwa_credit_pool_link.sql` |
| Record supplier settlement | `lib/rwa/settlement.ts`, `rwa_mark_supplier_paid` |
| Pool `settle` | `contracts/credit-funding/src/lib.rs` |
| Approvals queue | `lib/admin/get-admin-queue-data.ts` |

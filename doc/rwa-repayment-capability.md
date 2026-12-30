# RWA repayment capability boundary

This document records the Trustless Work capability boundary used by the RWA
position payout servicing in `lib/trustless/repayment-position-payout.ts` and
`lib/trustless/repayment-position-payout-deploy.ts`.

## Verified from the installed SDK

`@trustless-work/escrow` 3.0.5 exposes multi-release escrows whose milestones
carry an individual `receiver`, `amount`, and `description`. The initialize
payload accepts a milestone array, and release funds are addressed by milestone
index.

## Implemented position servicing

The current implementation consumes a frozen position/entitlement ledger and:

- requires every position `receiver` to equal its immutable `fundingWallet`;
- binds every tranche to an asset id, position id, tranche index and milestone
  index;
- keeps exact integer atomic gross, net and fee amounts for every tranche;
- reconciles each position's scheduled net against its frozen entitlement and
  the complete schedule against the frozen gross/net totals;
- rejects receiver overrides, duplicate tranches, incomplete positions and
  changed profile wallets;
- assigns pro-rata remainder units deterministically (the final position in
  input order absorbs dust);
- produces a canonical reviewed commitment over the whole schedule;
- prepares recoverable `prepared → submitted → unknown → failed → confirmed`
  intents, makes prepare/submit/confirm idempotent, and refuses a second intent
  claiming the same on-chain transfer;
- verifies network, escrow contract, SAC, receiver, net amount, transaction hash,
  operation/event id and ledger before settling a position;
- never closes a position short of its exact frozen net entitlement;
- persists every intent in `rwa_repayment_payout_intents` through a service-role
  repository, with one row per asset/position/tranche and unique confirmed
  evidence per network/transaction/event;
- exposes the position, tranche, receiver, net amount and schedule commitment on
  the admin approval/release queue items and the append-only escrow audit
  payload.

`lib/trustless/repayment-position-payout-deploy.ts` maps the frozen schedule to a
Trustless Work initialize payload and persists position, tranche, receiver, net
amount and schedule commitment on every cached milestone. The existing
`deployRepaymentEscrow` command uses this path only when `payoutSchedule` is
provided; legacy single-investor deploys are unchanged.

The additive migration is
`supabase/migrations/20261022000100_rwa_repayment_payout_intents.sql`. The table
has no client write policy; the service role is the only writer and admins can
read it through RLS.

## Testnet verification

The [2026-12-29 run](./rwa-testnet-evidence.md) updated the unfunded multi-release escrow and paid two distinct receivers. The observed 4 and 6 USDC gross releases yielded 3.948 and 5.922 USDC net. The Trustless Work indexer reported both release flags and a zero balance.

The run leaves fractional fee rounding, minimum balances, milestone-count limits and changes after funding untested.

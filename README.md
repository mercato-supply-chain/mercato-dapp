# MERCATO

**Supply chain finance, transparently secured.**

> **AI agents:** Start with **[AGENTS.md](AGENTS.md)** for structured orientation — lifecycles, routes, signing rules, file index, and what is / isn't implemented. This README is the human-facing product overview.

### What MERCATO is

MERCATO is a **supply chain finance** application: it helps **small and medium businesses** (we use the Latin American term **PyME** — *pequeñas y medianas empresas*) buy inventory with **investor capital**, pays **suppliers up front**, and settles repayment to investors via **Trustless Work multi-release escrow** in **USDC** on the [Stellar](https://stellar.org) network. The default deal is one investor paying the supplier with classic USDC for the amount they type in the fund dialog. An opted-in deal (`deals.rwa_opted_in`) uses the Soroban credit registry and funding pool: up to two investors contribute USDC, and the supplier is paid only after the target is met and the pool is settled. Investors and PyMEs can hold USDC in a DeFindex vault and withdraw it into a wallet before funding. The app speaks English, Spanish, and Brazilian Portuguese.

### Who benefits

| Stakeholder | What they get |
|--------------|----------------|
| **PyME (buyer)** | Capital to cover supplier invoices for a defined term, repaid after the sales cycle. The PyME dashboard includes the DeFindex vault today. Reputation-gated eligibility for new deposits is still planned. |
| **Investor** | Fund a deal directly, or take one of two positions in an opted-in credit pool. Idle USDC can sit in a DeFindex vault, and the fund dialog can withdraw it into the wallet before the funding signature. Investors are not reputation-gated. |
| **Supplier** | Invoice payment up front (fee-free) when a direct investor funds the deal, or when an opted-in pool is settled at its target. A direct fund pays the amount the investor signed, and that click closes the deal. The supplier dashboard does not include the vault. |

### Why Stellar (and this ecosystem)

MERCATO is built **on and around Stellar** by composing **many Stellar-focused products**, not a single integration. The app is intentionally **modular**—settlement and assets on Stellar, specialized vendors for distinct jobs—so each concern (escrow logic, wallet UX, yield vaults, fiat access, anchor-style SEP flows) can use **mature tooling** instead of reinventing it.

**Current integration foundations:**

- **[Trustless Work](https://docs.trustlesswork.com/)** — non-custodial **multi-release escrow** on Stellar for **investor repayment** (staged milestones; not the platform's bank account).
- **[Stellar Wallets Kit](https://stellarwalletskit.dev/)** — connect + sign with Freighter, Albedo (required for Trustless Work escrow operations).
- **[Pollar](https://pollar.xyz)** — optional **embedded wallet** onboarding (balances, simple payments); TW escrow signing still requires Stellar Wallets Kit.
- **[DeFindex](https://docs.defindex.io)** — Soroban vault discovery, positions, deposit/withdraw, signed submission, investor vault-to-deal withdrawal UI, and admin vault operations.
- **Reputation** — existing off-chain application scores and signals, which form the migration base for the planned Soroban reputation layer.

**Opt-in multi-investor financing (wired):**

- **Credit registry + funding pool** — `contracts/credit-registry` and `contracts/credit-funding` (soroban-sdk 29). An admin registers the asset and deploys a pool. Each investor signs `contribute`. The supplier is paid only when `settle` runs after confirmed principal equals the target. Positions are contract storage, not SEP-41 tokens. The product cap is two investors. The canonical write-up is [doc/rwa-architecture.md](doc/rwa-architecture.md). Screen-by-screen money movement is [doc/how-money-moves.md](doc/how-money-moves.md). A mainnet registry was deployed on 2026-12-07 ([doc/rwa-mainnet-deployment.md](doc/rwa-mainnet-deployment.md)). The Testnet registry was deployed on 2026-11-17 ([doc/rwa-testnet-evidence.md](doc/rwa-testnet-evidence.md)). A full two-investor lifecycle is not recorded on either network. The running app follows `NEXT_PUBLIC_TRUSTLESS_NETWORK`.

**Planned architecture:**
- **DeFindex capital allocation** — a single continued flow from a vault withdrawal into the funding signature. Today those are two separate signatures in the fund dialog, and the withdrawal itself does not fund the deal.
- **Soroban reputation eligibility** — role-specific on-chain scores gate new DeFindex deposits and other risk-increasing actions for PyMEs and suppliers. Investors remain ungated, and withdrawals are always available.
- **[MoneyGram Ramps](https://developers.stellar.org/docs/tools/ramps/moneygram)** — the sole planned fiat ramp, using SEP-10 and SEP-24 for USDC cash-in/cash-out. Partner onboarding and corridor validation for Costa Rica and Argentina are required.
- **[Privy](https://docs.privy.io/)** — planned additive embedded-wallet option, enabled only after classic XDR, SEP-10, and Soroban signing capabilities pass validation.

**Not in the target architecture:** Etherfuse was a Mexico-expansion proof of concept and is discontinued. Alfred Pay and BlindPay are also not planned. Legacy ramp code may remain temporarily during cleanup but must not be treated as an available production integration.

Together, these choices preserve MERCATO's **non-custodial model**: users authorize vault, funding, escrow, and ramp transactions from supported wallets, while MERCATO coordinates intent, validation, reconciliation, and recovery.

---

## How it works (end-to-end)

1. **Deal setup** — The PyME describes the purchase (product, supplier, price, term, yield). The deal is published to the marketplace **without** deploying escrow yet.
2. **Funding** — On a default deal, one investor pays the supplier the amount typed in the fund dialog, plus a **1% platform fee** on that amount, in one classic Stellar USDC transaction. That success closes the deal. On an opted-in deal, each investor contributes to the Soroban funding pool (Stellar Wallets Kit only). The supplier is paid only after `settle`, and `deals.investor_id` stays empty. If the wallet is short, the same dialog can first withdraw USDC from the investor's DeFindex vault. That withdrawal does not fund the deal.
3. **Fulfillment** — The supplier ships (tracking ID). On a default deal they already hold the signed principal. On an opted-in deal they hold the invoice only after the pool is settled. The PyME later **confirms the order arrived**.
4. **Repayment escrow** — Once the deal is funded, an **admin** can deploy a Trustless Work **multi-release** repayment escrow with the wallet that signs the request. The PyME can micro-fund it before shipment. A single-investor deal pays that investor in time-sliced milestones. An opted-in deal pays one milestone per confirmed position. Confirming a release records the redemption and closes the credit asset when every position is settled.

### DeFindex capital allocation

Investors can keep idle capital in a DeFindex vault and later move it toward a selected deal. The fund dialog already runs these as two separately authorized transactions:

1. Withdraw the requested capital from the investor's DeFindex position to the investor's wallet.
2. Revalidate the deal and sign either the direct-funding payment or an opted-in pool contribution.

A successful vault withdrawal does not by itself mark a deal funded. If the financing transaction does not complete, the capital remains in the investor's wallet and can be retried, allocated elsewhere, or redeposited. MERCATO never redirects it automatically.

For state machines, signing rules, and file paths, see **[AGENTS.md](AGENTS.md)**.

### Roles and data

Four roles — **pyme**, **investor**, **supplier**, **admin** — map to the flows above. **Authentication and workflow metadata** live in **[Supabase](https://supabase.com)**. Stellar remains authoritative for payments, vault ownership, funding and repayment escrows, and the planned on-chain reputation scores.

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | [Next.js](https://nextjs.org) 16, [React](https://react.dev) 19, [Tailwind CSS](https://tailwindcss.com), [shadcn/ui](https://ui.shadcn.com) |
| Auth & DB | [Supabase](https://supabase.com) (Auth, Postgres) |
| Escrow | [Trustless Work](https://docs.trustlesswork.com/) |
| Wallets | [Stellar Wallets Kit](https://stellarwalletskit.dev/) + [Pollar](https://pollar.xyz); Privy planned |
| Capital management | [DeFindex](https://docs.defindex.io) vaults + investor financing allocation |
| Reputation | Existing Supabase signals; role-specific Soroban eligibility planned |
| Fiat ramp | MoneyGram SEP-10/SEP-24 planned; no other ramp is in the target architecture |
| i18n | English, Spanish, and Brazilian Portuguese (`lib/i18n/`, locales `en`, `es`, `pt-BR`) |
| Styling | Tailwind, next-themes (light/dark) |

---

## Stellar ecosystem

| Product | Role in this application |
|---------|--------------------------|
| [Trustless Work](https://docs.trustlesswork.com/) | **Repayment escrow** — multi-release contracts for PyME→investor repayment. Uses `@trustless-work/escrow` and configured USDC trustline. |
| [Stellar Wallets Kit](https://stellarwalletskit.dev/) | **External wallets** — Freighter, Albedo for signing (funding, escrow deploy/release). |
| [Pollar](https://pollar.xyz) | **Embedded wallet** — onboarding, balances, deal funding; TW escrow still needs SWK. |
| Privy (planned) | **Embedded wallet** — additive provider subject to Stellar classic and Soroban signing validation. |
| [DeFindex](https://docs.defindex.io) | **Capital management** — supported vault positions and user-authorized transactions; investor liquidity can be withdrawn into direct or multi-investor financing. |
| Soroban reputation (planned) | **Eligibility** — PyME repayment and supplier fulfillment scores govern new DeFindex deposits and gated actions; investors are not gated. |
| [MoneyGram Ramps](https://developers.stellar.org/docs/tools/ramps/moneygram) (planned) | **Sole target fiat ramp** — SEP-10 authentication and SEP-24 interactive USDC cash-in/cash-out. |

MoneyGram requires partner allowlisting, certification, KYB/legal completion, and confirmation of the Costa Rica and Argentina corridors. **Blend** appears only as a testnet asset helper for DeFindex vault setup. There is no Blend SDK or pool integration.

---

## Documentation

| Document | Audience | Contents |
|----------|----------|----------|
| **[AGENTS.md](AGENTS.md)** | AI agents | Lifecycles, routes, API index, signing matrix, file map, implementation status. Read this before the other docs. |
| **[doc/how-money-moves.md](doc/how-money-moves.md)** | Anyone using the app | Which screen calls which contract, for the default deal and the credit pool |
| **[doc/repayment-settlement-redemption.md](doc/repayment-settlement-redemption.md)** | Engineers, reviewers | Repayment allocation, supplier settlement, investor redemption, and both lifecycles |
| **[doc/rwa-architecture.md](doc/rwa-architecture.md)** | AI agents, engineers | Credit-asset model, state machine, issuance → pool → redemption sequence |
| **[doc/rwa-mainnet-deployment.md](doc/rwa-mainnet-deployment.md)** | Engineers | Mainnet registry contract, admin, USDC SAC, and deploy transactions |
| **[doc/rwa-testnet-evidence.md](doc/rwa-testnet-evidence.md)** | AI agents | Testnet registry deployment. Lifecycle tables below the deploy record are a template, not receipts. |
| **[doc/architecture.md](doc/architecture.md)** | Engineers | Mermaid diagrams, deep flows, env reference |
| **[SETUP.md](SETUP.md)** | Developers | Local setup checklist |
| **[CONTRIBUTING.md](CONTRIBUTING.md)** | Contributors | Branch policy, PR expectations, Drips Wave |
| **[env.sample](env.sample)** | Everyone | Environment variables |

---

## Project Structure

```
app/
  page.tsx                    # Landing
  deals/                      # Marketplace (/deals) + deal detail + edit
  create-deal/                # PyME multi-step deal creation (DB only)
  dashboard/
    wallets/                  # Connect SWK or Pollar, balances
    vault/                    # DeFindex positions and capital management
    investments/              # Investor portfolio
    ramp/                     # Legacy ramp UI; MoneyGram is the target integration
    admin/                    # Escrow approvals, releases, vault monitor, leads
  api/
    ramp/                     # Ramp proxy
    defindex/                 # Vault API
    stellar/                  # Tx submit, SAC, vault activity
    rwa/                      # Issuance, contributions, settlement, repayment, reconcile
components/
  deals/                      # Funding, repayment, delivery, on-chain panels
  vault-to-deal-allocator.tsx # Investor vault withdrawal toward deal funding
  ramp/                       # Ramp UI (provider + variant composition)
  wallet/                     # Wallet status card
lib/
  deals/                      # Fees, investor wallet, repayment helpers
  rwa/                        # Issuance, contributions, servicing, reconcile
  stellar/                    # USDC split payment, Soroban invoke, submit
  trustless/                  # TW config, wallet kit, trustlines, position payouts
  defindex/                   # Vault config, monitor, math
  anchors/                    # Legacy ramp POC clients + SEP modules
  mercato-wallet.ts           # Unified wallet types and storage
contracts/
  credit-protocol/            # Shared Soroban types
  credit-registry/            # register_asset, create_funding_pool
  credit-funding/             # contribute, settle, refund
hooks/
  use-wallet.ts               # Unified wallet API
  use-repayment-escrow.ts     # TW multi-release repayment
  use-deal-detail.ts          # Deal + TW indexer
providers/
  wallet-provider.tsx         # Merges SWK + Pollar; Privy planned
  pollar-provider.tsx         # Pollar SDK wrapper
supabase/migrations/          # Database schema (source of truth)
```

---

## Getting Started

For a step-by-step checklist, use **[SETUP.md](SETUP.md)**.

### Prerequisites

- [Bun](https://bun.sh/) 1.1+ (recommended) or Node.js 20+
- [Supabase](https://supabase.com) project
- [Trustless Work](https://docs.trustlesswork.com/) API key and Stellar addresses for escrow
- Optional current integrations: Pollar and DeFindex — see `env.sample`
- Planned integrations require separate partner/configuration work: MoneyGram and Privy

### Quick start

```bash
git clone <your-repo-url>
cd mercato-dapp
bun install
cp env.sample .env.local
# Fill in Supabase + Trustless Work vars (see SETUP.md)
npx supabase db push
bun dev
```

Open [http://localhost:3000](http://localhost:3000). Connect a Stellar wallet (Freighter on testnet) to fund deals and interact with repayment escrow.

### Build

```bash
bun lint
bun typecheck
bun build
bun start
cargo test --workspace
```

---

## Main Features

- **Role-based flows**: PyME (create deal, confirm delivery, micro-fund repayment), Investor (browse/fund deals, manage vault capital), Supplier (company profiles, orders, deliveries), Admin (escrow queue, releases, vault monitor).
- **Wallet architecture**: Stellar Wallets Kit (Freighter, Albedo) and Pollar today; Privy is planned as an additive provider after capability validation.
- **Create deal (no escrow at create)**: Multi-step form; deal stored in Supabase seeking funding.
- **Direct funding**: One investor pays a typed principal plus a 1% platform fee on that principal, in classic Stellar USDC. The deal closes on that payment.
- **Opt-in credit pool**: Admin issues an opted-in deal (`register_asset`, then `create_funding_pool`). Investors contribute through `/api/rwa/contributions/*`. The supplier is paid on chain by `settle`, then an admin records that transaction at `/api/rwa/settlements/supplier`. Pollar cannot sign this path.
- **Multi-release repayment escrow**: Admin deploys a TW escrow after delivery confirmation; the PyME micro-funds; admin releases milestones. Opted-in deals use one milestone per position.
- **DeFindex capital management**: Investors and PyMEs view vault positions and deposit or withdraw with their own signature. Admins monitor the vault.
- **Vault withdrawal before funding**: The fund dialog withdraws a shortfall from the vault into the wallet. The investor still signs the deal payment or pool contribution afterward.
- **Marketplace**: Browse deals at `/deals` (search, status, category).
- **MoneyGram ramp (planned)**: Sole target fiat ramp using SEP-10/SEP-24 cash-in and cash-out; existing legacy ramp providers are not planned for production.
- **i18n**: English, Spanish, and Brazilian Portuguese.
- **Reputation**: Current profile signals plus planned Soroban scores. Investors remain ungated; qualifying PyMEs and suppliers gain DeFindex access, while withdrawals always remain available.

---

![CodeRabbit Pull Request Reviews](https://img.shields.io/coderabbit/prs/github/mercato-supply-chain/mercato-dapp?utm_source=oss&utm_medium=github&utm_campaign=mercato-supply-chain%2Fmercato-dapp&labelColor=171717&color=FF570A&link=https%3A%2F%2Fcoderabbit.ai&label=CodeRabbit+Reviews)

## License

MERCATO is released under the **[Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0)**. See [`LICENSE`](LICENSE).

# MERCATO Setup

Use this file as the single setup checklist for local testing.

> **AI agents:** See [AGENTS.md](AGENTS.md) for structured orientation after setup.

## 1. Install dependencies

```bash
bun install
```

## 2. Create `.env.local`

Copy the sample file:

```bash
cp env.sample .env.local
```

Fill in the values below.

### Supabase

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`

These come from your Supabase project dashboard.

### Trustless Work

- `TRUSTLESS_API_KEY`
- `NEXT_PUBLIC_TRUSTLESS_NETWORK=testnet`
- `NEXT_PUBLIC_MERCATO_PLATFORM_ADDRESS`
- `NEXT_PUBLIC_TRUSTLESSLINE_ADDRESS`

### Pollar

- `NEXT_PUBLIC_POLLAR_PUBLISHABLE_KEY`
- `POLLAR_SECRET_KEY`
- `POLLAR_WEBHOOK_SECRET=` can stay blank for now
- `NEXT_PUBLIC_POLLAR_NETWORK=testnet`

### Vercel Production

Keep Mainnet settings in the ignored `mainnet.env` file and import them into the Vercel Production environment before deploying. Next.js loads `.env.local` for local development. Set both network selectors to `mainnet` in Production and `testnet` in Preview and locally. `bun run build` checks this mapping, see [Deployment networks](#8-deployment-networks). Use the registry, admin and USDC SAC from [the Mainnet deployment record](doc/rwa-mainnet-deployment.md).

`TRUSTLESS_API_KEY` and `POLLAR_SECRET_KEY` are server credentials. Use the matching Mainnet publishable key for `NEXT_PUBLIC_POLLAR_PUBLISHABLE_KEY`.

### Optional

- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `NEXT_PUBLIC_APP_URL` — canonical site URL (default `https://mercatocapital.xyz`)
- **DeFindex (Mercato vault)** — `DEFINDEX_API_KEY` (server), `NEXT_PUBLIC_DEFINDEX_VAULT_ADDRESS` (vault `C…` contract), optional `DEFINDEX_API_URL`, `MERCATO_DEFINDEX_VAULT_ADDRESS`, `NEXT_PUBLIC_DEFINDEX_ASSET_DECIMALS` (default `7`)
- **RWA credit pool** — leave `RWA_ENABLED=false` unless you are exercising opted-in deals. When enabled, set `RWA_REGISTRY_CONTRACT_ID`, `RWA_USDC_SAC_ADDRESS`, and `RWA_REGISTRY_ADMIN_ADDRESS`. The signer must be the registry constructor admin. Testnet ids are in `env.sample` comments and [doc/rwa-testnet-evidence.md](doc/rwa-testnet-evidence.md). Apply `supabase/migrations/20261110120000_rwa_credit_pool_link.sql` with the rest of the schema. Issuance also requires an existing repayment escrow, verified PyME and supplier, and `deals.rwa_opted_in`.

## 3. Bootstrap Supabase schema

All schema changes now live in `supabase/migrations/`. If you need a new migration, create it with `supabase migration new <name>`. Do not add SQL files under `scripts/`.

### Local CLI path

Use this if you want everything local instead of the Supabase dashboard:

If `supabase` is not installed globally, use `npx supabase` for every command below.
That path requires Node.js 20 or later.

```bash
npx supabase login
npx supabase start
npx supabase status
```

Copy the local `DB URL` from `supabase status`, then push the tracked migrations:

```bash
export DATABASE_URL='postgresql://postgres:postgres@127.0.0.1:54322/postgres'
```

Replace the value above with the real local DB URL from `supabase status`.

```bash
npx supabase db push --db-url "$DATABASE_URL"
```

### Dashboard path

If you prefer the browser:

1. Open your project.
2. Click `SQL Editor`.
3. Click `New query`.
4. Paste the migration files from `supabase/migrations/` in timestamp order.
5. Run each migration once.

If the schema already exists in a real project, use `npx supabase migration list` to inspect the recorded history before applying anything manually.

## 4. Start the app

```bash
bun dev
```

Open `http://localhost:3000`.

## 5. Test the wallet flows

### Existing Stellar Wallets Kit path

1. Open the app.
2. Connect Freighter or Albedo from the nav.
3. Confirm the wallet address appears in the dashboard/settings wallet card.
4. Try the normal deal or escrow flow.
5. Success means the wallet address matches the connected wallet and no Pollar UI is shown.

### Pollar path

1. Choose `Continue with Pollar Embedded Wallet`.
2. Sign in with Pollar.
3. Confirm the wallet address appears.
4. Confirm the wallet metadata saves to Supabase.
5. Confirm balances and wallet status render in the wallet card.
6. Success means the wallet provider shows as `pollar` and the wallet status is `pending` or `active`.

### Activation path

If the Pollar wallet is `pending` (Deferred funding, or the Stellar account is still being created):

1. Use the `Activate embedded wallet` action if shown.
2. Or call `POST /api/pollar/activate` with `{ "publicKey": "G…" }` (the connected Pollar Stellar address).
3. Success means the wallet status changes to `active` and the balance card updates after refresh. Immediate-mode wallets usually become `active` on their own once `wallet.provisioning` is `READY`.

## 6. What to verify

- Navbar wallet state works (`/dashboard/wallets`)
- Dashboard wallet state works (SWK and/or Pollar)
- Settings wallet state works
- External wallet (Freighter/Albedo) signing works for deal funding
- Pollar onboarding works (`Continue with Pollar Embedded Wallet`)
- Pollar metadata is stored in Supabase (`profiles.wallet_provider`, `pollar_wallet_id`)
- Trustless Work escrow signing uses the external wallet path (admin deploy/release)
- If you use a Pollar wallet in a Trustless Work flow, the app shows the limitation message
- Marketplace loads at `/deals` (not `/marketplace`)
- Optional: DeFindex vault at `/dashboard/vault` when `DEFINDEX_API_KEY` and vault address are set

## 7. Common problems

- `relation "public.profiles" does not exist`
  - The base schema has not been applied yet. Start the local stack and run `npx supabase db push`.
- Blank wallet buttons
  - Check the required env vars in `.env.local`.
- Pollar activation fails
  - Confirm `POLLAR_SECRET_KEY` is set server-side only.

## 8. Deployment networks

Each deployment target uses one Stellar network. A Next.js production build also runs for Vercel Preview, so the target is read from Vercel's deployment metadata and not from `NODE_ENV`.

| Target | How it is detected | Branch | Stellar network |
| --- | --- | --- | --- |
| `production` | `VERCEL_ENV=production` | `main` | Mainnet |
| `staging` | `VERCEL_ENV=preview` | `develop` and other preview branches | Testnet |
| `local` | no Vercel metadata, or `VERCEL_ENV=development` | any | Testnet |

`bun run build` runs `scripts/validate-deployment-env.ts` first (the `prebuild` script) and stops the build when the environment does not match its target. Vercel supplies `VERCEL_ENV` and `VERCEL_GIT_COMMIT_REF` when **Environment Variables → Enable access to System Environment Variables** is on. If the Vercel build command is overridden, keep it as `bun run build` or put `bun run validate:deployment &&` in front of it.

A host outside Vercel declares its target with `MERCATO_DEPLOYMENT_TARGET=production`, `staging`, or `local`. On Vercel Production and Preview the declared target has to agree with `VERCEL_ENV`, so a Preview build cannot opt in to Mainnet.

### What is checked

- `NEXT_PUBLIC_TRUSTLESS_NETWORK` is exactly `mainnet` or `testnet` and matches the target. The app reads any other value, such as `Mainnet`, as Testnet. Freighter and Albedo follow this selector.
- `NEXT_PUBLIC_POLLAR_NETWORK`, when set, matches the target. With Pollar enabled on Mainnet it must be set.
- Pollar is enabled when `NEXT_PUBLIC_POLLAR_PUBLISHABLE_KEY` is set. The publishable key must belong to the target network (`pub_mainnet_…` on Mainnet). On `production` and `staging`, `POLLAR_SECRET_KEY` must be present.
- Vercel Production builds `main` only. To release from another branch, change `PRODUCTION_BRANCH` in the script.
- On `production` and `staging`: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `TRUSTLESS_API_KEY` are present, and `NEXT_PUBLIC_MERCATO_FEE_ADDRESS` is a Stellar account id. The `local` target skips these presence checks, so a fresh checkout still builds.

Messages name the variable and where to fix it. They print the network selectors and the deployment metadata. Keys, addresses, and other values are never printed. The check does not verify that a credential or address exists on the network.

### Check a configuration

```bash
bun run validate:deployment                          # the current shell environment plus .env and .env.local
bun scripts/validate-deployment-env.ts --fixtures    # the Mainnet, Testnet, and failure cases in scripts/fixtures/deployment
```

CI runs the fixtures on every pull request. The check reads environment variables and files only. It makes no network calls and sends no transactions.

### Switch networks locally

Several modules read the network once when they load, so restart the dev server after changing it.

1. Edit `.env.local`. Keep `NEXT_PUBLIC_TRUSTLESS_NETWORK` and `NEXT_PUBLIC_POLLAR_NETWORK` equal. For a Mainnet rehearsal also set `MERCATO_DEPLOYMENT_TARGET=production`.
2. Stop the dev server.
3. Run `bun run validate:deployment` and fix anything it reports.
4. Start `bun dev` again and reload the browser tab.

### Smoke-check a deployment

Run these after changing Vercel environment variables. Vercel applies changed variables to new deployments only, so redeploy first. None of the steps signs or submits a transaction.

1. Open the deployment's build log and find the line `Deployment configuration OK: production target (VERCEL_ENV=production), Stellar Mainnet, …`. For `develop` it reads `staging target (VERCEL_ENV=preview), Stellar Testnet`. If it reads `local target` on Vercel, system environment variables are off and the mapping was not enforced.
2. Open the site and connect Freighter or Albedo. Open the wallet's explorer link from the nav menu. The link starts with `https://stellar.expert/explorer/public/` on Production and `https://stellar.expert/explorer/testnet/` on the `develop` preview.
3. If Pollar is enabled, sign in with Pollar and confirm the wallet card shows the address and balances for the same network.
4. Stop here. Funding and escrow actions move real USDC on Production.

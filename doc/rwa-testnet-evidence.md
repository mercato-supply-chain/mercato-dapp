# Two-investor Stellar Testnet run · 2026-12-29

The supplier received **9.40 USDC** and the two investors received **5.922 and 3.948 USDC**. Both Trustless Work V1 milestones were approved and released. The indexed escrow balance finished at zero. Each release has one matching position settlement in the isolated database. Replaying the confirmations returned the original settlement IDs.

## Scope

The run used the working tree based on `3adac556602f000057d7bf37eb8990fd8a018994`, Stellar CLI 28.1.0, Bun 1.3.14 and `https://soroban-testnet.stellar.org` with passphrase `Test SDF Network ; September 2015`. Each transaction below returned `SUCCESS` from Stellar RPC. The registry admin signed through the local Testnet CLI identity. The buyer, supplier, escrow admin and investors used distinct disposable accounts with Circle Testnet USDC trustlines. Trustless Work's development API built and submitted the multi-release transactions.

Deal creation, shipment, delivery and servicing used isolated PostgreSQL (PGlite) with fixture profiles, supplier and deal tables, simulated role claims, the repository's RWA migrations and a local Supabase client adapter. The application services handled issuance, contributions, settlement, schedule generation and redemption. This run did not exercise hosted Supabase, browser authentication, wallet extensions or Mainnet.

## Contracts and commitments

| Item | Public value |
| --- | --- |
| Registry | `CBKD6TTXGYQQHGHIKZ6FWRIVSMGIHVUMMTAOE3B73U6RZQU7AOW5B4DY` |
| Registry admin | `GAGZSSVI7IJ7G4B57SCOPHFYV3YSS76ONOC22XOOEF47SP4OZJPG4BXS` |
| Funding WASM SHA-256 | `eaff077d38d20fd338adf4fc837df20c442cb504045fb9fa604f958ab2a6df8b` |
| Registry WASM SHA-256 | `b9eff14c2e44d7a5ec6f365aeaf9b267d1f3f02290131f47057a155f6aecf746` |
| USDC SAC, 7 decimals | `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA` |
| Pool | `CAYIPIULB72I77SLIJAW6ZEZ357EHQTNV4P6AF6QFC3DLZAXXKHHLV47` |
| Trustless Work escrow | `CAOBVOTNJY5FBPRAJM36MDUDZZQYJEKTGZL5XZTCSH2ZU3ZU4PAIVNWQ` |
| Deal | `05845eca-c238-4230-8a45-ed4a8642162d` |
| Asset | `e0e3ed900729180384ec2330974d25d8641c36cfa3b6e27453f17df4c44493c6` |
| Deal hash | `985a0e2fbe597c632221d91e76bd8a799c91d8b0dcd0f787bd598a96accffecd` |
| Financial snapshot | `d9f97e60e52dd5ad3352a63757ac5acfa0ed46c9cc531668cc7f9fe02d31228e` |
| Synthetic invoice document root | `3c61a2a9ac1f5d337a1c9ce6f02b17444245cb6a82e4151737e8627f78a52ae1` |

The registry readback matched all three commitments and the pool address. The credit record uses the registration ledger, 6512845. Pool creation has its own receipt.

## Receipts

| Action | Ledger | Testnet transaction |
| --- | ---: | --- |
| Upload pool WASM | 6512483 | [4d3069a736bc64a6a9440bcdcd4a20e8b803081e960d9870e6da5a23f16868f9](https://stellar.expert/explorer/testnet/tx/4d3069a736bc64a6a9440bcdcd4a20e8b803081e960d9870e6da5a23f16868f9) |
| Upload registry WASM | 6512484 | [42ad189b188088ed387d068ddf8478ce7fd5094227b362c4f1a461b28e1e55fb](https://stellar.expert/explorer/testnet/tx/42ad189b188088ed387d068ddf8478ce7fd5094227b362c4f1a461b28e1e55fb) |
| Deploy registry | 6512485 | [88213485ef36349b262ff455e2a15fdf0c591f2712747709331be1bd99f1c742](https://stellar.expert/explorer/testnet/tx/88213485ef36349b262ff455e2a15fdf0c591f2712747709331be1bd99f1c742) |
| Create accounts, establish trustlines and obtain test USDC | 6512843 | [fbb04682064c920a2e80796bced5907004aa3dfc0a56ced802e307278b5e585d](https://stellar.expert/explorer/testnet/tx/fbb04682064c920a2e80796bced5907004aa3dfc0a56ced802e307278b5e585d) |
| Deploy unfunded repayment escrow | 6512844 | [c9cbda6275219c7cb61e805512d44961f5c2c149040f7221dafb909ae6a60b6e](https://stellar.expert/explorer/testnet/tx/c9cbda6275219c7cb61e805512d44961f5c2c149040f7221dafb909ae6a60b6e) |
| Register asset | 6512845 | [20cd294ed46d9555737449619060d008b0dec48908875ab3994f061b59315cc8](https://stellar.expert/explorer/testnet/tx/20cd294ed46d9555737449619060d008b0dec48908875ab3994f061b59315cc8) |
| Create pool | 6512846 | [5f208ec070232c3c70ed8d27f960553e213e206640e8be0b123e70d66bb16f91](https://stellar.expert/explorer/testnet/tx/5f208ec070232c3c70ed8d27f960553e213e206640e8be0b123e70d66bb16f91) |
| Investor A contributes 5.64 + 0.0564 fee | 6512847 | [2937453a53765422ac62caee35863d855218c478de2bbff104132adbaf504bbc](https://stellar.expert/explorer/testnet/tx/2937453a53765422ac62caee35863d855218c478de2bbff104132adbaf504bbc) |
| Investor B contributes 3.76 + 0.0376 fee | 6512848 | [bbf31b1200afcc1f519cdee78c7522190fd45566ef56665a3c650046b0be701e](https://stellar.expert/explorer/testnet/tx/bbf31b1200afcc1f519cdee78c7522190fd45566ef56665a3c650046b0be701e) |
| Pay supplier 9.40 and platform 0.094 | 6512849 | [f7cb03a64a2cae6fcf25476935f5c2b7647ef4edd7322676730ab2c7dca99bfb](https://stellar.expert/explorer/testnet/tx/f7cb03a64a2cae6fcf25476935f5c2b7647ef4edd7322676730ab2c7dca99bfb) |
| Apply position schedule before funding | 6512857 | [5cf7930ce4a26c7529be544f6e7dab18e07d66fce693e476b0d4ce60fb13c2ec](https://stellar.expert/explorer/testnet/tx/5cf7930ce4a26c7529be544f6e7dab18e07d66fce693e476b0d4ce60fb13c2ec) |
| Buyer funds 10.00 | 6512858 | [e1fdc145afae852d1b03fca9da772f50d52d5330791d89f3403d2c283bcfde23](https://stellar.expert/explorer/testnet/tx/e1fdc145afae852d1b03fca9da772f50d52d5330791d89f3403d2c283bcfde23) |
| Approve milestone 0 | 6512859 | [73a312f9d344e652c70c8c037c9da6dd0545e787f515f628fd979d08b5564d70](https://stellar.expert/explorer/testnet/tx/73a312f9d344e652c70c8c037c9da6dd0545e787f515f628fd979d08b5564d70) |
| Release 4.00 gross to B | 6512860 | [aa9f4b6bc4e3bd3ca55ea888e303741bb38001c45b8e15cab6deb3893e461409](https://stellar.expert/explorer/testnet/tx/aa9f4b6bc4e3bd3ca55ea888e303741bb38001c45b8e15cab6deb3893e461409) |
| Approve milestone 1 | 6512861 | [f09594fd790ec0b03441b82c43a092f66095bf46ad9907fe8a57ea87a8d09ee0](https://stellar.expert/explorer/testnet/tx/f09594fd790ec0b03441b82c43a092f66095bf46ad9907fe8a57ea87a8d09ee0) |
| Release 6.00 gross to A | 6512862 | [fe2ebc9aa5e95ee2cfe82124f6d6bb64193e58872fdb38f17f5c7492340b8c27](https://stellar.expert/explorer/testnet/tx/fe2ebc9aa5e95ee2cfe82124f6d6bb64193e58872fdb38f17f5c7492340b8c27) |

## Balances and database checks

The fixture used 36.5% APR for 50 days, giving 5% interest over the term. Funding order and repayment order differed because the repayment schedule sorts position IDs.

| Participant | Address | Observed USDC |
| --- | --- | --- |
| Supplier | `GAHG5OBJIUTRPZECIVQDSEVANJSH7AGXV7W4ATB3BWDBWTC7G6T7LSMJ` | 0 before settlement, 9.40 after |
| A | `GDZM4KL3F6G7Q5YJ5UJ46LKPH4QBOB53YF47S52KAB2FWEZWMYQOOX2Y` | 5.922 net |
| B | `GBZVOMU7AED2Y5LWYJYEKY4AREFBIE6E6CWLUZMKJZWSSKYH2HNRC2YK` | 3.948 net |
| Buyer | `GCE7UOPX24WH4BOWANATZFSE7COBKW2Y2BZVFRP4CZHCUYL5MJX6IWJ6` | Funded 10 |
| Escrow admin | `GDOTK6KGSFSNLHBJQJT5GIIMKVZ2SYNIBFWXCNJHPXMZ6CIZBLY4KQXG` | Platform role |

1. The buyer created an opted-in deal with no investor ID. The first contribution produced `partially_funded`. Early settlement failed in simulation with contract error 9. The second produced `fully_funded` and `ready_to_settle`. A further contribution failed in simulation with error 6. This checks target gating, not an independent on-chain investor cap.
2. Settlement moved the deal to `funded`. Replaying the settlement returned `replayed: true`. The buyer could not set shipment status. The supplier could ship and the buyer confirmed delivery.
3. Updating the original unfunded escrow retained its milestone flags and status fields. The 10 USDC deposit covered 9.87 USDC in payouts and 0.13 USDC in release fees. The two transfers matched the schedule exactly for this example. Fractional fee rounding at other amounts remains unverified.
4. B's position `6683f05c-2da4-4427-a253-f977dea82f83` received 39,480,000 atomic units at ledger 6512860. The credit entered `settling` and the deal remained `in_progress`. A's position `7f0af064-2433-470c-96ca-e07baefb909a` received 59,220,000 units at ledger 6512862. The credit reached `settled`, both milestones were marked released, and the deal reached `completed` with `investor_id` null. Redemption records the actual USDC transfer on each release. There is no additional redemption transaction.

## Regression checks

`bun test __tests__/stellar/rwa-testnet.test.ts` replays the pool events and the two signed release envelopes and event lists saved in [the public XDR fixture](../__tests__/stellar/fixtures/rwa-testnet.json). It checks the transaction hashes, schedule, recipient, asset, amount, escrow and milestone. Run `stellar contract build` followed by `cargo test -p credit-funding --test factory -- --ignored` to exercise the compiled factory and pool locally. Apply [the migration](../supabase/migrations/20261230003644_rwa_funding_and_redemption_state.sql) with the app changes.

### Local verification and Testnet rollout

```sh
bun install --frozen-lockfile
bun test
bun typecheck
bun lint
bun run build
stellar contract build
cargo fmt --all -- --check
cargo test --workspace
cargo test -p credit-funding --test factory -- --ignored
cargo clippy --workspace --all-targets -- -D warnings
```

Use the registry, admin, USDC SAC and RPC above with `NEXT_PUBLIC_TRUSTLESS_NETWORK=testnet` and `RWA_ENABLED=true` in the Testnet environment. Keep signing keys in wallets or the Stellar CLI. Verify the linked Supabase project and review all pending changes with `npx supabase db push --dry-run` before applying them with `npx supabase db push`. The migration updates triggers and the redemption function for future writes. Review any existing pools against their own registry and funding state before changing a shared deployment. The Testnet run used an isolated database. After the run, the Mercato Supabase project recorded migration `20261230003644` through MCP. Both triggers were enabled and all three functions denied direct execution to anonymous and authenticated clients.

## Earlier diagnostic run

The November registry `CAABHTWL6HWU7GXM2LQT5BG5B7QIKEZLQTOYUBLONE6OY7XPUOJ4SC7O` accepted [838e77885bf6fa18c885ae2780261998dfcd0b0ebfeaf49fc8828625b55bac48](https://stellar.expert/explorer/testnet/tx/838e77885bf6fa18c885ae2780261998dfcd0b0ebfeaf49fc8828625b55bac48) but pool creation failed in simulation. Its older pool constructor called the registry during deployment. No funds entered that asset. The rebuilt registry above uses the repository's current constructor.

An initial run on the rebuilt registry also completed [supplier settlement](https://stellar.expert/explorer/testnet/tx/d91c35f7be0607617255198d98043e7a448a75cbb87f98fe6e5b88a58cd9163e) and both [B](https://stellar.expert/explorer/testnet/tx/3d15335a66847cbf42500ecab200668d0919120db1f6602a772bf14debe08160) and [A](https://stellar.expert/explorer/testnet/tx/33382be7d84dca4eacb47ff27a72fc3bc079b9f55a775c97bf0b61b07d476997) releases. That escrow was submitted directly to Stellar and was absent from the development indexer. Its releases used direct contract calls with a disposable Testnet protocol fee receiver. Pairing B's position with A's receipt failed before any redemption write. The main run above used the Trustless Work transaction helper throughout and the indexer confirmed both release flags.

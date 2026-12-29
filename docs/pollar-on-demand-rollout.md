# Pollar on-demand wallet rollout

Pollar login must be able to return a verified session without creating or
funding a wallet. In the Pollar dashboard, open the application's **Wallets →
Settings** and set wallet creation to **On demand**. Do not select **Never**:
MERCATO has explicit wallet provisioning entry points and requires the
Stellar wallet for order workflows.

The app uses the installed `@pollar/react` `hasWallet` and `createWallet()` APIs.
Login, session restoration, page reloads, and ordinary navigation must not call
`createWallet()`. Role-specific flows call the guarded provisioning action only
after their own eligibility and success conditions are met. Pollar's creation
operation is idempotent; the app also coalesces concurrent calls in one session.

## Rollout order

1. Deploy and verify the walletless-session support in MERCATO on Pollar
   Testnet while the provider remains in its current mode.
2. Verify each explicit entry point on Testnet: safe activation (#325), order
   funding (#328), vault deposit (#329), and successful PyME/supplier profile
   completion (#330). Confirm that retries reuse the same wallet and that
   external wallet records remain intact.
3. Coordinate with the MERCATO and Pollar maintainers, then switch the Pollar
   application's wallet-creation setting to **On demand**. Do not change the
   provider setting before the entry points are ready.
4. Re-run sign-in, silent restore, reload, ordinary navigation, first
   provisioning, and interrupted/retry checks on Testnet. Confirm that passive
   flows make zero wallet-creation and funding calls.

Keep the provider setting and application network aligned. Do not use Mainnet
for rollout verification.
// Run after `stellar contract build --locked` with
// `cargo test -p credit-funding --test factory -- --ignored`.
use credit_funding::CreditFundingClient;
use credit_protocol::{AssetLifecycle, CreditRegistryClient, RegistryAssetTerms};
use soroban_sdk::{
    testutils::{Address as _, EnvTestConfig, Ledger as _},
    token::{Client as TokenClient, StellarAssetClient},
    Address, Bytes, BytesN, Env,
};
use std::{fs, path::PathBuf};

#[test]
#[ignore = "requires both release WASMs from stellar contract build"]
fn factory_creates_a_pool_that_can_fund_and_settle() {
    let env = Env::new_with_config(EnvTestConfig {
        capture_snapshot_at_drop: false,
    });
    let workspace = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../..");
    let target = std::env::var_os("CARGO_TARGET_DIR").unwrap_or_else(|| "target".into());
    let release = workspace.join(target).join("wasm32v1-none/release");
    let funding_wasm = fs::read(release.join("credit_funding.wasm")).unwrap();
    let registry_wasm = fs::read(release.join("credit_registry.wasm")).unwrap();
    let funding_hash = env
        .deployer()
        .upload_contract_wasm(Bytes::from_slice(&env, &funding_wasm));
    let admin = Address::generate(&env);
    let token = env
        .register_stellar_asset_contract_v2(admin.clone())
        .address();
    let registry = env.register(registry_wasm.as_slice(), (&admin, &funding_hash, &token));
    let registry_client = CreditRegistryClient::new(&env, &registry);
    let id = BytesN::from_array(&env, &[1; 32]);
    let terms = RegistryAssetTerms {
        token: token.clone(),
        token_decimals: 7,
        target_principal: 1000,
        supplier: Address::generate(&env),
        fee_recipient: Address::generate(&env),
        excess_recipient: Address::generate(&env),
        funding_fee_bps: 100,
        fee_policy_version: 1,
        deadline: 100,
        deal_hash: id.clone(),
        snapshot_hash: id.clone(),
        document_root: id.clone(),
    };

    env.mock_all_auths();
    registry_client.register_asset(&id, &terms);
    let pool = registry_client.create_funding_pool(&id);
    assert_eq!(
        registry_client.assets(&0, &1).get_unchecked(0).funding_pool,
        Some(pool.clone())
    );
    let funding = CreditFundingClient::new(&env, &pool);
    let issuer = StellarAssetClient::new(&env, &token);
    for principal in [600, 400] {
        let investor = Address::generate(&env);
        issuer.mint(&investor, &(principal + principal / 100));
        funding.contribute(&investor, &principal, &1, &id);
    }
    env.mock_auths(&[]);
    funding.settle();
    let balances = TokenClient::new(&env, &token);
    assert_eq!(balances.balance(&terms.supplier), 1000);
    assert_eq!(balances.balance(&terms.fee_recipient), 10);
    assert_eq!(balances.balance(&pool), 0);
    assert_eq!(
        registry_client.get_asset(&id).lifecycle,
        AssetLifecycle::Settled
    );

    // The factory rejects payouts to the pool itself.
    env.mock_all_auths();
    let self_pay_id = BytesN::from_array(&env, &[3; 32]);
    let predicted = env
        .deployer()
        .with_address(registry.clone(), self_pay_id.clone())
        .deployed_address();
    let mut invalid_terms = terms.clone();
    invalid_terms.fee_recipient = predicted;
    registry_client.register_asset(&self_pay_id, &invalid_terms);
    assert!(registry_client
        .try_create_funding_pool(&self_pay_id)
        .is_err());
    assert_eq!(registry_client.get_asset(&self_pay_id).funding_pool, None);

    // Time can advance between registering the terms and deploying the pool.
    let next_id = BytesN::from_array(&env, &[2; 32]);
    registry_client.register_asset(&next_id, &terms);
    env.ledger().set_timestamp(terms.deadline);
    assert!(registry_client.try_create_funding_pool(&next_id).is_err());
    assert_eq!(registry_client.get_asset(&next_id).funding_pool, None);
}

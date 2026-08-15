use super::{ChildPiggybank, ChildPiggybankClient, PiggyBankError};
use soroban_sdk::{
    testutils::{Address as _, Ledger},
    token, Address, Env,
};

const START_TIME: u64 = 1_700_000_000;
const UNLOCK_TIME: u64 = START_TIME + 86_400;

struct Fixture {
    env: Env,
    client: ChildPiggybankClient<'static>,
    token: Address,
    token_client: token::TokenClient<'static>,
    parent: Address,
    guardian: Address,
    beneficiary: Address,
    donor: Address,
}

fn create_fixture(goal_amount: i128, monthly_limit: i128) -> Fixture {
    let env = Env::default();
    env.mock_all_auths_allowing_non_root_auth();
    env.ledger().set_timestamp(START_TIME);

    let admin = Address::generate(&env);
    let parent = Address::generate(&env);
    let guardian = Address::generate(&env);
    let beneficiary = Address::generate(&env);
    let donor = Address::generate(&env);

    let asset = env.register_stellar_asset_contract_v2(admin);
    let token = asset.address();
    let token_client = token::TokenClient::new(&env, &token);
    let token_admin = token::StellarAssetClient::new(&env, &token);

    token_admin.mint(&parent, &2_000);
    token_admin.mint(&donor, &2_000);

    let contract_id = env.register_contract(None, ChildPiggybank);
    let client = ChildPiggybankClient::new(&env, &contract_id);

    client.initialize_with_plan(
        &token,
        &beneficiary,
        &parent,
        &guardian,
        &UNLOCK_TIME,
        &goal_amount,
        &monthly_limit,
    );

    Fixture {
        env,
        client,
        token,
        token_client,
        parent,
        guardian,
        beneficiary,
        donor,
    }
}

#[test]
fn initializes_plan_and_exposes_roles() {
    let fixture = create_fixture(1_000, 250);

    assert!(fixture.client.is_initialized());
    assert_eq!(fixture.client.get_token(), fixture.token);
    assert_eq!(fixture.client.get_parent(), fixture.parent);
    assert_eq!(fixture.client.get_guardian(), fixture.guardian);
    assert_eq!(fixture.client.get_beneficiary(), fixture.beneficiary);
    assert_eq!(fixture.client.get_goal_amount(), 1_000);
    assert_eq!(fixture.client.get_monthly_limit(), 250);
    assert!(!fixture.client.is_goal_reached());
}

#[test]
fn deposits_tokens_tracks_totals_and_reaches_goal() {
    let fixture = create_fixture(300, 0);

    fixture.client.deposit(&fixture.parent, &125);
    fixture.client.deposit(&fixture.donor, &200);

    assert_eq!(fixture.client.balance(), 325);
    assert_eq!(fixture.client.get_total_deposited(), 325);
    assert_eq!(fixture.client.get_contribution(&fixture.parent), 125);
    assert_eq!(fixture.client.get_contribution(&fixture.donor), 200);
    assert_eq!(
        fixture.client.get_monthly_contribution(&fixture.parent),
        125
    );
    assert!(fixture.client.is_goal_reached());
    assert_eq!(fixture.token_client.balance(&fixture.parent), 1_875);
}

#[test]
fn rejects_deposits_that_exceed_monthly_limit() {
    let fixture = create_fixture(1_000, 200);

    fixture.client.deposit(&fixture.parent, &150);
    let result = fixture.client.try_deposit(&fixture.parent, &75);

    assert_eq!(result, Err(Ok(PiggyBankError::MonthlyLimitExceeded)));
    assert_eq!(fixture.client.balance(), 150);
}

#[test]
fn guardian_can_pause_and_resume_contract_activity() {
    let fixture = create_fixture(1_000, 0);

    fixture.client.set_paused(&fixture.guardian, &true);
    assert!(fixture.client.is_paused());
    assert_eq!(
        fixture.client.try_deposit(&fixture.parent, &50),
        Err(Ok(PiggyBankError::Paused))
    );

    fixture.client.set_paused(&fixture.guardian, &false);
    fixture.client.deposit(&fixture.parent, &50);

    assert_eq!(fixture.client.balance(), 50);
}

#[test]
fn beneficiary_withdraws_after_unlock_time() {
    let fixture = create_fixture(1_000, 0);

    fixture.client.deposit(&fixture.parent, &400);
    assert_eq!(
        fixture.client.try_withdraw(&fixture.beneficiary),
        Err(Ok(PiggyBankError::NotUnlocked))
    );

    fixture.env.ledger().set_timestamp(UNLOCK_TIME + 1);
    fixture.client.withdraw(&fixture.beneficiary);

    assert_eq!(fixture.client.balance(), 0);
    assert_eq!(fixture.token_client.balance(&fixture.beneficiary), 400);
}

#[test]
fn parent_can_update_guardian_plan_and_lock() {
    let fixture = create_fixture(1_000, 100);
    let next_guardian = Address::generate(&fixture.env);

    fixture.client.set_guardian(&next_guardian);
    fixture.client.configure_plan(&2_500, &500);
    fixture.client.extend_lock(&(UNLOCK_TIME + 5_000));

    assert_eq!(fixture.client.get_guardian(), next_guardian);
    assert_eq!(fixture.client.get_goal_amount(), 2_500);
    assert_eq!(fixture.client.get_monthly_limit(), 500);
    assert_eq!(fixture.client.get_unlock_timestamp(), UNLOCK_TIME + 5_000);
}

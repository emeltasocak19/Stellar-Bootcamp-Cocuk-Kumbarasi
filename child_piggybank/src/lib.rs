#![no_std]

use soroban_sdk::{
    contract, contracterror, contractimpl, contracttype, symbol_short, token, Address, Env, Symbol,
};

const SECONDS_PER_MONTH: u64 = 30 * 24 * 60 * 60;

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum PiggyBankError {
    AlreadyInitialized = 1,
    NotInitialized = 2,
    InvalidUnlockTime = 3,
    InvalidAmount = 4,
    InvalidPlan = 5,
    Paused = 6,
    NotUnlocked = 7,
    MustExtendLock = 8,
    Unauthorized = 9,
    MonthlyLimitExceeded = 10,
}

#[contracttype]
#[derive(Clone)]
pub enum DataKey {
    Token,
    Beneficiary,
    Parent,
    Guardian,
    UnlockTs,
    GoalAmount,
    MonthlyLimit,
    Paused,
    TotalDeposited,
    Contribution(Address),
    MonthlyContribution(Address, u64),
}

#[contract]
pub struct ChildPiggybank;

fn ensure_initialized(env: &Env) -> Result<(), PiggyBankError> {
    if env.storage().persistent().has(&DataKey::Token) {
        Ok(())
    } else {
        Err(PiggyBankError::NotInitialized)
    }
}

fn ensure_not_paused(env: &Env) -> Result<(), PiggyBankError> {
    if read_bool(env, DataKey::Paused) {
        Err(PiggyBankError::Paused)
    } else {
        Ok(())
    }
}

fn read_address(env: &Env, key: DataKey) -> Result<Address, PiggyBankError> {
    env.storage()
        .persistent()
        .get(&key)
        .ok_or(PiggyBankError::NotInitialized)
}

fn read_u64(env: &Env, key: DataKey) -> Result<u64, PiggyBankError> {
    env.storage()
        .persistent()
        .get(&key)
        .ok_or(PiggyBankError::NotInitialized)
}

fn read_i128(env: &Env, key: DataKey) -> i128 {
    env.storage().persistent().get(&key).unwrap_or(0)
}

fn read_bool(env: &Env, key: DataKey) -> bool {
    env.storage().persistent().get(&key).unwrap_or(false)
}

fn write_address(env: &Env, key: DataKey, val: &Address) {
    env.storage().persistent().set(&key, val);
}

fn write_i128(env: &Env, key: DataKey, val: i128) {
    env.storage().persistent().set(&key, &val);
}

fn write_u64(env: &Env, key: DataKey, val: u64) {
    env.storage().persistent().set(&key, &val);
}

fn write_bool(env: &Env, key: DataKey, val: bool) {
    env.storage().persistent().set(&key, &val);
}

fn month_bucket(env: &Env) -> u64 {
    env.ledger().timestamp() / SECONDS_PER_MONTH
}

fn ensure_parent(env: &Env) -> Result<Address, PiggyBankError> {
    let parent = read_address(env, DataKey::Parent)?;
    parent.require_auth();
    Ok(parent)
}

fn ensure_operator(env: &Env, operator: &Address) -> Result<(), PiggyBankError> {
    let parent = read_address(env, DataKey::Parent)?;
    let guardian = read_address(env, DataKey::Guardian)?;

    if *operator != parent && *operator != guardian {
        return Err(PiggyBankError::Unauthorized);
    }

    operator.require_auth();
    Ok(())
}

fn goal_reached(env: &Env) -> bool {
    let goal = read_i128(env, DataKey::GoalAmount);
    goal > 0 && read_i128(env, DataKey::TotalDeposited) >= goal
}

fn save_initial_state(
    env: &Env,
    token: &Address,
    beneficiary: &Address,
    parent: &Address,
    guardian: &Address,
    unlock_timestamp: u64,
    goal_amount: i128,
    monthly_limit: i128,
) {
    write_address(env, DataKey::Token, token);
    write_address(env, DataKey::Beneficiary, beneficiary);
    write_address(env, DataKey::Parent, parent);
    write_address(env, DataKey::Guardian, guardian);
    write_u64(env, DataKey::UnlockTs, unlock_timestamp);
    write_i128(env, DataKey::GoalAmount, goal_amount);
    write_i128(env, DataKey::MonthlyLimit, monthly_limit);
    write_bool(env, DataKey::Paused, false);
    write_i128(env, DataKey::TotalDeposited, 0);
}

#[contractimpl]
impl ChildPiggybank {
    pub fn initialize(
        env: Env,
        token: Address,
        beneficiary: Address,
        parent: Address,
        unlock_timestamp: u64,
    ) -> Result<(), PiggyBankError> {
        Self::initialize_with_plan(
            env,
            token,
            beneficiary,
            parent.clone(),
            parent,
            unlock_timestamp,
            0,
            0,
        )
    }

    pub fn initialize_with_plan(
        env: Env,
        token: Address,
        beneficiary: Address,
        parent: Address,
        guardian: Address,
        unlock_timestamp: u64,
        goal_amount: i128,
        monthly_limit: i128,
    ) -> Result<(), PiggyBankError> {
        if env.storage().persistent().has(&DataKey::Token) {
            return Err(PiggyBankError::AlreadyInitialized);
        }

        if unlock_timestamp <= env.ledger().timestamp() {
            return Err(PiggyBankError::InvalidUnlockTime);
        }

        if goal_amount < 0 || monthly_limit < 0 {
            return Err(PiggyBankError::InvalidPlan);
        }

        save_initial_state(
            &env,
            &token,
            &beneficiary,
            &parent,
            &guardian,
            unlock_timestamp,
            goal_amount,
            monthly_limit,
        );

        env.events().publish(
            (symbol_short!("init"), parent),
            (
                beneficiary,
                guardian,
                unlock_timestamp,
                goal_amount,
                monthly_limit,
            ),
        );

        Ok(())
    }

    pub fn deposit(env: Env, from: Address, amount: i128) -> Result<(), PiggyBankError> {
        ensure_initialized(&env)?;
        ensure_not_paused(&env)?;

        if amount <= 0 {
            return Err(PiggyBankError::InvalidAmount);
        }

        from.require_auth();

        let monthly_limit = read_i128(&env, DataKey::MonthlyLimit);
        let month = month_bucket(&env);
        let monthly_key = DataKey::MonthlyContribution(from.clone(), month);
        let monthly_total = read_i128(&env, monthly_key.clone()) + amount;

        if monthly_limit > 0 && monthly_total > monthly_limit {
            return Err(PiggyBankError::MonthlyLimitExceeded);
        }

        let token_address = read_address(&env, DataKey::Token)?;
        let this = env.current_contract_address();
        let token_client = token::TokenClient::new(&env, &token_address);
        token_client.transfer(&from, &this, &amount);

        write_i128(&env, monthly_key, monthly_total);

        let contributor_key = DataKey::Contribution(from.clone());
        let contributor_total = read_i128(&env, contributor_key.clone()) + amount;
        write_i128(&env, contributor_key, contributor_total);

        let total = read_i128(&env, DataKey::TotalDeposited) + amount;
        write_i128(&env, DataKey::TotalDeposited, total);

        env.events().publish(
            (symbol_short!("deposit"), from),
            (amount, total, goal_reached(&env)),
        );

        if goal_reached(&env) {
            env.events().publish((symbol_short!("goal"),), total);
        }

        Ok(())
    }

    pub fn withdraw(env: Env, to: Address) -> Result<(), PiggyBankError> {
        ensure_initialized(&env)?;

        let beneficiary = read_address(&env, DataKey::Beneficiary)?;
        beneficiary.require_auth();

        let unlock_ts = read_u64(&env, DataKey::UnlockTs)?;
        if env.ledger().timestamp() < unlock_ts {
            return Err(PiggyBankError::NotUnlocked);
        }

        let token_address = read_address(&env, DataKey::Token)?;
        let this = env.current_contract_address();
        let token_client = token::TokenClient::new(&env, &token_address);
        let balance = token_client.balance(&this);

        if balance > 0 {
            token_client.transfer(&this, &to, &balance);
        }

        env.events()
            .publish((symbol_short!("withdraw"), beneficiary), (to, balance));

        Ok(())
    }

    pub fn extend_lock(env: Env, new_unlock_timestamp: u64) -> Result<(), PiggyBankError> {
        ensure_initialized(&env)?;
        ensure_not_paused(&env)?;

        ensure_parent(&env)?;

        let current = read_u64(&env, DataKey::UnlockTs)?;
        if new_unlock_timestamp <= current {
            return Err(PiggyBankError::MustExtendLock);
        }

        write_u64(&env, DataKey::UnlockTs, new_unlock_timestamp);
        env.events().publish(
            (symbol_short!("lock_ext"),),
            (current, new_unlock_timestamp),
        );

        Ok(())
    }

    pub fn set_guardian(env: Env, guardian: Address) -> Result<(), PiggyBankError> {
        ensure_initialized(&env)?;
        let parent = ensure_parent(&env)?;
        write_address(&env, DataKey::Guardian, &guardian);
        env.events()
            .publish((symbol_short!("guardian"), parent), guardian);

        Ok(())
    }

    pub fn configure_plan(
        env: Env,
        goal_amount: i128,
        monthly_limit: i128,
    ) -> Result<(), PiggyBankError> {
        ensure_initialized(&env)?;
        ensure_not_paused(&env)?;
        ensure_parent(&env)?;

        if goal_amount < 0 || monthly_limit < 0 {
            return Err(PiggyBankError::InvalidPlan);
        }

        write_i128(&env, DataKey::GoalAmount, goal_amount);
        write_i128(&env, DataKey::MonthlyLimit, monthly_limit);

        env.events()
            .publish((symbol_short!("plan"),), (goal_amount, monthly_limit));

        Ok(())
    }

    pub fn set_paused(env: Env, operator: Address, paused: bool) -> Result<(), PiggyBankError> {
        ensure_initialized(&env)?;
        ensure_operator(&env, &operator)?;
        write_bool(&env, DataKey::Paused, paused);

        let topic: Symbol = if paused {
            symbol_short!("paused")
        } else {
            symbol_short!("resumed")
        };
        env.events().publish((topic, operator), paused);

        Ok(())
    }

    pub fn get_token(env: Env) -> Result<Address, PiggyBankError> {
        read_address(&env, DataKey::Token)
    }

    pub fn get_beneficiary(env: Env) -> Result<Address, PiggyBankError> {
        read_address(&env, DataKey::Beneficiary)
    }

    pub fn get_parent(env: Env) -> Result<Address, PiggyBankError> {
        read_address(&env, DataKey::Parent)
    }

    pub fn get_guardian(env: Env) -> Result<Address, PiggyBankError> {
        read_address(&env, DataKey::Guardian)
    }

    pub fn get_unlock_timestamp(env: Env) -> Result<u64, PiggyBankError> {
        read_u64(&env, DataKey::UnlockTs)
    }

    pub fn get_goal_amount(env: Env) -> Result<i128, PiggyBankError> {
        ensure_initialized(&env)?;
        Ok(read_i128(&env, DataKey::GoalAmount))
    }

    pub fn get_monthly_limit(env: Env) -> Result<i128, PiggyBankError> {
        ensure_initialized(&env)?;
        Ok(read_i128(&env, DataKey::MonthlyLimit))
    }

    pub fn get_total_deposited(env: Env) -> Result<i128, PiggyBankError> {
        ensure_initialized(&env)?;
        Ok(read_i128(&env, DataKey::TotalDeposited))
    }

    pub fn get_contribution(env: Env, contributor: Address) -> Result<i128, PiggyBankError> {
        ensure_initialized(&env)?;
        Ok(read_i128(&env, DataKey::Contribution(contributor)))
    }

    pub fn get_monthly_contribution(
        env: Env,
        contributor: Address,
    ) -> Result<i128, PiggyBankError> {
        ensure_initialized(&env)?;
        Ok(read_i128(
            &env,
            DataKey::MonthlyContribution(contributor, month_bucket(&env)),
        ))
    }

    pub fn is_initialized(env: Env) -> bool {
        env.storage().persistent().has(&DataKey::Token)
    }

    pub fn is_paused(env: Env) -> Result<bool, PiggyBankError> {
        ensure_initialized(&env)?;
        Ok(read_bool(&env, DataKey::Paused))
    }

    pub fn is_goal_reached(env: Env) -> Result<bool, PiggyBankError> {
        ensure_initialized(&env)?;
        Ok(goal_reached(&env))
    }

    pub fn time_remaining(env: Env) -> Result<u64, PiggyBankError> {
        let unlock_ts = read_u64(&env, DataKey::UnlockTs)?;
        Ok(unlock_ts.saturating_sub(env.ledger().timestamp()))
    }

    pub fn token_symbol(env: Env) -> Result<soroban_sdk::String, PiggyBankError> {
        ensure_initialized(&env)?;
        let token_address = read_address(&env, DataKey::Token)?;
        let token_client = token::TokenClient::new(&env, &token_address);
        Ok(token_client.symbol())
    }

    pub fn token_decimals(env: Env) -> Result<u32, PiggyBankError> {
        ensure_initialized(&env)?;
        let token_address = read_address(&env, DataKey::Token)?;
        let token_client = token::TokenClient::new(&env, &token_address);
        Ok(token_client.decimals())
    }

    pub fn balance(env: Env) -> Result<i128, PiggyBankError> {
        ensure_initialized(&env)?;
        let token_address = read_address(&env, DataKey::Token)?;
        let this = env.current_contract_address();
        let token_client = token::TokenClient::new(&env, &token_address);
        Ok(token_client.balance(&this))
    }
}

#[cfg(test)]
mod test;

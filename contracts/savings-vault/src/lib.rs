//! AnchorOS — SavingsVault Soroban Contract
//!
//! Supports individual savings vaults and group ROSCA (tontine) vaults.
//! - Members deposit USDC on a schedule
//! - Funds earn yield (via external yield protocol hook)
//! - Group vaults rotate payouts to members
//! - Late contributions incur a configurable penalty

#![no_std]
use soroban_sdk::{
    contract, contractimpl, contracttype, token, vec,
    Address, Env, String, Symbol, Vec, Map,
    auth::Context,
};

#[contracttype]
#[derive(Clone, Debug, PartialEq)]
pub enum VaultType {
    Individual,
    Group,
}

#[contracttype]
#[derive(Clone, Debug)]
pub struct VaultConfig {
    pub vault_id: String,
    pub vault_type: VaultType,
    pub members: Vec<Address>,
    pub payout_order: Vec<Address>,
    pub contribution_amount: i128,   // in stroops (1 USDC = 10_000_000 stroops)
    pub cycle_ledgers: u32,          // ledger count per cycle (~5s per ledger)
    pub penalty_bps: u32,            // basis points penalty for late payment
    pub lock_until_ledger: u32,
    pub asset: Address,              // USDC contract address
    pub creator: Address,
}

#[contracttype]
#[derive(Clone, Debug)]
pub struct VaultState {
    pub total_balance: i128,
    pub total_yield: i128,
    pub current_cycle: u32,
    pub last_cycle_ledger: u32,
    pub payout_index: u32,
    pub member_contributions: Map<Address, i128>,
    pub member_penalties: Map<Address, i128>,
    pub status: VaultStatus,
}

#[contracttype]
#[derive(Clone, Debug, PartialEq)]
pub enum VaultStatus {
    Active,
    Locked,
    Completed,
    Disputed,
}

const CONFIG_KEY:   &str = "config";
const STATE_KEY:    &str = "state";

#[contract]
pub struct SavingsVaultContract;

#[contractimpl]
impl SavingsVaultContract {
    /// Initialize a new vault. Called by vault creator.
    pub fn create_vault(
        env: Env,
        config: VaultConfig,
    ) -> Result<(), VaultError> {
        // Verify caller is the creator
        config.creator.require_auth();

        // Validate
        if config.members.is_empty() {
            return Err(VaultError::InvalidConfig);
        }
        if config.contribution_amount <= 0 {
            return Err(VaultError::InvalidAmount);
        }

        let state = VaultState {
            total_balance: 0,
            total_yield: 0,
            current_cycle: 0,
            last_cycle_ledger: env.ledger().sequence(),
            payout_index: 0,
            member_contributions: Map::new(&env),
            member_penalties: Map::new(&env),
            status: VaultStatus::Active,
        };

        env.storage().persistent().set(&Symbol::new(&env, CONFIG_KEY), &config);
        env.storage().persistent().set(&Symbol::new(&env, STATE_KEY), &state);

        env.events().publish(
            (Symbol::new(&env, "vault_created"), config.vault_id.clone()),
            (config.creator.clone(), config.vault_type.clone()),
        );

        Ok(())
    }

    /// Deposit into vault. Transfers USDC from caller to contract.
    pub fn deposit(
        env: Env,
        caller: Address,
        vault_id: String,
        amount: i128,
    ) -> Result<(), VaultError> {
        caller.require_auth();

        let config: VaultConfig = env.storage().persistent()
            .get(&Symbol::new(&env, CONFIG_KEY))
            .ok_or(VaultError::VaultNotFound)?;
        let mut state: VaultState = env.storage().persistent()
            .get(&Symbol::new(&env, STATE_KEY))
            .ok_or(VaultError::VaultNotFound)?;

        if state.status != VaultStatus::Active {
            return Err(VaultError::VaultLocked);
        }

        // Verify caller is a member
        if !config.members.contains(&caller) {
            return Err(VaultError::NotMember);
        }

        // Transfer USDC to contract
        let token_client = token::Client::new(&env, &config.asset);
        token_client.transfer(&caller, &env.current_contract_address(), &amount);

        // Record contribution
        let prev = state.member_contributions.get(caller.clone()).unwrap_or(0);
        state.member_contributions.set(caller.clone(), prev + amount);
        state.total_balance += amount;

        env.storage().persistent().set(&Symbol::new(&env, STATE_KEY), &state);

        env.events().publish(
            (Symbol::new(&env, "deposit"), vault_id),
            (caller, amount),
        );

        Ok(())
    }

    /// Execute payout for the current cycle's recipient (group ROSCA only).
    /// Can be called by any member after the cycle period has elapsed.
    pub fn execute_payout(
        env: Env,
        caller: Address,
    ) -> Result<i128, VaultError> {
        caller.require_auth();

        let config: VaultConfig = env.storage().persistent()
            .get(&Symbol::new(&env, CONFIG_KEY))
            .ok_or(VaultError::VaultNotFound)?;
        let mut state: VaultState = env.storage().persistent()
            .get(&Symbol::new(&env, STATE_KEY))
            .ok_or(VaultError::VaultNotFound)?;

        if config.vault_type != VaultType::Group {
            return Err(VaultError::InvalidOperation);
        }

        // Check cycle elapsed
        let current_ledger = env.ledger().sequence();
        if current_ledger < state.last_cycle_ledger + config.cycle_ledgers {
            return Err(VaultError::CycleNotElapsed);
        }

        // Get payout recipient
        let recipient = config.payout_order
            .get(state.payout_index)
            .ok_or(VaultError::CycleComplete)?;

        let payout_amount = config.contribution_amount * config.members.len() as i128;

        if state.total_balance < payout_amount {
            return Err(VaultError::InsufficientFunds);
        }

        // Transfer to recipient
        let token_client = token::Client::new(&env, &config.asset);
        token_client.transfer(&env.current_contract_address(), &recipient, &payout_amount);

        state.total_balance -= payout_amount;
        state.current_cycle += 1;
        state.payout_index += 1;
        state.last_cycle_ledger = current_ledger;

        // Mark complete if all members have received payout
        if state.payout_index >= config.payout_order.len() as u32 {
            state.status = VaultStatus::Completed;
        }

        env.storage().persistent().set(&Symbol::new(&env, STATE_KEY), &state);

        env.events().publish(
            (Symbol::new(&env, "payout_executed"),),
            (recipient, payout_amount, state.current_cycle),
        );

        Ok(payout_amount)
    }

    /// Withdraw from individual vault (after lock period).
    pub fn withdraw(
        env: Env,
        caller: Address,
        amount: i128,
    ) -> Result<(), VaultError> {
        caller.require_auth();

        let config: VaultConfig = env.storage().persistent()
            .get(&Symbol::new(&env, CONFIG_KEY))
            .ok_or(VaultError::VaultNotFound)?;
        let mut state: VaultState = env.storage().persistent()
            .get(&Symbol::new(&env, STATE_KEY))
            .ok_or(VaultError::VaultNotFound)?;

        if config.vault_type != VaultType::Individual {
            return Err(VaultError::InvalidOperation);
        }

        // Check lock period
        if env.ledger().sequence() < config.lock_until_ledger {
            return Err(VaultError::VaultLocked);
        }

        let member_balance = state.member_contributions.get(caller.clone()).unwrap_or(0);
        if amount > member_balance {
            return Err(VaultError::InsufficientFunds);
        }

        let token_client = token::Client::new(&env, &config.asset);
        token_client.transfer(&env.current_contract_address(), &caller, &amount);

        state.member_contributions.set(caller.clone(), member_balance - amount);
        state.total_balance -= amount;

        env.storage().persistent().set(&Symbol::new(&env, STATE_KEY), &state);

        Ok(())
    }

    /// Read vault state (simulation — no auth required).
    pub fn get_state(env: Env) -> Option<VaultState> {
        env.storage().persistent().get(&Symbol::new(&env, STATE_KEY))
    }

    /// Read vault config (simulation — no auth required).
    pub fn get_config(env: Env) -> Option<VaultConfig> {
        env.storage().persistent().get(&Symbol::new(&env, CONFIG_KEY))
    }

    /// Member balance query.
    pub fn member_balance(env: Env, member: Address) -> i128 {
        let state: VaultState = env.storage().persistent()
            .get(&Symbol::new(&env, STATE_KEY))
            .unwrap_or_else(|| panic!("vault not found"));
        state.member_contributions.get(member).unwrap_or(0)
    }
}

#[contracttype]
#[derive(Clone, Debug)]
pub enum VaultError {
    VaultNotFound,
    InvalidConfig,
    InvalidAmount,
    NotMember,
    VaultLocked,
    InsufficientFunds,
    CycleNotElapsed,
    CycleComplete,
    InvalidOperation,
}

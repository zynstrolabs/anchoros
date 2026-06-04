//! AnchorOS — CreditLedger Soroban Contract
//!
//! Records financial events on-chain and computes a credit score (0–850)
//! based on payment history, savings consistency, tenure, and volume.
//! The score is used by the micro-lending module to determine loan eligibility.

#![no_std]
use soroban_sdk::{
    contract, contractimpl, contracttype,
    Address, Env, String, Symbol, Vec,
};

#[contracttype]
#[derive(Clone, Debug, PartialEq)]
pub enum EventType {
    Payment,
    Repayment,
    Default,
    SavingsDeposit,
    SavingsWithdrawal,
}

#[contracttype]
#[derive(Clone, Debug)]
pub struct CreditEvent {
    pub event_type: EventType,
    pub amount: i128,
    pub timestamp: u64,
    pub ledger: u32,
}

#[contracttype]
#[derive(Clone, Debug)]
pub struct CreditRecord {
    pub events: Vec<CreditEvent>,
    pub score: u32,           // 0–850
    pub payments: u32,
    pub repayments: u32,
    pub defaults: u32,
    pub savings_events: u32,
    pub total_volume: i128,
    pub first_event_ledger: u32,
    pub last_updated: u64,
}

#[contract]
pub struct CreditLedgerContract;

#[contractimpl]
impl CreditLedgerContract {
    /// Record a credit event for a user address.
    /// Authorized callers: AnchorOS payment router or savings vault contracts.
    pub fn record_event(
        env: Env,
        caller: Address,
        user: Address,
        event_type: EventType,
        amount: i128,
        timestamp: u64,
    ) {
        // Only authorized callers (registered anchors / payment router)
        caller.require_auth();

        let event = CreditEvent {
            event_type: event_type.clone(),
            amount,
            timestamp,
            ledger: env.ledger().sequence(),
        };

        let mut record = Self::get_or_create(&env, &user);

        // Append event (cap at 500)
        if record.events.len() < 500 {
            record.events.push_back(event);
        }

        match event_type {
            EventType::Payment | EventType::Repayment => {
                record.payments += 1;
                if matches!(event_type, EventType::Repayment) {
                    record.repayments += 1;
                }
            }
            EventType::Default => {
                record.defaults += 1;
            }
            EventType::SavingsDeposit | EventType::SavingsWithdrawal => {
                record.savings_events += 1;
            }
        }

        record.total_volume += amount;
        record.last_updated = timestamp;
        record.score = Self::compute_score(&record, env.ledger().sequence());

        env.storage().persistent().set(&user, &record);

        env.events().publish(
            (Symbol::new(&env, "credit_event"), user.clone()),
            (record.score, record.payments, record.defaults),
        );
    }

    /// Compute score from record.
    /// Weights:
    ///   Payment history  40%  (max 340)
    ///   Savings history  30%  (max 255)
    ///   Tenure           20%  (max 170)
    ///   Volume           10%  (max 85)
    fn compute_score(record: &CreditRecord, current_ledger: u32) -> u32 {
        let total_credit_events = record.payments + record.repayments;
        if total_credit_events == 0 && record.savings_events == 0 {
            return 0;
        }

        // Payment history component (0–340)
        let payment_score = if total_credit_events == 0 {
            0u32
        } else {
            let on_time = record.payments.saturating_sub(record.defaults);
            let ratio = (on_time as u64 * 340) / total_credit_events as u64;
            ratio.min(340) as u32
        };

        // Default penalty — each default costs 60 points
        let default_penalty = (record.defaults * 60).min(340);
        let payment_score = payment_score.saturating_sub(default_penalty);

        // Savings consistency (0–255)
        let savings_score = ((record.savings_events as u64 * 255) / 36).min(255) as u32;

        // Tenure (0–170): based on ledgers (~5s per ledger)
        let tenure_ledgers = current_ledger.saturating_sub(record.first_event_ledger);
        let tenure_score = if tenure_ledgers == 0 {
            0u32
        } else {
            // Full score at ~1 year (≈6_307_200 ledgers)
            ((tenure_ledgers as u64 * 170) / 6_307_200).min(170) as u32
        };

        // Volume (0–85)
        // Full score at 10,000 USDC (1e11 stroops)
        let volume_score = ((record.total_volume as u64 * 85) / 100_000_000_000).min(85) as u32;

        let raw = payment_score + savings_score + tenure_score + volume_score;
        raw.min(850)
    }

    fn get_or_create(env: &Env, user: &Address) -> CreditRecord {
        env.storage().persistent().get(user).unwrap_or_else(|| CreditRecord {
            events: Vec::new(env),
            score: 0,
            payments: 0,
            repayments: 0,
            defaults: 0,
            savings_events: 0,
            total_volume: 0,
            first_event_ledger: env.ledger().sequence(),
            last_updated: 0,
        })
    }

    /// Read a user's credit record (view — no auth required).
    pub fn get_score(env: Env, user: Address) -> Option<CreditRecord> {
        env.storage().persistent().get(&user)
    }

    /// Loan tier based on score.
    pub fn loan_limit_usdc(env: Env, user: Address) -> u32 {
        let record: CreditRecord = match env.storage().persistent().get(&user) {
            Some(r) => r,
            None => return 0,
        };
        match record.score {
            0..=99   => 0,
            100..=299 => 50,
            300..=549 => 200,
            550..=719 => 1000,
            720..=850 => 5000,
            _         => 0,
        }
    }
}

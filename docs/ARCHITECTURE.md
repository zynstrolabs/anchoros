# AnchorOS — Architecture Document

## System Overview

AnchorOS is a layered financial infrastructure stack. Each layer has clear boundaries, and Stellar is the irreplaceable settlement substrate — not an optional backend choice.

```
Layer 5 — Business Logic    : AnchorOS app (Next.js 14)
Layer 4 — Smart Contracts   : Soroban (Rust) — 5 contracts
Layer 3 — Settlement        : Stellar Network (Horizon + DEX)
Layer 2 — Stablecoins       : USDC, EURC, local-currency anchors
Layer 1 — Off-ramps         : SEP-compliant anchor partners
```

## Soroban Contracts

### 1. PaymentRouter
Orchestrates path payments. Wraps Stellar's native path payment operation with:
- Fee calculation and collection to treasury account
- Slippage protection (configurable tolerance)
- Memo encoding for anchor routing

### 2. SavingsVault
Individual and group (ROSCA) savings vaults:
- Deposit, withdraw, payout operations
- Cycle-based rotation for group vaults
- Penalty enforcement for late contributions
- Yield hook (external yield protocol integration point)

### 3. ConditionalGrant (Aid)
Humanitarian aid escrow:
- Multi-tranche conditional release
- Oracle-triggered attestation (health visits, school attendance)
- Full on-chain audit log
- Biometric oracle integration point

### 4. CreditLedger
On-chain credit scoring:
- Event recording (payment, repayment, default, savings)
- Weighted score computation (0–850)
- Loan tier determination
- Soulbound ClearPass Score NFT issuance

### 5. TradeEscrow
B2B trade finance:
- Milestone-based fund release
- Multi-party confirmation (buyer + seller + oracle)
- Dispute flagging with arbitration hook
- Shipping API oracle integration point

## Data Flow: Cross-Border Payment

```
1. User enters send amount + recipient phone
2. App calls Stellar Horizon path payment API for quote
3. App builds path payment XDR (source→USDC→dest asset)
4. User signs via Freighter wallet
5. App submits signed XDR to Stellar network
6. Stellar DEX settles in ~5 seconds
7. Destination anchor (e.g. Flutterwave) detects incoming USDC
8. Anchor converts USDC → NGN and pushes to recipient's mobile money
9. CreditLedger contract records payment event → updates credit score
10. Dashboard updates with confirmed transaction
```

## Identity Architecture

```
User's Stellar keypair
       │
       ▼
DID: did:stellar:{publicKey}
       │
       ├── KYC Level 1: Phone OTP (stored off-chain, hash on-chain)
       ├── KYC Level 2: Biometric hash (IPFS + Stellar data entry)
       ├── KYC Level 3: Document hash (IPFS + Stellar data entry)
       └── Credit Score: CreditLedger contract (on-chain)

Verifiable Credentials:
  - Stored: IPFS (content-addressed)
  - Anchored: SHA-256 hash in Stellar account manage_data entry
  - Format: W3C VC v1.1 JSON-LD
  - Portability: User exports credential JSON, third-party verifies hash
```

## Security Model

### Key Management
- MVP: User holds secret key (local storage, encrypted)
- Production: Freighter hardware wallet integration
- Enterprise: Multisig threshold accounts for NGO treasury

### Contract Security
- All contracts audited by Certik + OtterSec before mainnet
- Upgrade pattern: no-upgrade (immutable) for V1 contracts
- V2+: governance multisig upgrade via timelock

### KYC / AML
- Level 1 ($200/day): Phone verification only
- Level 2 ($2,000/day): ID or biometric
- Level 3 ($10,000/day): Full document KYC
- AML screening: Chainalysis integration on all addresses

## Anchor Integration (SEP Protocol)

AnchorOS uses the Stellar Ecosystem Protocol anchor network:

```
SEP-1  : stellar.toml discovery
SEP-10 : Authentication (JWT challenge-response)
SEP-12 : KYC info submission
SEP-24 : Interactive deposit/withdraw
SEP-31 : Direct cross-border payment
```

Each corridor uses a licensed, regulated anchor as the fiat on/off-ramp.
AnchorOS itself is a non-custodial protocol layer — no direct fiat custody.

## Scalability

Stellar handles 1,000+ TPS with 5-second finality.
At 1M users sending once/week: ~1.6 TPS — well within capacity.
At 10M users: ~16 TPS — still trivially within Stellar's limits.
USDC on Stellar has deep liquidity (>$500M on-chain).

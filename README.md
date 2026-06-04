# AnchorOS 🌍

> **The Global Financial Operating System for the Unbanked — Built on Stellar**

AnchorOS is a Stellar-native financial infrastructure platform delivering instant cross-border payments, programmable savings (ROSCA vaults), conditional aid distribution, micro-lending, and decentralized trade finance — to the 1.4 billion adults worldwide who are unbanked or severely underbanked.

[![Built on Stellar](https://img.shields.io/badge/Built%20on-Stellar-09b3d8?style=flat-square)](https://stellar.org)
[![Soroban](https://img.shields.io/badge/Smart%20Contracts-Soroban-6c63ff?style=flat-square)](https://soroban.stellar.org)
[![Next.js](https://img.shields.io/badge/Next.js-14-black?style=flat-square)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.5-3178c6?style=flat-square)](https://typescriptlang.org)
[![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)](LICENSE)

---

## 🌟 Product Pillars

| Pillar | Description | Stellar Primitive |
|---|---|---|
| **AnchorOS Send** | Cross-border remittances in <5s at <1% fee | Path payments + USDC bridge |
| **AnchorOS Save** | Individual & group ROSCA vaults earning 4.8% APY | Soroban `SavingsVault` contract |
| **AnchorOS Identity** | W3C DID self-sovereign identity, no government ID needed | Stellar account + IPFS credentials |
| **AnchorOS Aid** | Conditional cash transfers with on-chain audit | Soroban `ConditionalGrant` contract |
| **AnchorOS Trade** | B2B escrow replacing letters of credit | Soroban `TradeEscrow` contract |

---

## 📁 Project Structure

```
anchoros/
├── src/
│   ├── app/                    # Next.js 14 App Router
│   │   ├── layout.tsx          # Root layout
│   │   ├── page.tsx            # Entry point
│   │   └── api/
│   │       ├── quote/          # FX quote endpoint
│   │       ├── account/        # Account + credit score
│   │       └── health/         # Service health check
│   ├── components/
│   │   ├── layout/
│   │   │   └── AppShell.tsx    # Sidebar navigation shell
│   │   └── pages/
│   │       ├── LandingPage.tsx # Wallet connect + onboarding
│   │       ├── Dashboard.tsx   # Balance, quick actions, tx feed
│   │       ├── SendMoney.tsx   # 5-step payment flow
│   │       ├── Savings.tsx     # Vault management + ROSCA
│   │       ├── Identity.tsx    # DID + KYC levels
│   │       ├── Trade.tsx       # B2B trade escrow
│   │       ├── AidDistribution.tsx  # Conditional grants
│   │       └── TransactionHistory.tsx
│   ├── lib/
│   │   ├── stellar/
│   │   │   └── client.ts       # Stellar SDK wrapper (payments, DEX, anchors)
│   │   └── soroban/
│   │       └── contracts.ts    # Soroban contract clients (all 5 contracts)
│   ├── store/
│   │   └── index.ts            # Zustand global state
│   ├── types/
│   │   └── index.ts            # TypeScript types
│   └── styles/
│       └── globals.css         # AnchorOS design system
├── contracts/                  # Soroban smart contracts (Rust)
│   ├── savings-vault/          # Individual + ROSCA vault
│   ├── credit-ledger/          # On-chain credit scoring
│   ├── payment-router/         # Path payment orchestration
│   ├── conditional-grant/      # Aid escrow with oracle release
│   └── trade-escrow/          # B2B milestone escrow
├── docs/
│   └── ARCHITECTURE.md
├── Cargo.toml                  # Rust workspace
├── .env.example
└── README.md
```

---

## 🚀 Quick Start

### Prerequisites

- Node.js 20+
- npm 10+ or yarn
- [Freighter wallet](https://www.freighter.app/) browser extension (optional)
- Rust + `soroban-cli` (for contract deployment)

### 1. Clone & install

```bash
git clone https://github.com/YOUR_USERNAME/anchoros.git
cd anchoros
npm install
```

### 2. Configure environment

```bash
cp .env.example .env.local
# Edit .env.local with your values
```

### 3. Run development server

```bash
npm run dev
# Open http://localhost:3000
```

### 4. Connect wallet

- **Freighter**: Install the browser extension, create a testnet account, click "Freighter Wallet"
- **Create new**: Click "Create new wallet" — Friendbot funds it automatically on testnet
- **Import key**: Use an existing Stellar testnet secret key (starts with `S`)

---

## 🔧 Smart Contract Deployment

### Install Soroban CLI

```bash
cargo install --locked soroban-cli
rustup target add wasm32-unknown-unknown
```

### Build contracts

```bash
cd contracts/savings-vault
cargo build --target wasm32-unknown-unknown --release

cd ../credit-ledger
cargo build --target wasm32-unknown-unknown --release
```

### Deploy to testnet

```bash
# Set your funded testnet account
export DEPLOYER_SECRET=S...YOUR_SECRET_KEY...

# Deploy SavingsVault
soroban contract deploy \
  --wasm target/wasm32-unknown-unknown/release/anchoros_savings_vault.wasm \
  --source $DEPLOYER_SECRET \
  --network testnet

# Copy the returned contract ID to .env.local as SAVINGS_VAULT_CONTRACT_ID

# Deploy CreditLedger
soroban contract deploy \
  --wasm target/wasm32-unknown-unknown/release/anchoros_credit_ledger.wasm \
  --source $DEPLOYER_SECRET \
  --network testnet

# Copy to CREDIT_LEDGER_CONTRACT_ID
```

### Invoke contracts (testing)

```bash
# Create a savings vault
soroban contract invoke \
  --id $SAVINGS_VAULT_CONTRACT_ID \
  --source $DEPLOYER_SECRET \
  --network testnet \
  -- create_vault \
  --vault_id "test-vault-001" \
  --vault_type Individual \
  --contribution_amount 50000000  # 5 USDC in stroops

# Record a credit event
soroban contract invoke \
  --id $CREDIT_LEDGER_CONTRACT_ID \
  --source $DEPLOYER_SECRET \
  --network testnet \
  -- record_event \
  --user G...PUBLIC_KEY... \
  --event_type Payment \
  --amount 100000000 \
  --timestamp 1700000000
```

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│  Users: migrant workers · SMEs · NGOs · savings groups          │
│  Interface: React Native app · Web · USSD · WhatsApp bot        │
└────────────────────────┬────────────────────────────────────────┘
                         │
┌────────────────────────▼────────────────────────────────────────┐
│  Soroban Smart Contracts                                        │
│  PaymentRouter · SavingsVault · ConditionalGrant                │
│  CreditLedger · TradeEscrow                                     │
└────────────────────────┬────────────────────────────────────────┘
                         │
┌────────────────────────▼────────────────────────────────────────┐
│  Stellar Network                                                │
│  Path payments · Stellar DEX FX · 5s settlement · $0.0001 fee  │
│  USDC · EURC · XLM · local-currency anchor tokens              │
└────────────────────────┬────────────────────────────────────────┘
                         │
┌────────────────────────▼────────────────────────────────────────┐
│  Anchor Off-ramps                                               │
│  Flutterwave (NGN) · MTN MoMo · M-Pesa · GCash · MoneyGram     │
└─────────────────────────────────────────────────────────────────┘
```

---

## 💰 Revenue Model

| Stream | Mechanism | Year 3 Target |
|---|---|---|
| Transaction fees | 0.5–1.5% on remittances | $25M ARR |
| B2B SaaS | Aid dashboard ($500–5K/month/org) | $12M ARR |
| Yield spread | 0.5% on savings AUM | $5M ARR |
| Trade finance | 1.5% on escrow volume | $8M ARR |

---

## 🌍 Target Corridors (MVP)

| Corridor | Send | Receive | Fee | Method |
|---|---|---|---|---|
| UK → Nigeria | GBP | NGN | 1.2% | Flutterwave |
| US → Philippines | USD | PHP | 1.0% | GCash |
| US → Kenya | USD | KES | 1.5% | M-Pesa |
| EU → Ghana | EUR | GHS | 1.3% | MTN MoMo |

---

## 🛠️ Tech Stack

**Frontend**
- Next.js 14 (App Router)
- TypeScript 5.5
- Tailwind CSS 3
- Zustand (state management)
- Framer Motion (animations)
- Recharts (data visualization)

**Blockchain**
- Stellar SDK (`@stellar/stellar-sdk`)
- Freighter API (`@stellar/freighter-api`)
- Soroban RPC client
- Soroban smart contracts (Rust)

**APIs**
- Stellar Horizon (account, transactions, path payments)
- Stellar Soroban RPC (contract simulation + submission)
- SDF Anchor Network (SEP-6, SEP-24, SEP-31)
- Freighter browser wallet

---

## 📋 Development Roadmap

### Month 1–3: MVP
- [x] Project architecture
- [x] Stellar client (path payments, DEX quotes)
- [x] Soroban contract clients
- [x] UI: Landing, Dashboard, Send, Savings, Identity, Trade, Aid
- [ ] Freighter wallet full integration
- [ ] UK→Nigeria corridor live on testnet
- [ ] SavingsVault contract deployed

### Month 4–6: Traction
- [ ] US→Philippines corridor
- [ ] Group ROSCA vault MVP
- [ ] WhatsApp bot integration
- [ ] 10,000 users
- [ ] SDF grant application

### Month 7–9: Growth
- [ ] Credit scoring live
- [ ] Micro-lending pilot ($50–$200 USDC)
- [ ] Gulf→India corridor
- [ ] B2B Aid dashboard (NGO-facing)
- [ ] 50,000 users

### Month 10–12: Scale
- [ ] 5 corridors live
- [ ] 100,000 users
- [ ] $10M monthly transaction volume
- [ ] Series A raise ($5–10M)

---

## 🤝 Grant Opportunities

- **Stellar Development Foundation** — Build Better Challenge (up to $3M)
- **Stellar Community Fund** — Quarterly ecosystem grants
- **Gates Foundation** — Financial Inclusion program
- **USAID Development Innovation Ventures** — Up to $2M
- **Mastercard Foundation** — SME and financial inclusion
- **Omidyar Network** — Fintech for inclusion

---

## 🔐 Security

- All Soroban contracts audited before mainnet deployment
- Non-custodial: user keys never leave their device
- Freighter integration for hardware-level key security
- Transaction limits by KYC level
- Smart contract upgrade governance via multisig

---

## 📄 License

MIT License — see [LICENSE](LICENSE)

---

## 👤 Contributing

Pull requests welcome. For major changes, open an issue first.

```bash
git checkout -b feature/your-feature
npm run lint
npm run type-check
git commit -m "feat: your feature"
git push origin feature/your-feature
```

---

**Built with ❤️ for the 1.4 billion unbanked — on Stellar.**

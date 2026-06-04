/**
 * AnchorOS — Soroban Smart Contract Client
 *
 * Interfaces for all five AnchorOS Soroban contracts:
 *   1. PaymentRouter   — path payment orchestration + fee escrow
 *   2. SavingsVault    — individual + group (ROSCA) savings
 *   3. ConditionalGrant — escrow with oracle-triggered release
 *   4. CreditLedger    — on-chain repayment history → credit score
 *   5. TradeEscrow     — B2B trade finance with milestone release
 */

import {
  Contract,
  SorobanRpc,
  TransactionBuilder,
  Networks,
  BASE_FEE,
  xdr,
  nativeToScVal,
  scValToNative,
} from '@stellar/stellar-sdk';
import { NETWORK, STELLAR_NETWORK } from './client';

// ── Contract IDs (set via env after deployment) ──────────────────────────────

export const CONTRACT_IDS = {
  PAYMENT_ROUTER:    process.env.PAYMENT_ROUTER_CONTRACT_ID    || 'CAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABSC4',
  SAVINGS_VAULT:     process.env.SAVINGS_VAULT_CONTRACT_ID     || 'CAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABSC5',
  CONDITIONAL_GRANT: process.env.CONDITIONAL_GRANT_CONTRACT_ID || 'CAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABSC6',
  CREDIT_LEDGER:     process.env.CREDIT_LEDGER_CONTRACT_ID     || 'CAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABSC7',
  TRADE_ESCROW:      process.env.TRADE_ESCROW_CONTRACT_ID      || 'CAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABSC8',
} as const;

// ── Soroban RPC server ───────────────────────────────────────────────────────

export function getSorobanServer(): SorobanRpc.Server {
  return new SorobanRpc.Server(
    STELLAR_NETWORK === 'TESTNET'
      ? 'https://soroban-testnet.stellar.org'
      : 'https://soroban.stellar.org'
  );
}

// ── Types ─────────────────────────────────────────────────────────────────────

export interface VaultConfig {
  vaultId: string;
  type: 'individual' | 'group';
  members: string[];
  contributionAmount: string;
  contributionCycle: 'weekly' | 'biweekly' | 'monthly';
  payoutOrder: string[];
  penaltyPercent: number;
  lockPeriodDays: number;
}

export interface CreditEvent {
  userDid: string;
  eventType: 'payment' | 'repayment' | 'default' | 'savings_deposit';
  amount: string;
  timestamp: number;
}

export interface CreditScore {
  score: number;        // 0–850
  tier: 'none' | 'starter' | 'standard' | 'prime' | 'elite';
  maxLoanUsdc: number;
  events: number;
  lastUpdated: number;
}

export interface GrantConfig {
  grantId: string;
  beneficiaryDid: string;
  totalAmount: string;
  tranches: { amount: string; conditionType: string; conditionData: string }[];
  oracleAddress: string;
  expiryTimestamp: number;
}

export interface TradeEscrow {
  escrowId: string;
  buyerPublicKey: string;
  sellerPublicKey: string;
  amount: string;
  milestones: { description: string; percent: number; fulfilled: boolean }[];
  status: 'funded' | 'active' | 'completed' | 'disputed' | 'refunded';
  createdAt: number;
  expiresAt: number;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function creditTier(score: number): CreditScore['tier'] {
  if (score === 0) return 'none';
  if (score < 300) return 'starter';
  if (score < 550) return 'standard';
  if (score < 720) return 'prime';
  return 'elite';
}

function creditMaxLoan(score: number): number {
  if (score < 300) return 50;
  if (score < 550) return 200;
  if (score < 720) return 1000;
  return 5000;
}

/**
 * Build a Soroban contract call transaction (unsigned XDR).
 * The caller signs it with their wallet and submits via submitSorobanTx.
 */
export async function buildContractCallXdr(
  callerPublicKey: string,
  contractId: string,
  method: string,
  args: xdr.ScVal[]
): Promise<string> {
  const server = getSorobanServer();
  const contract = new Contract(contractId);

  // Load the account for sequence number
  const accountRes = await server.getAccount(callerPublicKey);

  const tx = new TransactionBuilder(accountRes as any, {
    fee: BASE_FEE,
    networkPassphrase:
      STELLAR_NETWORK === 'TESTNET' ? Networks.TESTNET : Networks.PUBLIC,
  })
    .addOperation(contract.call(method, ...args))
    .setTimeout(300)
    .build();

  // Simulate to get resource fee
  const simResult = await server.simulateTransaction(tx);
  if (SorobanRpc.Api.isSimulationError(simResult)) {
    throw new Error(`Simulation error: ${simResult.error}`);
  }

  const preparedTx = SorobanRpc.assembleTransaction(tx, simResult).build();
  return preparedTx.toXDR();
}

/**
 * Submit a signed Soroban transaction and poll for result
 */
export async function submitSorobanTx(signedXdr: string): Promise<{
  success: boolean;
  txHash: string;
  returnValue?: unknown;
}> {
  const server = getSorobanServer();
  const tx = TransactionBuilder.fromXDR(
    signedXdr,
    STELLAR_NETWORK === 'TESTNET' ? Networks.TESTNET : Networks.PUBLIC
  );

  const sendResult = await server.sendTransaction(tx as any);
  if (sendResult.status === 'ERROR') {
    throw new Error(`Submit error: ${JSON.stringify(sendResult.errorResult)}`);
  }

  const txHash = sendResult.hash;
  let retries = 0;

  while (retries < 30) {
    await new Promise((r) => setTimeout(r, 2000));
    const getResult = await server.getTransaction(txHash);

    if (getResult.status === SorobanRpc.Api.GetTransactionStatus.SUCCESS) {
      const returnValue = getResult.returnValue
        ? scValToNative(getResult.returnValue)
        : undefined;
      return { success: true, txHash, returnValue };
    }

    if (getResult.status === SorobanRpc.Api.GetTransactionStatus.FAILED) {
      throw new Error(`Transaction failed: ${txHash}`);
    }

    retries++;
  }

  throw new Error(`Transaction ${txHash} timed out after 60s`);
}

// ── Credit Ledger ─────────────────────────────────────────────────────────────

/**
 * Read a user's credit score from the CreditLedger contract (read-only simulation)
 */
export async function getCreditScore(userPublicKey: string): Promise<CreditScore> {
  const server = getSorobanServer();
  const contract = new Contract(CONTRACT_IDS.CREDIT_LEDGER);

  try {
    const accountRes = await server.getAccount(userPublicKey);
    const tx = new TransactionBuilder(accountRes as any, {
      fee: BASE_FEE,
      networkPassphrase:
        STELLAR_NETWORK === 'TESTNET' ? Networks.TESTNET : Networks.PUBLIC,
    })
      .addOperation(
        contract.call('get_score', nativeToScVal(userPublicKey, { type: 'address' }))
      )
      .setTimeout(30)
      .build();

    const sim = await server.simulateTransaction(tx);
    if (SorobanRpc.Api.isSimulationSuccess(sim) && sim.result?.retval) {
      const native = scValToNative(sim.result.retval) as any;
      const score = Number(native?.score ?? 0);
      return {
        score,
        tier: creditTier(score),
        maxLoanUsdc: creditMaxLoan(score),
        events: Number(native?.events ?? 0),
        lastUpdated: Number(native?.last_updated ?? 0),
      };
    }
  } catch {
    // Account not on chain yet — return zero score
  }

  return { score: 0, tier: 'none', maxLoanUsdc: 0, events: 0, lastUpdated: 0 };
}

/**
 * Build XDR to record a credit event on-chain
 */
export async function buildRecordCreditEventXdr(
  callerPublicKey: string,
  event: CreditEvent
): Promise<string> {
  return buildContractCallXdr(callerPublicKey, CONTRACT_IDS.CREDIT_LEDGER, 'record_event', [
    nativeToScVal(event.userDid, { type: 'string' }),
    nativeToScVal(event.eventType, { type: 'string' }),
    nativeToScVal(BigInt(Math.round(parseFloat(event.amount) * 1e7)), { type: 'i128' }),
    nativeToScVal(BigInt(event.timestamp), { type: 'u64' }),
  ]);
}

// ── Savings Vault ─────────────────────────────────────────────────────────────

/**
 * Build XDR to create a new savings vault (individual or group)
 */
export async function buildCreateVaultXdr(
  callerPublicKey: string,
  config: VaultConfig
): Promise<string> {
  return buildContractCallXdr(
    callerPublicKey,
    CONTRACT_IDS.SAVINGS_VAULT,
    'create_vault',
    [
      nativeToScVal(config.vaultId, { type: 'string' }),
      nativeToScVal(config.type, { type: 'string' }),
      nativeToScVal(config.members),
      nativeToScVal(BigInt(Math.round(parseFloat(config.contributionAmount) * 1e7)), { type: 'i128' }),
      nativeToScVal(config.contributionCycle, { type: 'string' }),
      nativeToScVal(BigInt(config.lockPeriodDays * 86400), { type: 'u64' }),
    ]
  );
}

/**
 * Build XDR to deposit into a savings vault
 */
export async function buildVaultDepositXdr(
  callerPublicKey: string,
  vaultId: string,
  amount: string
): Promise<string> {
  return buildContractCallXdr(
    callerPublicKey,
    CONTRACT_IDS.SAVINGS_VAULT,
    'deposit',
    [
      nativeToScVal(vaultId, { type: 'string' }),
      nativeToScVal(BigInt(Math.round(parseFloat(amount) * 1e7)), { type: 'i128' }),
    ]
  );
}

// ── Conditional Grant ─────────────────────────────────────────────────────────

/**
 * Build XDR to fund a conditional grant escrow (NGO → beneficiary)
 */
export async function buildFundGrantXdr(
  callerPublicKey: string,
  config: GrantConfig
): Promise<string> {
  return buildContractCallXdr(
    callerPublicKey,
    CONTRACT_IDS.CONDITIONAL_GRANT,
    'fund_grant',
    [
      nativeToScVal(config.grantId, { type: 'string' }),
      nativeToScVal(config.beneficiaryDid, { type: 'string' }),
      nativeToScVal(BigInt(Math.round(parseFloat(config.totalAmount) * 1e7)), { type: 'i128' }),
      nativeToScVal(config.oracleAddress, { type: 'address' }),
      nativeToScVal(BigInt(config.expiryTimestamp), { type: 'u64' }),
    ]
  );
}

// ── Trade Escrow ──────────────────────────────────────────────────────────────

/**
 * Build XDR to create a trade escrow (buyer locks funds)
 */
export async function buildTradeEscrowXdr(
  buyerPublicKey: string,
  escrow: Pick<TradeEscrow, 'escrowId' | 'sellerPublicKey' | 'amount' | 'expiresAt'>
): Promise<string> {
  return buildContractCallXdr(
    buyerPublicKey,
    CONTRACT_IDS.TRADE_ESCROW,
    'create_escrow',
    [
      nativeToScVal(escrow.escrowId, { type: 'string' }),
      nativeToScVal(escrow.sellerPublicKey, { type: 'address' }),
      nativeToScVal(BigInt(Math.round(parseFloat(escrow.amount) * 1e7)), { type: 'i128' }),
      nativeToScVal(BigInt(escrow.expiresAt), { type: 'u64' }),
    ]
  );
}

/**
 * Build XDR to confirm milestone delivery (seller or oracle)
 */
export async function buildConfirmMilestoneXdr(
  callerPublicKey: string,
  escrowId: string,
  milestoneIndex: number
): Promise<string> {
  return buildContractCallXdr(
    callerPublicKey,
    CONTRACT_IDS.TRADE_ESCROW,
    'confirm_milestone',
    [
      nativeToScVal(escrowId, { type: 'string' }),
      nativeToScVal(milestoneIndex, { type: 'u32' }),
    ]
  );
}

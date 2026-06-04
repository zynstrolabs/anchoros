/**
 * AnchorOS — Stellar Network Client
 * Wraps Stellar SDK for payments, account management, and DEX operations.
 */

import {
  Networks,
  Server,
  Keypair,
  Asset,
  TransactionBuilder,
  Operation,
  Memo,
  BASE_FEE,
  Horizon,
} from '@stellar/stellar-sdk';

export type StellarNetwork = 'TESTNET' | 'MAINNET';

const NETWORK_CONFIG = {
  TESTNET: {
    networkPassphrase: Networks.TESTNET,
    horizonUrl: 'https://horizon-testnet.stellar.org',
    sorobanUrl: 'https://soroban-testnet.stellar.org',
  },
  MAINNET: {
    networkPassphrase: Networks.PUBLIC,
    horizonUrl: 'https://horizon.stellar.org',
    sorobanUrl: 'https://soroban.stellar.org',
  },
} as const;

export const STELLAR_NETWORK = (process.env.NEXT_PUBLIC_STELLAR_NETWORK || 'TESTNET') as StellarNetwork;
export const NETWORK = NETWORK_CONFIG[STELLAR_NETWORK];

// Well-known Stellar assets
export const ASSETS = {
  XLM: Asset.native(),
  USDC: new Asset('USDC', 'GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN'),
  EURC: new Asset('EURC', 'GDHU6WRG4IEQXM5NZ4BMPKOXHW76MZM4Y2IEMFDVXBSDP6SJY4ITNPP'),
} as const;

// Corridor anchor configurations
export const ANCHOR_CORRIDORS: Record<string, AnchorConfig> = {
  'GBP-NGN': {
    id: 'flutterwave-ngn',
    name: 'Flutterwave',
    sendAsset: 'GBP',
    receiveAsset: 'NGN',
    bridgeAsset: ASSETS.USDC,
    transferDomain: 'flutterwave.stellar.org',
    feePercent: 1.2,
    estimatedMinutes: 1,
    countries: ['GB', 'NG'],
  },
  'USD-PHP': {
    id: 'gcash-php',
    name: 'GCash Anchor',
    sendAsset: 'USD',
    receiveAsset: 'PHP',
    bridgeAsset: ASSETS.USDC,
    transferDomain: 'gcash.stellar.org',
    feePercent: 1.0,
    estimatedMinutes: 1,
    countries: ['US', 'PH'],
  },
  'USD-KES': {
    id: 'mpesa-kes',
    name: 'M-Pesa Anchor',
    sendAsset: 'USD',
    receiveAsset: 'KES',
    bridgeAsset: ASSETS.USDC,
    transferDomain: 'mpesa.stellar.org',
    feePercent: 1.5,
    estimatedMinutes: 2,
    countries: ['US', 'KE'],
  },
  'EUR-GHS': {
    id: 'mtn-ghs',
    name: 'MTN MoMo',
    sendAsset: 'EUR',
    receiveAsset: 'GHS',
    bridgeAsset: ASSETS.USDC,
    transferDomain: 'mtn.stellar.org',
    feePercent: 1.3,
    estimatedMinutes: 1,
    countries: ['EU', 'GH'],
  },
};

export interface AnchorConfig {
  id: string;
  name: string;
  sendAsset: string;
  receiveAsset: string;
  bridgeAsset: Asset;
  transferDomain: string;
  feePercent: number;
  estimatedMinutes: number;
  countries: string[];
}

export interface PathPaymentQuote {
  sendAmount: string;
  receiveAmount: string;
  sendAsset: Asset;
  receiveAsset: Asset;
  path: Asset[];
  feeAmount: string;
  feePercent: number;
  exchangeRate: number;
  estimatedSeconds: number;
}

export interface AccountDetails {
  publicKey: string;
  balance: { asset: string; amount: string }[];
  sequence: string;
  isActivated: boolean;
}

/**
 * Get Stellar Horizon server instance
 */
export function getServer(): Server {
  return new Server(NETWORK.horizonUrl);
}

/**
 * Load account details from Stellar network
 */
export async function loadAccount(publicKey: string): Promise<AccountDetails> {
  const server = getServer();
  try {
    const account = await server.loadAccount(publicKey);
    return {
      publicKey,
      isActivated: true,
      sequence: account.sequence,
      balance: account.balances.map((b) => ({
        asset: b.asset_type === 'native' ? 'XLM' : `${(b as Horizon.HorizonApi.BalanceLine).asset_code}:${(b as any).asset_issuer}`,
        amount: b.balance,
      })),
    };
  } catch (e: any) {
    if (e?.response?.status === 404) {
      return { publicKey, isActivated: false, sequence: '0', balance: [] };
    }
    throw e;
  }
}

/**
 * Get the best path payment route via Stellar DEX
 */
export async function getPathPaymentQuote(
  sourceAsset: Asset,
  destAsset: Asset,
  destAmount: string,
  feePercent: number = 1.2
): Promise<PathPaymentQuote> {
  const server = getServer();

  const paths = await server
    .strictReceivePaths([sourceAsset], destAsset, destAmount)
    .call();

  if (!paths.records || paths.records.length === 0) {
    throw new Error(`No path found from ${sourceAsset.getCode()} to ${destAsset.getCode()}`);
  }

  const bestPath = paths.records[0];
  const sendAmount = parseFloat(bestPath.source_amount);
  const receiveAmount = parseFloat(destAmount);
  const fee = sendAmount * (feePercent / 100);
  const totalSend = sendAmount + fee;

  return {
    sendAmount: totalSend.toFixed(7),
    receiveAmount: destAmount,
    sendAsset: sourceAsset,
    receiveAsset: destAsset,
    path: bestPath.path.map((p: any) =>
      p.asset_type === 'native' ? Asset.native() : new Asset(p.asset_code, p.asset_issuer)
    ),
    feeAmount: fee.toFixed(7),
    feePercent,
    exchangeRate: receiveAmount / sendAmount,
    estimatedSeconds: 5,
  };
}

/**
 * Build a path payment transaction (does not sign or submit)
 */
export async function buildPathPaymentTransaction(
  senderPublicKey: string,
  quote: PathPaymentQuote,
  recipientPublicKey: string,
  memo?: string
): Promise<string> {
  const server = getServer();
  const account = await server.loadAccount(senderPublicKey);

  const slippage = 1.01; // 1% slippage tolerance
  const maxSendAmount = (parseFloat(quote.sendAmount) * slippage).toFixed(7);

  const builder = new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase: NETWORK.networkPassphrase,
  });

  builder.addOperation(
    Operation.pathPaymentStrictReceive({
      sendAsset: quote.sendAsset,
      sendMax: maxSendAmount,
      destination: recipientPublicKey,
      destAsset: quote.receiveAsset,
      destAmount: quote.receiveAmount,
      path: quote.path,
    })
  );

  if (memo) {
    builder.addMemo(Memo.text(memo.slice(0, 28)));
  }

  builder.setTimeout(180);
  const tx = builder.build();
  return tx.toXDR();
}

/**
 * Submit a signed transaction XDR to the network
 */
export async function submitTransaction(signedXdr: string): Promise<{
  hash: string;
  ledger: number;
  successful: boolean;
}> {
  const server = getServer();
  const tx = TransactionBuilder.fromXDR(signedXdr, NETWORK.networkPassphrase);
  const result = await server.submitTransaction(tx as any);
  return {
    hash: result.hash,
    ledger: result.ledger,
    successful: result.successful,
  };
}

/**
 * Generate a new Stellar keypair (for account creation)
 */
export function generateKeypair(): { publicKey: string; secretKey: string } {
  const kp = Keypair.random();
  return { publicKey: kp.publicKey(), secretKey: kp.secret() };
}

/**
 * Fund a testnet account via Friendbot
 */
export async function fundTestnetAccount(publicKey: string): Promise<boolean> {
  if (STELLAR_NETWORK !== 'TESTNET') throw new Error('Friendbot only works on testnet');
  const res = await fetch(`https://friendbot.stellar.org?addr=${publicKey}`);
  return res.ok;
}

/**
 * Get recent transactions for an account
 */
export async function getAccountTransactions(
  publicKey: string,
  limit = 20
): Promise<Horizon.HorizonApi.TransactionRecord[]> {
  const server = getServer();
  const txs = await server
    .transactions()
    .forAccount(publicKey)
    .limit(limit)
    .order('desc')
    .call();
  return txs.records;
}

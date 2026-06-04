/**
 * AnchorOS — Shared TypeScript Types
 */

// ── Corridors & FX ───────────────────────────────────────────────────────────

export interface Corridor {
  id: string;
  sendCurrency: string;
  sendCountry: string;
  sendCountryFlag: string;
  receiveCurrency: string;
  receiveCountry: string;
  receiveCountryFlag: string;
  feePercent: number;
  estimatedMinutes: number;
  deliveryMethod: 'mobile_money' | 'bank_transfer' | 'cash_pickup';
  anchorName: string;
  isActive: boolean;
}

export interface FxQuote {
  corridorId: string;
  sendAmount: number;
  sendCurrency: string;
  receiveAmount: number;
  receiveCurrency: string;
  exchangeRate: number;
  feeAmount: number;
  feePercent: number;
  totalDebit: number;
  estimatedMinutes: number;
  expiresAt: number;
  quoteId: string;
}

export interface Recipient {
  id: string;
  name: string;
  country: string;
  currency: string;
  deliveryMethod: 'mobile_money' | 'bank_transfer';
  accountNumber: string;
  phone?: string;
  bankName?: string;
  stellarPublicKey?: string;
  avatarSeed: string;
  lastSentAt?: number;
}

// ── Savings ──────────────────────────────────────────────────────────────────

export interface SavingsVault {
  id: string;
  name: string;
  type: 'individual' | 'group';
  currency: string;
  balance: number;
  targetAmount?: number;
  yieldApy: number;
  accruedYield: number;
  members?: VaultMember[];
  contributionAmount?: number;
  contributionCycle?: 'weekly' | 'biweekly' | 'monthly';
  nextContributionAt?: number;
  nextPayoutRecipient?: string;
  lockPeriodDays: number;
  unlocksAt?: number;
  contractId?: string;
  createdAt: number;
  status: 'active' | 'locked' | 'completed';
}

export interface VaultMember {
  publicKey: string;
  displayName: string;
  avatarSeed: string;
  totalContributed: number;
  missedPayments: number;
  payoutPosition: number;
  hasReceivedPayout: boolean;
}

// ── Identity & KYC ───────────────────────────────────────────────────────────

export type KycLevel = 0 | 1 | 2 | 3;

export interface KycDocument {
  type: 'national_id' | 'passport' | 'drivers_license' | 'utility_bill';
  status: 'pending' | 'verified' | 'rejected';
  uploadedAt: number;
  verifiedAt?: number;
}

export interface VerifiableCredential {
  id: string;
  type: string;
  issuer: string;
  issuanceDate: string;
  expirationDate?: string;
  credentialSubject: Record<string, unknown>;
  proof?: Record<string, unknown>;
}

export interface IdentityProfile {
  did: string;
  publicKey: string;
  kycLevel: KycLevel;
  documents: KycDocument[];
  credentials: VerifiableCredential[];
  biometricHash?: string;
  alternativeKycMethods: ('phone' | 'biometric' | 'social_vouching')[];
  createdAt: number;
  updatedAt: number;
}

// ── Aid Distribution ──────────────────────────────────────────────────────────

export interface AidProgram {
  id: string;
  name: string;
  organizationName: string;
  organizationLogo?: string;
  description: string;
  totalBudget: number;
  disbursedAmount: number;
  beneficiaryCount: number;
  currency: string;
  conditions: AidCondition[];
  status: 'active' | 'paused' | 'completed';
  contractId: string;
  createdAt: number;
  endsAt?: number;
}

export interface AidCondition {
  id: string;
  description: string;
  type: 'health_visit' | 'school_attendance' | 'training_completion' | 'milestone';
  verificationMethod: 'oracle' | 'manual' | 'biometric';
  trancheAmount: number;
  fulfilled: boolean;
  fulfilledAt?: number;
}

export interface AidBeneficiary {
  did: string;
  displayName: string;
  programId: string;
  totalEntitlement: number;
  totalReceived: number;
  pendingAmount: number;
  conditionsFulfilled: number;
  conditionsTotal: number;
  nextPayment?: number;
  status: 'enrolled' | 'suspended' | 'graduated';
}

// ── Trade Finance ─────────────────────────────────────────────────────────────

export type TradeStatus = 'draft' | 'funded' | 'active' | 'completed' | 'disputed' | 'refunded';

export interface TradeContract {
  id: string;
  title: string;
  buyerPublicKey: string;
  buyerName: string;
  sellerPublicKey: string;
  sellerName: string;
  amount: number;
  currency: string;
  description: string;
  milestones: TradeMilestone[];
  status: TradeStatus;
  contractId: string;
  createdAt: number;
  expiresAt: number;
  completedAt?: number;
  shippingCarrier?: string;
  trackingNumber?: string;
}

export interface TradeMilestone {
  id: string;
  description: string;
  percent: number;
  amount: number;
  status: 'pending' | 'in_progress' | 'delivered' | 'confirmed' | 'released';
  dueDate?: number;
  confirmedAt?: number;
  proofOfDelivery?: string;
}

// ── API Responses ─────────────────────────────────────────────────────────────

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  code?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

// ── Anchor SEP Protocol ───────────────────────────────────────────────────────

export interface Sep10AuthToken {
  token: string;
  expiresAt: number;
  anchor: string;
}

export interface Sep24DepositResponse {
  type: 'interactive_customer_info_needed';
  url: string;
  id: string;
}

export interface Sep31TransferRequest {
  amount: string;
  asset_code: string;
  asset_issuer: string;
  sender_id: string;
  receiver_id: string;
  fields: {
    transaction: Record<string, string>;
  };
}

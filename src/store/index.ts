/**
 * AnchorOS — Global State Store (Zustand)
 */

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { CreditScore } from '@/lib/soroban/contracts';

export type AppView = 'dashboard' | 'send' | 'savings' | 'identity' | 'trade' | 'aid' | 'history';

export interface UserProfile {
  publicKey: string;
  displayName: string;
  phone?: string;
  country: string;
  kycLevel: 0 | 1 | 2 | 3;   // 0=none, 1=phone, 2=id, 3=full
  did?: string;                // W3C DID
  avatarSeed: string;
}

export interface WalletBalance {
  asset: string;
  code: string;
  amount: number;
  usdValue: number;
}

export interface Transaction {
  id: string;
  type: 'send' | 'receive' | 'savings' | 'loan' | 'trade';
  amount: number;
  asset: string;
  counterparty: string;
  status: 'pending' | 'completed' | 'failed';
  timestamp: number;
  fee: number;
  hash?: string;
  memo?: string;
  corridor?: string;
}

export interface Notification {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  message: string;
  timestamp: number;
  read: boolean;
}

interface AnchorOSState {
  // Navigation
  activeView: AppView;
  setActiveView: (view: AppView) => void;

  // Wallet
  isConnected: boolean;
  walletType: 'freighter' | 'manual' | null;
  publicKey: string | null;
  balances: WalletBalance[];
  totalUsdBalance: number;

  // User
  profile: UserProfile | null;
  creditScore: CreditScore | null;

  // Transactions
  transactions: Transaction[];

  // Notifications
  notifications: Notification[];
  unreadCount: number;

  // UI state
  isSendModalOpen: boolean;
  isLoading: boolean;
  loadingMessage: string;

  // Actions
  connectWallet: (publicKey: string, type: 'freighter' | 'manual') => void;
  disconnectWallet: () => void;
  setProfile: (profile: UserProfile) => void;
  setCreditScore: (score: CreditScore) => void;
  setBalances: (balances: WalletBalance[]) => void;
  addTransaction: (tx: Transaction) => void;
  addNotification: (n: Omit<Notification, 'id' | 'timestamp' | 'read'>) => void;
  markNotificationsRead: () => void;
  setLoading: (loading: boolean, message?: string) => void;
  setSendModalOpen: (open: boolean) => void;
}

export const useStore = create<AnchorOSState>()(
  persist(
    (set, get) => ({
      activeView: 'dashboard',
      setActiveView: (view) => set({ activeView: view }),

      isConnected: false,
      walletType: null,
      publicKey: null,
      balances: [],
      totalUsdBalance: 0,

      profile: null,
      creditScore: null,
      transactions: [],
      notifications: [],
      unreadCount: 0,

      isSendModalOpen: false,
      isLoading: false,
      loadingMessage: '',

      connectWallet: (publicKey, type) =>
        set({ isConnected: true, publicKey, walletType: type }),

      disconnectWallet: () =>
        set({
          isConnected: false,
          publicKey: null,
          walletType: null,
          profile: null,
          balances: [],
          creditScore: null,
        }),

      setProfile: (profile) => set({ profile }),
      setCreditScore: (creditScore) => set({ creditScore }),

      setBalances: (balances) => {
        const totalUsdBalance = balances.reduce((sum, b) => sum + b.usdValue, 0);
        set({ balances, totalUsdBalance });
      },

      addTransaction: (tx) =>
        set((s) => ({ transactions: [tx, ...s.transactions].slice(0, 100) })),

      addNotification: (n) => {
        const notification: Notification = {
          ...n,
          id: `notif-${Date.now()}-${Math.random().toString(36).slice(2)}`,
          timestamp: Date.now(),
          read: false,
        };
        set((s) => ({
          notifications: [notification, ...s.notifications].slice(0, 50),
          unreadCount: s.unreadCount + 1,
        }));
      },

      markNotificationsRead: () =>
        set((s) => ({
          notifications: s.notifications.map((n) => ({ ...n, read: true })),
          unreadCount: 0,
        })),

      setLoading: (isLoading, loadingMessage = '') =>
        set({ isLoading, loadingMessage }),

      setSendModalOpen: (isSendModalOpen) => set({ isSendModalOpen }),
    }),
    {
      name: 'anchoros-store',
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({
        profile: s.profile,
        transactions: s.transactions,
        notifications: s.notifications,
        publicKey: s.publicKey,
        walletType: s.walletType,
      }),
    }
  )
);

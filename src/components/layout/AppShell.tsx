'use client';

import { useStore, type AppView } from '@/store';
import {
  LayoutDashboard, Send, PiggyBank, ShieldCheck,
  Handshake, HeartHandshake, History, Bell,
  LogOut, ChevronDown, Zap,
} from 'lucide-react';
import { Dashboard } from '@/components/pages/Dashboard';
import { SendMoney } from '@/components/pages/SendMoney';
import { Savings } from '@/components/pages/Savings';
import { Identity } from '@/components/pages/Identity';
import { Trade } from '@/components/pages/Trade';
import { AidDistribution } from '@/components/pages/AidDistribution';
import { TransactionHistory } from '@/components/pages/TransactionHistory';

interface NavItem {
  id: AppView;
  label: string;
  icon: React.FC<{ size?: number; className?: string }>;
  badge?: number;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard',  label: 'Dashboard',  icon: LayoutDashboard },
  { id: 'send',       label: 'Send Money', icon: Send },
  { id: 'savings',    label: 'Savings',    icon: PiggyBank },
  { id: 'identity',   label: 'Identity',   icon: ShieldCheck },
  { id: 'trade',      label: 'Trade',      icon: Handshake },
  { id: 'aid',        label: 'Aid',        icon: HeartHandshake },
  { id: 'history',    label: 'History',    icon: History },
];

function truncateKey(key: string) {
  return `${key.slice(0, 4)}…${key.slice(-4)}`;
}

export function AppShell() {
  const { activeView, setActiveView, profile, publicKey, unreadCount, disconnectWallet } = useStore();

  const initials = profile?.displayName
    ? profile.displayName.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()
    : publicKey?.slice(0, 2).toUpperCase() ?? 'AN';

  const viewMap: Record<AppView, React.ReactNode> = {
    dashboard: <Dashboard />,
    send:      <SendMoney />,
    savings:   <Savings />,
    identity:  <Identity />,
    trade:     <Trade />,
    aid:       <AidDistribution />,
    history:   <TransactionHistory />,
  };

  return (
    <div className="app-layout">
      {/* ── Sidebar ───────────────────────────────────────────────────── */}
      <aside
        style={{
          background: 'var(--bg-surface)',
          borderRight: '1px solid var(--border-subtle)',
          display: 'flex',
          flexDirection: 'column',
          padding: '1.5rem 1rem',
          gap: '0.25rem',
          position: 'sticky',
          top: 0,
          height: '100dvh',
          overflowY: 'auto',
        }}
      >
        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '0 0.5rem 1.5rem' }}>
          <div
            style={{
              width: 32, height: 32,
              background: 'linear-gradient(135deg, var(--green-600), var(--green-400))',
              borderRadius: 8,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}
          >
            <Zap size={16} color="var(--bg-base)" strokeWidth={2.5} />
          </div>
          <div>
            <div style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>
              AnchorOS
            </div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', letterSpacing: '0.04em' }}>
              STELLAR TESTNET
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                className={`nav-item ${isActive ? 'active' : ''}`}
                onClick={() => setActiveView(item.id)}
                style={{ width: '100%', textAlign: 'left' }}
              >
                <Icon size={17} className={isActive ? '' : ''} />
                <span>{item.label}</span>
                {item.id === 'history' && unreadCount > 0 && (
                  <span
                    style={{
                      marginLeft: 'auto',
                      background: 'var(--green-500)',
                      color: 'var(--bg-base)',
                      borderRadius: '100px',
                      fontSize: '0.65rem',
                      fontWeight: 700,
                      padding: '1px 6px',
                      minWidth: 18,
                      textAlign: 'center',
                    }}
                  >
                    {unreadCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom: profile */}
        <div
          style={{
            borderTop: '1px solid var(--border-subtle)',
            paddingTop: '1rem',
            marginTop: '0.5rem',
          }}
        >
          <div
            style={{
              display: 'flex', alignItems: 'center', gap: 10,
              padding: '0.5rem 0.5rem',
              borderRadius: 'var(--radius-md)',
              cursor: 'pointer',
            }}
          >
            <div
              className="avatar"
              style={{
                width: 34, height: 34, fontSize: '0.8rem',
                background: 'linear-gradient(135deg, var(--green-800), var(--green-600))',
                color: 'var(--green-200)',
              }}
            >
              {initials}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-primary)', truncate: true }}>
                {profile?.displayName ?? 'My Wallet'}
              </div>
              <div className="address">{publicKey ? truncateKey(publicKey) : '—'}</div>
            </div>
            <ChevronDown size={14} color="var(--text-muted)" />
          </div>

          <button
            className="nav-item"
            style={{ width: '100%', marginTop: 4 }}
            onClick={disconnectWallet}
          >
            <LogOut size={16} />
            <span>Disconnect</span>
          </button>
        </div>
      </aside>

      {/* ── Main content ──────────────────────────────────────────────── */}
      <main
        style={{
          overflow: 'auto',
          minHeight: '100dvh',
          background: 'var(--bg-base)',
        }}
      >
        {viewMap[activeView]}
      </main>
    </div>
  );
}

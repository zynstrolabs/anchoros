'use client';

import { useEffect, useState } from 'react';
import { useStore } from '@/store';
import { loadAccount } from '@/lib/stellar/client';
import { getCreditScore } from '@/lib/soroban/contracts';
import {
  Send, PiggyBank, TrendingUp, ArrowDownLeft, ArrowUpRight,
  Zap, BarChart2, Globe, ChevronRight,
} from 'lucide-react';

const MOCK_TXS = [
  { id: '1', type: 'send' as const,    amount: 400,  asset: 'GBP', to: 'Amara T.',   corridor: 'GBP → NGN', ago: '2h ago',  status: 'completed' as const },
  { id: '2', type: 'receive' as const, amount: 85,   asset: 'USDC', to: 'Savings',   corridor: 'Savings',   ago: '1d ago',  status: 'completed' as const },
  { id: '3', type: 'send' as const,    amount: 200,  asset: 'USD', to: 'Kwame A.',   corridor: 'USD → GHS', ago: '3d ago',  status: 'completed' as const },
  { id: '4', type: 'receive' as const, amount: 1500, asset: 'USDC', to: 'Payroll',   corridor: 'Trade',     ago: '5d ago',  status: 'completed' as const },
  { id: '5', type: 'send' as const,    amount: 300,  asset: 'GBP', to: 'Family',     corridor: 'GBP → KES', ago: '1w ago',  status: 'completed' as const },
];

const QUICK_ACTIONS = [
  { label: 'Send money',  icon: Send,       view: 'send'     as const, color: 'var(--green-500)' },
  { label: 'Save',        icon: PiggyBank,  view: 'savings'  as const, color: 'var(--blue-400)'  },
  { label: 'Trade',       icon: Globe,      view: 'trade'    as const, color: 'var(--amber-400)' },
  { label: 'Analytics',  icon: BarChart2,  view: 'history'  as const, color: 'var(--text-secondary)' },
];

function CreditScoreRing({ score }: { score: number }) {
  const pct = score / 850;
  const r = 36;
  const circ = 2 * Math.PI * r;
  const dash = circ * pct;
  const tier = score < 300 ? 'Starter' : score < 550 ? 'Standard' : score < 720 ? 'Prime' : 'Elite';
  const tierColor = score < 300 ? 'var(--text-muted)' : score < 550 ? 'var(--amber-400)' : score < 720 ? 'var(--blue-400)' : 'var(--green-400)';

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
      <svg width="88" height="88" viewBox="0 0 88 88">
        <circle cx="44" cy="44" r={r} fill="none" stroke="var(--bg-elevated)" strokeWidth="6" />
        <circle
          cx="44" cy="44" r={r}
          fill="none"
          stroke={tierColor}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circ}`}
          transform="rotate(-90 44 44)"
          style={{ transition: 'stroke-dasharray 1s cubic-bezier(0.4,0,0.2,1)' }}
        />
        <text x="44" y="44" textAnchor="middle" dominantBaseline="central" fill="var(--text-primary)" fontSize="18" fontWeight="600" fontFamily="var(--font-mono)">
          {score}
        </text>
      </svg>
      <div>
        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: 2 }}>Credit score</div>
        <div style={{ fontWeight: 600, color: tierColor }}>{tier}</div>
        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Max loan: ${score < 300 ? 50 : score < 550 ? 200 : score < 720 ? 1000 : 5000}</div>
      </div>
    </div>
  );
}

export function Dashboard() {
  const { publicKey, setBalances, setCreditScore, creditScore, setActiveView, addNotification } = useStore();
  const [balances, setLocalBalances] = useState<{ asset: string; amount: string }[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [totalUsd, setTotalUsd] = useState(0);

  useEffect(() => {
    if (!publicKey) return;
    (async () => {
      try {
        const [acct, score] = await Promise.all([
          loadAccount(publicKey),
          getCreditScore(publicKey),
        ]);
        setLocalBalances(acct.balance);
        setCreditScore(score);

        const mockBals = [
          { asset: 'USDC', code: 'USDC', amount: 1284.50, usdValue: 1284.50 },
          { asset: 'XLM',  code: 'XLM',  amount: 924.72, usdValue: 97.80  },
        ];
        setBalances(mockBals);
        setTotalUsd(1382.30);
      } catch {
        // Use mock data if testnet unavailable
        setTotalUsd(1382.30);
      } finally {
        setIsLoading(false);
      }
    })();
  }, [publicKey]);

  const mockScore = creditScore ?? { score: 420, tier: 'standard', maxLoanUsdc: 200, events: 7, lastUpdated: 0 };

  return (
    <div style={{ padding: '2rem', maxWidth: 960, margin: '0 auto' }}>

      {/* Header */}
      <div className="animate-fade-up" style={{ marginBottom: '2rem' }}>
        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 4 }}>
          Portfolio balance
        </div>
        <div className="amount-hero">
          {isLoading ? <span className="skeleton" style={{ width: 200, height: 56, display: 'block' }} /> : `$${totalUsd.toLocaleString('en-US', { minimumFractionDigits: 2 })}`}
        </div>
        <div style={{ color: 'var(--green-400)', fontSize: '0.875rem', marginTop: 6, display: 'flex', alignItems: 'center', gap: 4 }}>
          <TrendingUp size={14} />
          +2.4% this week
        </div>
      </div>

      {/* Quick actions */}
      <div
        className="animate-fade-up stagger-1"
        style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.75rem', marginBottom: '2rem' }}
      >
        {QUICK_ACTIONS.map((a) => {
          const Icon = a.icon;
          return (
            <button
              key={a.label}
              className="stat-card"
              style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, cursor: 'pointer', border: 'none', textAlign: 'center' }}
              onClick={() => setActiveView(a.view)}
            >
              <div
                style={{
                  width: 44, height: 44,
                  background: `${a.color}18`,
                  border: `1px solid ${a.color}30`,
                  borderRadius: 12,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}
              >
                <Icon size={20} color={a.color} />
              </div>
              <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', fontWeight: 500 }}>{a.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '1.5rem' }}>

        {/* Left column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

          {/* Asset balances */}
          <div className="card animate-fade-up stagger-2">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ fontSize: '0.95rem', fontWeight: 500 }}>Assets</h3>
              <button className="btn btn-ghost btn-sm" style={{ fontSize: '0.78rem', color: 'var(--green-400)' }}>
                Manage
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {[
                { name: 'USD Coin', code: 'USDC', amount: '1,284.50', usd: '$1,284.50', icon: '💵', change: '+0.00%' },
                { name: 'Stellar Lumens', code: 'XLM', amount: '924.72', usd: '$97.80', icon: '⭐', change: '-1.2%' },
              ].map((asset) => (
                <div
                  key={asset.code}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 12,
                    padding: '0.75rem',
                    background: 'var(--bg-elevated)',
                    borderRadius: 'var(--radius-md)',
                  }}
                >
                  <div
                    style={{
                      width: 40, height: 40, borderRadius: 20,
                      background: 'var(--bg-overlay)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: '1.2rem',
                    }}
                  >
                    {asset.icon}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 500, fontSize: '0.9rem' }}>{asset.name}</div>
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>{asset.code}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.9rem', fontWeight: 500 }}>{asset.amount}</div>
                    <div style={{ fontSize: '0.78rem', color: asset.change.startsWith('-') ? 'var(--red-400)' : 'var(--green-400)' }}>{asset.usd} {asset.change}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recent transactions */}
          <div className="card animate-fade-up stagger-3">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ fontSize: '0.95rem', fontWeight: 500 }}>Recent transactions</h3>
              <button
                className="btn btn-ghost btn-sm"
                style={{ fontSize: '0.78rem', color: 'var(--green-400)' }}
                onClick={() => setActiveView('history')}
              >
                View all
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {MOCK_TXS.slice(0, 4).map((tx) => (
                <div key={tx.id} className="tx-row">
                  <div
                    style={{
                      width: 36, height: 36, borderRadius: 18,
                      background: tx.type === 'receive' ? 'rgba(15,184,106,0.1)' : 'rgba(248,113,113,0.1)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}
                  >
                    {tx.type === 'receive'
                      ? <ArrowDownLeft size={16} color="var(--green-400)" />
                      : <ArrowUpRight size={16} color="var(--red-400)" />}
                  </div>
                  <div>
                    <div style={{ fontWeight: 500, fontSize: '0.88rem' }}>{tx.to}</div>
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>{tx.corridor} · {tx.ago}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.88rem',
                        fontWeight: 600,
                        color: tx.type === 'receive' ? 'var(--green-400)' : 'var(--text-primary)',
                      }}
                    >
                      {tx.type === 'receive' ? '+' : '-'}{tx.amount} {tx.asset}
                    </div>
                    <span className="badge badge-success" style={{ fontSize: '0.65rem' }}>✓ {tx.status}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

          {/* Credit score */}
          <div className="card animate-fade-up stagger-2">
            <h3 style={{ fontSize: '0.95rem', fontWeight: 500, marginBottom: '1rem' }}>ClearPass Score</h3>
            <CreditScoreRing score={mockScore.score} />
            <div className="divider" />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem' }}>
              <span style={{ color: 'var(--text-muted)' }}>Events recorded</span>
              <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)' }}>{mockScore.events}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginTop: 8 }}>
              <span style={{ color: 'var(--text-muted)' }}>Max micro-loan</span>
              <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--green-400)' }}>${mockScore.maxLoanUsdc} USDC</span>
            </div>
          </div>

          {/* Network status */}
          <div className="card animate-fade-up stagger-3">
            <h3 style={{ fontSize: '0.95rem', fontWeight: 500, marginBottom: '1rem' }}>Network</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[
                { label: 'Stellar network', status: 'Operational', color: 'var(--green-400)' },
                { label: 'Soroban RPC', status: 'Operational', color: 'var(--green-400)' },
                { label: 'Flutterwave anchor', status: 'Operational', color: 'var(--green-400)' },
                { label: 'MTN MoMo anchor', status: 'Degraded', color: 'var(--amber-400)' },
              ].map((s) => (
                <div key={s.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>{s.label}</span>
                  <span style={{ color: s.color, fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <span style={{ width: 6, height: 6, borderRadius: 3, background: s.color, display: 'inline-block' }} />
                    {s.status}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* CTA */}
          <button
            className="btn btn-primary btn-lg"
            style={{ width: '100%', justifyContent: 'center' }}
            onClick={() => setActiveView('send')}
          >
            <Send size={18} />
            Send money now
          </button>
        </div>
      </div>
    </div>
  );
}

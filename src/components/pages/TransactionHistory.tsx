'use client';

import { useState } from 'react';
import { useStore } from '@/store';
import { ArrowDownLeft, ArrowUpRight, Search, Filter, Download, ExternalLink } from 'lucide-react';

const MOCK_ALL_TXS = [
  { id: 't1', type: 'send',    amount: 400,  asset: 'GBP',  to: 'Amara T.',    corridor: 'GBP → NGN',   time: '2h ago',  fee: 4.80,  hash: 'abc123', status: 'completed' },
  { id: 't2', type: 'receive', amount: 85,   asset: 'USDC', to: 'Savings',     corridor: 'Vault',       time: '1d ago',  fee: 0.00,  hash: 'def456', status: 'completed' },
  { id: 't3', type: 'send',    amount: 200,  asset: 'USD',  to: 'Kwame A.',    corridor: 'USD → GHS',   time: '3d ago',  fee: 2.60,  hash: 'ghi789', status: 'completed' },
  { id: 't4', type: 'receive', amount: 1500, asset: 'USDC', to: 'Trade payout',corridor: 'Trade',       time: '5d ago',  fee: 0.00,  hash: 'jkl012', status: 'completed' },
  { id: 't5', type: 'send',    amount: 300,  asset: 'GBP',  to: 'Family',      corridor: 'GBP → KES',   time: '7d ago',  fee: 4.20,  hash: 'mno345', status: 'completed' },
  { id: 't6', type: 'send',    amount: 50,   asset: 'USDC', to: 'ROSCA vault', corridor: 'Savings',     time: '9d ago',  fee: 0.00,  hash: 'pqr678', status: 'completed' },
  { id: 't7', type: 'receive', amount: 25,   asset: 'USDC', to: 'Yield',       corridor: 'Yield',       time: '12d ago', fee: 0.00,  hash: 'stu901', status: 'completed' },
  { id: 't8', type: 'send',    amount: 120,  asset: 'USD',  to: 'Ama S.',      corridor: 'USD → PHP',   time: '14d ago', fee: 1.40,  hash: 'vwx234', status: 'completed' },
];

type FilterType = 'all' | 'send' | 'receive';

export function TransactionHistory() {
  const [filter, setFilter] = useState<FilterType>('all');
  const [search, setSearch] = useState('');

  const filtered = MOCK_ALL_TXS.filter((tx) => {
    if (filter !== 'all' && tx.type !== filter) return false;
    if (search && !tx.to.toLowerCase().includes(search.toLowerCase()) && !tx.corridor.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const totalSent = MOCK_ALL_TXS.filter((t) => t.type === 'send').reduce((s, t) => s + t.amount, 0);
  const totalReceived = MOCK_ALL_TXS.filter((t) => t.type === 'receive').reduce((s, t) => s + t.amount, 0);
  const totalFees = MOCK_ALL_TXS.reduce((s, t) => s + t.fee, 0);

  return (
    <div style={{ padding: '2rem', maxWidth: 820, margin: '0 auto' }}>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 500, marginBottom: 4 }}>Transaction history</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>All on-chain activity from your Stellar account</p>
        </div>
        <button className="btn btn-secondary btn-sm">
          <Download size={14} />
          Export CSV
        </button>
      </div>

      {/* Summary */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', marginBottom: '2rem' }}>
        {[
          { label: 'Total sent',     value: `$${totalSent.toLocaleString()}`, color: 'var(--red-400)'   },
          { label: 'Total received', value: `$${totalReceived.toLocaleString()}`, color: 'var(--green-400)' },
          { label: 'Fees paid',      value: `$${totalFees.toFixed(2)}`,       color: 'var(--text-secondary)' },
        ].map((s) => (
          <div key={s.label} className="stat-card">
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.2rem', fontWeight: 600, color: s.color }}>{s.value}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
          <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input
            className="input"
            placeholder="Search by name or corridor…"
            style={{ paddingLeft: 32 }}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="tab-bar" style={{ flexShrink: 0 }}>
          {(['all', 'send', 'receive'] as FilterType[]).map((f) => (
            <button key={f} className={`tab ${filter === f ? 'active' : ''}`} onClick={() => setFilter(f)}>
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Transaction list */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {filtered.length === 0 ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            No transactions found
          </div>
        ) : (
          filtered.map((tx, i) => (
            <div
              key={tx.id}
              style={{
                display: 'grid',
                gridTemplateColumns: '40px 1fr auto',
                gap: 12,
                alignItems: 'center',
                padding: '0.875rem 1.25rem',
                borderBottom: i < filtered.length - 1 ? '1px solid var(--border-subtle)' : 'none',
                cursor: 'pointer',
                transition: 'background var(--transition-fast)',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--bg-elevated)')}
              onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
            >
              {/* Icon */}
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

              {/* Details */}
              <div>
                <div style={{ fontWeight: 500, fontSize: '0.875rem' }}>{tx.to}</div>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span>{tx.corridor}</span>
                  <span>·</span>
                  <span>{tx.time}</span>
                  {tx.fee > 0 && (
                    <>
                      <span>·</span>
                      <span style={{ color: 'var(--text-muted)' }}>Fee ${tx.fee.toFixed(2)}</span>
                    </>
                  )}
                </div>
              </div>

              {/* Amount + hash */}
              <div style={{ textAlign: 'right' }}>
                <div
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.9rem',
                    fontWeight: 600,
                    color: tx.type === 'receive' ? 'var(--green-400)' : 'var(--text-primary)',
                    marginBottom: 2,
                  }}
                >
                  {tx.type === 'receive' ? '+' : '−'}{tx.amount} {tx.asset}
                </div>
                <button
                  className="btn btn-ghost"
                  style={{ padding: '2px 4px', fontSize: '0.65rem', color: 'var(--text-muted)' }}
                  onClick={(e) => { e.stopPropagation(); window.open(`https://stellar.expert/explorer/testnet/tx/${tx.hash}`, '_blank'); }}
                >
                  <ExternalLink size={10} />
                  {tx.hash.slice(0, 8)}
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

'use client';

import { useState } from 'react';
import { Handshake, Plus, Package, CheckCircle2, Clock, AlertTriangle, ExternalLink, ChevronRight } from 'lucide-react';
import toast from 'react-hot-toast';

const MOCK_TRADES = [
  {
    id: 'trade-001',
    title: 'Textile shipment — Lagos to Guangzhou',
    buyerName: 'Adunola Textiles Ltd',
    sellerName: 'Guangzhou Fabric Co.',
    amount: 12500,
    currency: 'USDC',
    status: 'active' as const,
    milestones: [
      { id: 'm1', description: 'Order confirmed & payment locked',    percent: 100, status: 'confirmed' as const },
      { id: 'm2', description: 'Goods shipped (Bill of Lading)',      percent: 50,  status: 'delivered' as const },
      { id: 'm3', description: 'Customs clearance at destination',    percent: 30,  status: 'pending' as const },
      { id: 'm4', description: 'Final delivery confirmed by buyer',   percent: 20,  status: 'pending' as const },
    ],
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 14,
    expiresAt: Date.now() + 1000 * 60 * 60 * 24 * 20,
    trackingNumber: 'COSCO-MAL-2024-8819',
  },
  {
    id: 'trade-002',
    title: 'Electronics components — Manila to Nairobi',
    buyerName: 'Nairobi Tech Supplies',
    sellerName: 'Manila Components Inc.',
    amount: 4800,
    currency: 'USDC',
    status: 'funded' as const,
    milestones: [
      { id: 'm1', description: 'Payment escrowed on Stellar',         percent: 100, status: 'confirmed' as const },
      { id: 'm2', description: 'Shipping initiated',                  percent: 50,  status: 'pending' as const },
      { id: 'm3', description: 'Delivery confirmation',               percent: 50,  status: 'pending' as const },
    ],
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 3,
    expiresAt: Date.now() + 1000 * 60 * 60 * 24 * 42,
  },
];

function statusColor(status: string) {
  if (status === 'active' || status === 'confirmed' || status === 'delivered') return 'var(--green-400)';
  if (status === 'funded') return 'var(--blue-400)';
  if (status === 'disputed') return 'var(--red-400)';
  return 'var(--text-muted)';
}

function statusBadge(status: string) {
  if (status === 'funded')    return 'badge-info';
  if (status === 'active')    return 'badge-success';
  if (status === 'completed') return 'badge-success';
  if (status === 'disputed')  return 'badge-danger';
  return 'badge-muted';
}

function MilestoneRow({ m }: { m: typeof MOCK_TRADES[0]['milestones'][0] }) {
  return (
    <div
      style={{
        display: 'flex', gap: 12, alignItems: 'flex-start',
        padding: '0.625rem 0',
        borderBottom: '1px solid var(--border-subtle)',
      }}
    >
      <div
        style={{
          width: 24, height: 24, borderRadius: 12, flexShrink: 0, marginTop: 1,
          background: m.status === 'confirmed' || m.status === 'delivered'
            ? 'rgba(15,184,106,0.12)' : 'var(--bg-elevated)',
          border: `1px solid ${m.status === 'confirmed' || m.status === 'delivered' ? 'var(--green-600)' : 'var(--border-subtle)'}`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}
      >
        {(m.status === 'confirmed' || m.status === 'delivered')
          ? <CheckCircle2 size={13} color="var(--green-400)" />
          : <Clock size={13} color="var(--text-muted)" />}
      </div>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: '0.85rem', fontWeight: 400, color: m.status === 'pending' ? 'var(--text-secondary)' : 'var(--text-primary)' }}>
          {m.description}
        </div>
      </div>
      <div style={{ fontSize: '0.75rem', fontFamily: 'var(--font-mono)', color: statusColor(m.status), flexShrink: 0 }}>
        {m.percent}%
      </div>
    </div>
  );
}

function CreateEscrowModal({ onClose }: { onClose: () => void }) {
  const [form, setForm] = useState({ title: '', seller: '', amount: '', currency: 'USDC', description: '' });
  const [step, setStep] = useState<'form' | 'done'>('form');

  function handleCreate() {
    if (!form.title || !form.seller || !form.amount) { toast.error('Fill all required fields'); return; }
    setStep('done');
    toast.success('Trade escrow deployed on Soroban!');
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 500 }}>New trade escrow</h3>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>✕</button>
        </div>
        {step === 'form' ? (
          <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <label className="input-label">Trade title</label>
              <input className="input" placeholder="e.g. Textile shipment Lagos–Guangzhou" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div>
              <label className="input-label">Seller Stellar address or name</label>
              <input className="input" placeholder="G… or @supplier" value={form.seller} onChange={(e) => setForm({ ...form, seller: e.target.value })} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '0.5rem' }}>
              <div>
                <label className="input-label">Amount</label>
                <input className="input" type="number" placeholder="10000" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
              </div>
              <div>
                <label className="input-label">Currency</label>
                <select className="select" value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })}>
                  <option>USDC</option>
                  <option>XLM</option>
                </select>
              </div>
            </div>
            <div>
              <label className="input-label">Description</label>
              <input className="input" placeholder="Goods description, terms…" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div
              style={{
                background: 'rgba(15,184,106,0.05)',
                border: '1px solid rgba(15,184,106,0.12)',
                borderRadius: 8,
                padding: '0.75rem',
                fontSize: '0.78rem',
                color: 'var(--text-secondary)',
                lineHeight: 1.6,
              }}
            >
              Funds are locked in a Soroban escrow contract. Released to the seller only when you confirm each delivery milestone. Dispute resolution via on-chain arbitration.
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button className="btn btn-secondary" style={{ flex: 1 }} onClick={onClose}>Cancel</button>
              <button className="btn btn-primary" style={{ flex: 2 }} onClick={handleCreate}>
                Lock funds in escrow
              </button>
            </div>
          </div>
        ) : (
          <div style={{ padding: '2rem', textAlign: 'center' }}>
            <CheckCircle2 size={40} color="var(--green-400)" style={{ margin: '0 auto 1rem' }} />
            <h3 style={{ marginBottom: 8 }}>Escrow deployed!</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '1.5rem' }}>
              ${form.amount} {form.currency} locked in your Soroban trade contract. Share the escrow ID with your supplier.
            </p>
            <button className="btn btn-primary" onClick={onClose}>Done</button>
          </div>
        )}
      </div>
    </div>
  );
}

export function Trade() {
  const [showCreate, setShowCreate] = useState(false);
  const [expanded, setExpanded] = useState<string | null>('trade-001');

  const totalLocked = MOCK_TRADES.reduce((s, t) => s + t.amount, 0);

  return (
    <div style={{ padding: '2rem', maxWidth: 820, margin: '0 auto' }}>

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 500, marginBottom: 4 }}>Trade Finance</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
            Programmable B2B escrow on Soroban — no letters of credit needed
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
          <Plus size={16} />
          New escrow
        </button>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', marginBottom: '2rem' }}>
        {[
          { label: 'Total locked',    value: `$${totalLocked.toLocaleString()} USDC`, color: 'var(--green-400)' },
          { label: 'Active escrows',  value: String(MOCK_TRADES.length),              color: 'var(--blue-400)'  },
          { label: 'Avg settlement',  value: '< 10 sec',                              color: 'var(--amber-400)' },
        ].map((s) => (
          <div key={s.label} className="stat-card">
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.2rem', fontWeight: 600, color: s.color }}>{s.value}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 2 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* How it works */}
      <div
        style={{
          background: 'rgba(96,165,250,0.04)',
          border: '1px solid rgba(96,165,250,0.12)',
          borderRadius: 'var(--radius-md)',
          padding: '1rem 1.25rem',
          marginBottom: '2rem',
          fontSize: '0.82rem',
          color: 'var(--text-secondary)',
          lineHeight: 1.6,
        }}
      >
        <strong style={{ color: 'var(--blue-400)' }}>How TradeVault works:</strong> Buyer locks USDC in a Soroban contract → Seller ships goods → Milestones confirmed on-chain (shipping API, buyer sign-off) → Funds auto-released per milestone. No bank, no letter of credit, no 7-day SWIFT wait. Settlement: Stellar (~5s).
      </div>

      {/* Trade cards */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {MOCK_TRADES.map((trade) => {
          const isExpanded = expanded === trade.id;
          const completedMilestones = trade.milestones.filter((m) => m.status !== 'pending').length;
          const progressPct = (completedMilestones / trade.milestones.length) * 100;

          return (
            <div key={trade.id} className="card-elevated" style={{ overflow: 'hidden' }}>
              {/* Card header */}
              <div
                style={{ padding: '1.25rem 1.5rem', cursor: 'pointer' }}
                onClick={() => setExpanded(isExpanded ? null : trade.id)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                  <div>
                    <div style={{ fontWeight: 500, marginBottom: 4 }}>{trade.title}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      {trade.buyerName} → {trade.sellerName}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, fontSize: '1.1rem' }}>
                      ${trade.amount.toLocaleString()}
                    </div>
                    <span className={`badge ${statusBadge(trade.status)}`} style={{ fontSize: '0.65rem' }}>
                      {trade.status}
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ flex: 1, marginRight: 16 }}>
                    <div className="progress">
                      <div className="progress-fill" style={{ width: `${progressPct}%` }} />
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 4 }}>
                      {completedMilestones}/{trade.milestones.length} milestones complete
                    </div>
                  </div>
                  <ChevronRight
                    size={16}
                    color="var(--text-muted)"
                    style={{ transform: isExpanded ? 'rotate(90deg)' : 'none', transition: 'transform var(--transition-fast)', flexShrink: 0 }}
                  />
                </div>
              </div>

              {/* Expanded milestones */}
              {isExpanded && (
                <div style={{ padding: '0 1.5rem 1.5rem', borderTop: '1px solid var(--border-subtle)' }}>
                  <div style={{ paddingTop: '1rem', marginBottom: '1rem' }}>
                    {trade.milestones.map((m) => (
                      <MilestoneRow key={m.id} m={m} />
                    ))}
                  </div>

                  {trade.trackingNumber && (
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Package size={13} />
                      Tracking: <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)' }}>{trade.trackingNumber}</span>
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => { toast.success('Milestone confirmed on Soroban!'); }}
                    >
                      Confirm delivery
                    </button>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => window.open(`https://stellar.expert/explorer/testnet`, '_blank')}
                    >
                      <ExternalLink size={13} />
                      View contract
                    </button>
                    <button className="btn btn-danger btn-sm">
                      <AlertTriangle size={13} />
                      Dispute
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {showCreate && <CreateEscrowModal onClose={() => setShowCreate(false)} />}
    </div>
  );
}

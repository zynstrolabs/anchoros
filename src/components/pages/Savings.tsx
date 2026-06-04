'use client';

import { useState } from 'react';
import { useStore } from '@/store';
import { PiggyBank, Plus, Users, Lock, TrendingUp, ChevronRight, Calendar, Zap, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';

const MOCK_VAULTS = [
  {
    id: 'vault-001',
    name: 'Family emergency fund',
    type: 'individual' as const,
    balance: 284.50,
    target: 500,
    currency: 'USDC',
    yieldApy: 4.8,
    accruedYield: 3.12,
    lockPeriodDays: 90,
    unlocksAt: Date.now() + 1000 * 60 * 60 * 24 * 67,
    status: 'active' as const,
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 23,
  },
  {
    id: 'vault-002',
    name: 'Sisters ROSCA — Lagos',
    type: 'group' as const,
    balance: 1200,
    currency: 'USDC',
    yieldApy: 4.8,
    accruedYield: 8.40,
    lockPeriodDays: 30,
    contributionAmount: 50,
    contributionCycle: 'monthly' as const,
    nextPayoutRecipient: 'Amara T.',
    nextContributionAt: Date.now() + 1000 * 60 * 60 * 24 * 12,
    members: [
      { name: 'You',      position: 1, contributed: 150, received: false, avatar: '🇬🇧' },
      { name: 'Amara T.', position: 2, contributed: 150, received: false, avatar: '🇳🇬' },
      { name: 'Chioma O.',position: 3, contributed: 150, received: false, avatar: '🇳🇬' },
      { name: 'Fatima B.', position: 4, contributed: 150, received: false, avatar: '🇳🇬' },
      { name: 'Grace E.', position: 5, contributed: 150, received: false, avatar: '🇳🇬' },
      { name: 'Ngozi A.', position: 6, contributed: 150, received: false, avatar: '🇳🇬' },
    ],
    status: 'active' as const,
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 62,
  },
];

function daysUntil(ts: number) {
  return Math.max(0, Math.round((ts - Date.now()) / 86400000));
}

function formatApy(apy: number) {
  return `${apy.toFixed(1)}% APY`;
}

function VaultCard({ vault, onDeposit }: { vault: typeof MOCK_VAULTS[0]; onDeposit: (id: string) => void }) {
  const isGroup = vault.type === 'group';
  const progress = vault.target ? (vault.balance / vault.target) * 100 : null;
  const groupVault = vault as typeof MOCK_VAULTS[1];

  return (
    <div className="card-elevated" style={{ padding: '1.5rem' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div
            style={{
              width: 40, height: 40, borderRadius: 10,
              background: isGroup ? 'rgba(96,165,250,0.1)' : 'rgba(15,184,106,0.1)',
              border: `1px solid ${isGroup ? 'rgba(96,165,250,0.2)' : 'rgba(15,184,106,0.2)'}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}
          >
            {isGroup ? <Users size={18} color="var(--blue-400)" /> : <PiggyBank size={18} color="var(--green-400)" />}
          </div>
          <div>
            <div style={{ fontWeight: 500 }}>{vault.name}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              {isGroup ? `${groupVault.members?.length} members · ROSCA` : 'Individual vault'}
            </div>
          </div>
        </div>
        <span className="badge badge-success">{formatApy(vault.yieldApy)}</span>
      </div>

      {/* Balance */}
      <div style={{ marginBottom: '1rem' }}>
        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: 2 }}>Balance</div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.6rem', fontWeight: 600 }}>
          ${vault.balance.toLocaleString('en-US', { minimumFractionDigits: 2 })}
          <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)', fontWeight: 400 }}> {vault.currency}</span>
        </div>
        {vault.accruedYield > 0 && (
          <div style={{ fontSize: '0.78rem', color: 'var(--green-400)', marginTop: 2, display: 'flex', alignItems: 'center', gap: 4 }}>
            <TrendingUp size={12} />
            +${vault.accruedYield.toFixed(2)} accrued yield
          </div>
        )}
      </div>

      {/* Progress bar (individual) */}
      {progress !== null && (
        <div style={{ marginBottom: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: 6 }}>
            <span>Progress to target</span>
            <span>${vault.target} goal</span>
          </div>
          <div className="progress">
            <div className="progress-fill" style={{ width: `${Math.min(progress, 100)}%` }} />
          </div>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 4 }}>
            {progress.toFixed(0)}% complete
          </div>
        </div>
      )}

      {/* Group ROSCA schedule */}
      {isGroup && groupVault.members && (
        <div style={{ marginBottom: '1rem' }}>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: 8 }}>Payout rotation</div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {groupVault.members.map((m, i) => (
              <div
                key={m.name}
                title={`${m.name} — position ${m.position}`}
                style={{
                  width: 32, height: 32,
                  borderRadius: 16,
                  background: m.name === 'You' ? 'rgba(15,184,106,0.15)' : 'var(--bg-overlay)',
                  border: m.name === 'You' ? '1px solid var(--green-600)' : '1px solid var(--border-subtle)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '0.85rem',
                  cursor: 'default',
                }}
              >
                {m.avatar}
              </div>
            ))}
          </div>
          {groupVault.nextPayoutRecipient && (
            <div style={{ marginTop: 8, fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
              Next payout: <strong style={{ color: 'var(--green-400)' }}>{groupVault.nextPayoutRecipient}</strong>
              {' '}· in {daysUntil(groupVault.nextContributionAt!)} days
            </div>
          )}
        </div>
      )}

      {/* Lock status */}
      {vault.unlocksAt && (
        <div
          style={{
            display: 'flex', alignItems: 'center', gap: 6,
            background: 'var(--bg-overlay)',
            borderRadius: 6,
            padding: '0.5rem 0.75rem',
            marginBottom: '1rem',
            fontSize: '0.78rem',
            color: 'var(--text-muted)',
          }}
        >
          <Lock size={12} color="var(--amber-400)" />
          Locked · unlocks in {daysUntil(vault.unlocksAt)} days
        </div>
      )}

      {/* Actions */}
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <button
          className="btn btn-primary"
          style={{ flex: 1 }}
          onClick={() => onDeposit(vault.id)}
        >
          Deposit
        </button>
        <button className="btn btn-secondary btn-icon">
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}

function CreateVaultModal({ onClose }: { onClose: () => void }) {
  const [vaultType, setVaultType] = useState<'individual' | 'group'>('individual');
  const [name, setName] = useState('');
  const [target, setTarget] = useState('');
  const [contribution, setContribution] = useState('');
  const [cycle, setCycle] = useState('monthly');
  const [step, setStep] = useState<'config' | 'done'>('config');

  function handleCreate() {
    if (!name) { toast.error('Enter a vault name'); return; }
    // In production: call buildCreateVaultXdr → sign → submit
    setStep('done');
    toast.success('Vault created on Soroban!');
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 440 }}>
        <div style={{ padding: '1.5rem', borderBottom: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 500 }}>Create savings vault</h3>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>✕</button>
        </div>

        {step === 'config' ? (
          <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {/* Type selector */}
            <div className="tab-bar">
              <button className={`tab ${vaultType === 'individual' ? 'active' : ''}`} onClick={() => setVaultType('individual')}>
                Individual
              </button>
              <button className={`tab ${vaultType === 'group' ? 'active' : ''}`} onClick={() => setVaultType('group')}>
                Group (ROSCA)
              </button>
            </div>

            <div>
              <label className="input-label">Vault name</label>
              <input className="input" placeholder="e.g. Emergency fund" value={name} onChange={(e) => setName(e.target.value)} />
            </div>

            {vaultType === 'individual' && (
              <div>
                <label className="input-label">Savings target (USDC, optional)</label>
                <input className="input" type="number" placeholder="500" value={target} onChange={(e) => setTarget(e.target.value)} />
              </div>
            )}

            {vaultType === 'group' && (
              <>
                <div>
                  <label className="input-label">Monthly contribution (USDC)</label>
                  <input className="input" type="number" placeholder="50" value={contribution} onChange={(e) => setContribution(e.target.value)} />
                </div>
                <div>
                  <label className="input-label">Contribution cycle</label>
                  <select className="select" value={cycle} onChange={(e) => setCycle(e.target.value)}>
                    <option value="weekly">Weekly</option>
                    <option value="biweekly">Biweekly</option>
                    <option value="monthly">Monthly</option>
                  </select>
                </div>
                <div
                  style={{
                    background: 'rgba(96,165,250,0.06)',
                    border: '1px solid rgba(96,165,250,0.15)',
                    borderRadius: 8,
                    padding: '0.75rem',
                    fontSize: '0.78rem',
                    color: 'var(--text-secondary)',
                    lineHeight: 1.6,
                  }}
                >
                  <strong style={{ color: 'var(--blue-400)' }}>How ROSCA works:</strong> Members contribute each cycle. Funds rotate to one member per cycle in a fixed order. All rules are enforced by a Soroban smart contract — no trust required.
                </div>
              </>
            )}

            <div
              style={{
                background: 'rgba(15,184,106,0.06)',
                border: '1px solid rgba(15,184,106,0.12)',
                borderRadius: 8,
                padding: '0.75rem',
                fontSize: '0.78rem',
                color: 'var(--green-400)',
                display: 'flex', alignItems: 'center', gap: 6,
              }}
            >
              <Zap size={13} />
              Earns 4.8% APY via USDC yield routing on Stellar DEX
            </div>

            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button className="btn btn-secondary" style={{ flex: 1 }} onClick={onClose}>Cancel</button>
              <button className="btn btn-primary" style={{ flex: 2 }} onClick={handleCreate}>
                Deploy vault on Soroban
              </button>
            </div>
          </div>
        ) : (
          <div style={{ padding: '2rem', textAlign: 'center' }}>
            <CheckCircle2 size={40} color="var(--green-400)" style={{ margin: '0 auto 1rem' }} />
            <h3 style={{ marginBottom: 8 }}>Vault created!</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '1.5rem' }}>
              Your Soroban contract is deployed and earning yield.
            </p>
            <button className="btn btn-primary" onClick={onClose}>Done</button>
          </div>
        )}
      </div>
    </div>
  );
}

function DepositModal({ vaultId, onClose }: { vaultId: string; onClose: () => void }) {
  const [amount, setAmount] = useState('');
  const [done, setDone] = useState(false);

  function handleDeposit() {
    if (!amount || parseFloat(amount) <= 0) { toast.error('Enter an amount'); return; }
    // In production: call buildVaultDepositXdr → sign → submit
    setDone(true);
    toast.success(`$${amount} USDC deposited!`);
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 380 }}>
        <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 500 }}>Deposit to vault</h3>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>✕</button>
        </div>
        {!done ? (
          <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <label className="input-label">Amount (USDC)</label>
              <input
                className="input"
                type="number"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                style={{ fontSize: '1.5rem', fontFamily: 'var(--font-mono)' }}
                autoFocus
              />
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              {[10, 25, 50, 100].map((a) => (
                <button key={a} className="btn btn-secondary btn-sm" onClick={() => setAmount(String(a))}>
                  ${a}
                </button>
              ))}
            </div>
            <button className="btn btn-primary btn-lg" onClick={handleDeposit} disabled={!amount}>
              Deposit ${amount || '0'} USDC
            </button>
          </div>
        ) : (
          <div style={{ padding: '2rem', textAlign: 'center' }}>
            <CheckCircle2 size={36} color="var(--green-400)" style={{ margin: '0 auto 1rem' }} />
            <p style={{ color: 'var(--text-secondary)', marginBottom: '1rem' }}>Deposit confirmed on Stellar</p>
            <button className="btn btn-primary" onClick={onClose}>Done</button>
          </div>
        )}
      </div>
    </div>
  );
}

export function Savings() {
  const [showCreate, setShowCreate] = useState(false);
  const [depositVaultId, setDepositVaultId] = useState<string | null>(null);

  const totalBalance = MOCK_VAULTS.reduce((s, v) => s + v.balance, 0);
  const totalYield = MOCK_VAULTS.reduce((s, v) => s + v.accruedYield, 0);

  return (
    <div style={{ padding: '2rem', maxWidth: 900, margin: '0 auto' }}>

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 500, marginBottom: 4 }}>Savings</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
            Individual vaults & group ROSCA contracts — powered by Soroban
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
          <Plus size={16} />
          New vault
        </button>
      </div>

      {/* Summary stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', marginBottom: '2rem' }}>
        {[
          { label: 'Total saved', value: `$${totalBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })} USDC`, icon: PiggyBank, color: 'var(--green-400)' },
          { label: 'Yield earned', value: `+$${totalYield.toFixed(2)} USDC`, icon: TrendingUp, color: 'var(--blue-400)' },
          { label: 'Active vaults', value: String(MOCK_VAULTS.length), icon: Lock, color: 'var(--amber-400)' },
        ].map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="stat-card" style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <div
                style={{
                  width: 40, height: 40, borderRadius: 10, flexShrink: 0,
                  background: `${s.color}18`,
                  border: `1px solid ${s.color}30`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}
              >
                <Icon size={18} color={s.color} />
              </div>
              <div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.1rem', fontWeight: 600 }}>{s.value}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{s.label}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Yield info banner */}
      <div
        style={{
          background: 'rgba(15,184,106,0.05)',
          border: '1px solid rgba(15,184,106,0.15)',
          borderRadius: 'var(--radius-md)',
          padding: '0.875rem 1.25rem',
          marginBottom: '2rem',
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          fontSize: '0.83rem',
          color: 'var(--text-secondary)',
        }}
      >
        <Zap size={15} color="var(--green-400)" />
        <span>
          Idle USDC earns <strong style={{ color: 'var(--green-400)' }}>4.8% APY</strong> via Stellar DEX liquidity provision and Circle USDC yield program.
          Rates update daily.
        </span>
      </div>

      {/* Vault cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(380px, 1fr))', gap: '1.5rem' }}>
        {MOCK_VAULTS.map((vault) => (
          <VaultCard
            key={vault.id}
            vault={vault as any}
            onDeposit={(id) => setDepositVaultId(id)}
          />
        ))}

        {/* Create new card */}
        <button
          onClick={() => setShowCreate(true)}
          style={{
            background: 'transparent',
            border: '1px dashed var(--border-soft)',
            borderRadius: 'var(--radius-lg)',
            padding: '2rem',
            cursor: 'pointer',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 12,
            color: 'var(--text-muted)',
            transition: 'all var(--transition-base)',
            minHeight: 200,
          }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--green-600)';
            (e.currentTarget as HTMLButtonElement).style.color = 'var(--green-400)';
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--border-soft)';
            (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-muted)';
          }}
        >
          <Plus size={28} />
          <div style={{ fontSize: '0.875rem', fontWeight: 500 }}>Create new vault</div>
          <div style={{ fontSize: '0.75rem', textAlign: 'center', lineHeight: 1.5 }}>
            Individual savings or<br />group ROSCA on Soroban
          </div>
        </button>
      </div>

      {showCreate && <CreateVaultModal onClose={() => setShowCreate(false)} />}
      {depositVaultId && <DepositModal vaultId={depositVaultId} onClose={() => setDepositVaultId(null)} />}
    </div>
  );
}

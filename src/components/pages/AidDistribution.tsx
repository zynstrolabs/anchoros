'use client';

import { useState } from 'react';
import { HeartHandshake, CheckCircle2, Clock, Users, BarChart2, ExternalLink } from 'lucide-react';

const MOCK_PROGRAMS = [
  {
    id: 'aid-001',
    name: 'NE Nigeria Flood Relief',
    org: 'UNHCR',
    orgLogo: '🇺🇳',
    description: 'Emergency cash transfers to flood-displaced families in Borno and Adamawa states.',
    totalBudget: 480000,
    disbursedAmount: 312000,
    beneficiaryCount: 1560,
    currency: 'USDC',
    conditions: [
      { desc: 'Biometric check-in at distribution point', done: true },
      { desc: 'School attendance for children (3 of 4 weeks)', done: true },
      { desc: 'Health screening completed', done: false },
    ],
    status: 'active' as const,
  },
  {
    id: 'aid-002',
    name: 'Kenya Drought Response',
    org: 'World Food Programme',
    orgLogo: '🌍',
    description: 'Monthly food vouchers for drought-affected households in Turkana county.',
    totalBudget: 220000,
    disbursedAmount: 88000,
    beneficiaryCount: 440,
    currency: 'USDC',
    conditions: [
      { desc: 'Household registration verified', done: true },
      { desc: 'Nutrition intake log submitted', done: false },
    ],
    status: 'active' as const,
  },
];

function ProgramCard({ program }: { program: typeof MOCK_PROGRAMS[0] }) {
  const pct = (program.disbursedAmount / program.totalBudget) * 100;
  return (
    <div className="card-elevated" style={{ padding: '1.5rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <span style={{ fontSize: '1.5rem' }}>{program.orgLogo}</span>
          <div>
            <div style={{ fontWeight: 500 }}>{program.name}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{program.org}</div>
          </div>
        </div>
        <span className="badge badge-success">● Active</span>
      </div>

      <p style={{ color: 'var(--text-secondary)', fontSize: '0.82rem', marginBottom: '1rem', lineHeight: 1.6 }}>
        {program.description}
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem', marginBottom: '1rem' }}>
        {[
          { label: 'Total budget', value: `$${(program.totalBudget / 1000).toFixed(0)}K` },
          { label: 'Disbursed', value: `$${(program.disbursedAmount / 1000).toFixed(0)}K` },
          { label: 'Beneficiaries', value: program.beneficiaryCount.toLocaleString() },
        ].map((s) => (
          <div key={s.label} style={{ background: 'var(--bg-overlay)', borderRadius: 6, padding: '0.5rem 0.75rem' }}>
            <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>{s.label}</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, fontSize: '0.95rem' }}>{s.value}</div>
          </div>
        ))}
      </div>

      <div style={{ marginBottom: '1rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: 4 }}>
          <span>Disbursement progress</span>
          <span>{pct.toFixed(0)}%</span>
        </div>
        <div className="progress">
          <div className="progress-fill" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div style={{ marginBottom: '1rem' }}>
        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: 6 }}>Conditions (Soroban-enforced)</div>
        {program.conditions.map((c, i) => (
          <div
            key={i}
            style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.8rem', marginBottom: 4 }}
          >
            {c.done
              ? <CheckCircle2 size={13} color="var(--green-400)" />
              : <Clock size={13} color="var(--text-muted)" />}
            <span style={{ color: c.done ? 'var(--text-primary)' : 'var(--text-muted)' }}>{c.desc}</span>
          </div>
        ))}
      </div>

      <button
        className="btn btn-secondary btn-sm"
        onClick={() => window.open('https://stellar.expert/explorer/testnet', '_blank')}
      >
        <ExternalLink size={13} />
        View Soroban contract
      </button>
    </div>
  );
}

export function AidDistribution() {
  return (
    <div style={{ padding: '2rem', maxWidth: 860, margin: '0 auto' }}>
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 500, marginBottom: 4 }}>Aid Distribution</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
          Conditional cash transfer programs — zero leakage, full audit trail via Soroban
        </p>
      </div>

      <div
        style={{
          background: 'rgba(96,165,250,0.04)',
          border: '1px solid rgba(96,165,250,0.12)',
          borderRadius: 'var(--radius-md)',
          padding: '1rem 1.25rem',
          marginBottom: '2rem',
          fontSize: '0.82rem',
          color: 'var(--text-secondary)',
          display: 'flex', gap: 10, alignItems: 'flex-start',
        }}
      >
        <HeartHandshake size={16} color="var(--blue-400)" style={{ flexShrink: 0, marginTop: 1 }} />
        <span>
          Every cent flows from donor wallet → Soroban escrow → verified beneficiary, on-chain. Conditions verified by oracles or biometric check-in. <strong style={{ color: 'var(--blue-400)' }}>30% leakage eliminated.</strong> Full audit report available to any donor at any time.
        </span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', marginBottom: '2rem' }}>
        {[
          { label: 'Total disbursed', value: '$400K USDC', icon: '💸' },
          { label: 'Beneficiaries',   value: '2,000',      icon: '👥' },
          { label: 'Leakage rate',    value: '< 0.1%',     icon: '🔒' },
        ].map((s) => (
          <div key={s.label} className="stat-card">
            <div style={{ fontSize: '1.5rem', marginBottom: 4 }}>{s.icon}</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, fontSize: '1.1rem' }}>{s.value}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{s.label}</div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(380px, 1fr))', gap: '1.5rem' }}>
        {MOCK_PROGRAMS.map((p) => <ProgramCard key={p.id} program={p} />)}
      </div>
    </div>
  );
}

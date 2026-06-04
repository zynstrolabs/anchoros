'use client';

import { useState } from 'react';
import { useStore } from '@/store';
import {
  ShieldCheck, Shield, ShieldAlert, Upload, Fingerprint,
  CheckCircle2, Clock, XCircle, Copy, ExternalLink, Zap, Users
} from 'lucide-react';
import toast from 'react-hot-toast';

const KYC_LEVELS = [
  {
    level: 0,
    name: 'Unverified',
    icon: ShieldAlert,
    color: 'var(--text-muted)',
    bg: 'var(--bg-elevated)',
    limits: 'No transactions',
    description: 'No identity verification yet.',
  },
  {
    level: 1,
    name: 'Phone verified',
    icon: Shield,
    color: 'var(--amber-400)',
    bg: 'rgba(246,166,37,0.08)',
    limits: '$200 / day',
    description: 'Phone number verified via OTP.',
  },
  {
    level: 2,
    name: 'ID verified',
    icon: ShieldCheck,
    color: 'var(--blue-400)',
    bg: 'rgba(96,165,250,0.08)',
    limits: '$2,000 / day',
    description: 'Government ID or biometric verified.',
  },
  {
    level: 3,
    name: 'Full KYC',
    icon: ShieldCheck,
    color: 'var(--green-400)',
    bg: 'rgba(15,184,106,0.08)',
    limits: '$10,000 / day',
    description: 'Full identity + proof of address verified.',
  },
];

const MOCK_CREDENTIALS = [
  {
    id: 'vc-001',
    type: 'PhoneVerification',
    issuer: 'AnchorOS',
    issuedAt: Date.now() - 1000 * 60 * 60 * 24 * 23,
    status: 'verified' as const,
    label: 'Phone number',
    value: '+234 800 *** ****',
  },
  {
    id: 'vc-002',
    type: 'KYCLevel2',
    issuer: 'Smile Identity',
    issuedAt: Date.now() - 1000 * 60 * 60 * 24 * 10,
    status: 'pending' as const,
    label: 'National ID',
    value: 'Under review',
  },
  {
    id: 'vc-003',
    type: 'CreditScore',
    issuer: 'AnchorOS CreditLedger',
    issuedAt: Date.now() - 1000 * 60 * 60 * 24 * 5,
    status: 'verified' as const,
    label: 'Credit score',
    value: '420 / Standard',
  },
];

const ALT_KYC_METHODS = [
  {
    id: 'biometric',
    icon: Fingerprint,
    title: 'Biometric verification',
    desc: 'Face scan + liveness check. No ID document needed.',
    badge: 'Recommended',
    badgeColor: 'var(--green-400)',
  },
  {
    id: 'social',
    icon: Users,
    title: 'Social vouching',
    desc: '3 existing verified AnchorOS users vouch for your identity.',
    badge: 'Community',
    badgeColor: 'var(--blue-400)',
  },
  {
    id: 'document',
    icon: Upload,
    title: 'Document upload',
    desc: 'Upload national ID, passport, or driver\'s license.',
    badge: 'Standard',
    badgeColor: 'var(--text-muted)',
  },
];

function StatusIcon({ status }: { status: 'verified' | 'pending' | 'rejected' }) {
  if (status === 'verified') return <CheckCircle2 size={14} color="var(--green-400)" />;
  if (status === 'pending')  return <Clock size={14} color="var(--amber-400)" />;
  return <XCircle size={14} color="var(--red-400)" />;
}

function statusLabel(status: string) {
  if (status === 'verified') return 'Verified';
  if (status === 'pending')  return 'Pending';
  return 'Rejected';
}

function statusBadgeClass(status: string) {
  if (status === 'verified') return 'badge-success';
  if (status === 'pending')  return 'badge-warning';
  return 'badge-danger';
}

function timeAgo(ts: number) {
  const diff = Date.now() - ts;
  const days = Math.floor(diff / 86400000);
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  return `${days}d ago`;
}

export function Identity() {
  const { profile, publicKey } = useStore();
  const currentKycLevel = profile?.kycLevel ?? 1;
  const [activeTab, setActiveTab] = useState<'overview' | 'credentials' | 'kyc'>('overview');
  const [selectedMethod, setSelectedMethod] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);

  const did = publicKey
    ? `did:stellar:${publicKey}`
    : 'did:stellar:GXXXXXXXX…';

  async function handleVerify(methodId: string) {
    setVerifying(true);
    setSelectedMethod(methodId);
    await new Promise((r) => setTimeout(r, 2000));
    setVerifying(false);
    toast.success('Verification submitted! Results in 1–2 minutes.');
  }

  return (
    <div style={{ padding: '2rem', maxWidth: 820, margin: '0 auto' }}>

      {/* Header */}
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 500, marginBottom: 4 }}>Digital Identity</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
          Self-sovereign identity powered by W3C DID anchored to Stellar
        </p>
      </div>

      {/* DID card */}
      <div
        className="card-elevated"
        style={{
          padding: '1.5rem',
          marginBottom: '1.5rem',
          background: 'linear-gradient(135deg, var(--bg-elevated), var(--bg-overlay))',
          border: '1px solid var(--border-soft)',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* decorative circle */}
        <div
          style={{
            position: 'absolute', right: -40, top: -40,
            width: 180, height: 180, borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(15,184,106,0.08) 0%, transparent 70%)',
            pointerEvents: 'none',
          }}
        />

        <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
          <div
            style={{
              width: 56, height: 56, borderRadius: 28, flexShrink: 0,
              background: 'linear-gradient(135deg, var(--green-800), var(--green-600))',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '1.4rem',
            }}
          >
            {profile?.displayName?.charAt(0) ?? '?'}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 500, fontSize: '1rem', marginBottom: 4 }}>
              {profile?.displayName ?? 'My Identity'}
            </div>
            <div
              className="address"
              style={{ fontSize: '0.72rem', marginBottom: 8, wordBreak: 'break-all', color: 'var(--text-muted)' }}
              onClick={() => { navigator.clipboard.writeText(did); toast.success('DID copied!'); }}
              title="Click to copy"
            >
              {did}
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <span className={`badge ${statusBadgeClass('verified')}`}>
                <StatusIcon status="verified" />
                KYC Level {currentKycLevel}
              </span>
              <span className="badge badge-info">W3C DID v1.0</span>
              <span className="badge badge-muted">Self-sovereign</span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 4 }}>
            <button
              className="btn btn-ghost btn-icon"
              onClick={() => { navigator.clipboard.writeText(did); toast.success('Copied!'); }}
              title="Copy DID"
            >
              <Copy size={14} />
            </button>
            <button
              className="btn btn-ghost btn-icon"
              onClick={() => window.open(`https://stellar.expert/explorer/testnet/account/${publicKey}`, '_blank')}
              title="View on Stellar Explorer"
            >
              <ExternalLink size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* KYC level ladder */}
      <div style={{ marginBottom: '1.5rem' }}>
        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: '0.75rem' }}>
          Verification level
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.5rem' }}>
          {KYC_LEVELS.map((lvl) => {
            const Icon = lvl.icon;
            const isActive = lvl.level === currentKycLevel;
            const isDone = lvl.level < currentKycLevel;
            return (
              <div
                key={lvl.level}
                style={{
                  padding: '0.875rem',
                  borderRadius: 'var(--radius-md)',
                  background: isActive ? lvl.bg : isDone ? 'rgba(15,184,106,0.04)' : 'var(--bg-elevated)',
                  border: `1px solid ${isActive ? lvl.color + '40' : isDone ? 'rgba(15,184,106,0.15)' : 'var(--border-subtle)'}`,
                  opacity: lvl.level > currentKycLevel + 1 ? 0.5 : 1,
                }}
              >
                <Icon size={18} color={isDone ? 'var(--green-400)' : isActive ? lvl.color : 'var(--text-muted)'} style={{ marginBottom: 6 }} />
                <div style={{ fontSize: '0.78rem', fontWeight: 500, color: isActive ? lvl.color : isDone ? 'var(--green-400)' : 'var(--text-muted)', marginBottom: 2 }}>
                  {lvl.name}
                </div>
                <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>{lvl.limits}</div>
                {isDone && (
                  <div style={{ fontSize: '0.65rem', color: 'var(--green-400)', marginTop: 4, display: 'flex', alignItems: 'center', gap: 2 }}>
                    <CheckCircle2 size={10} /> Complete
                  </div>
                )}
                {isActive && (
                  <div style={{ fontSize: '0.65rem', color: lvl.color, marginTop: 4 }}>● Current</div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Tabs */}
      <div className="tab-bar" style={{ marginBottom: '1.5rem' }}>
        {(['overview', 'credentials', 'kyc'] as const).map((t) => (
          <button
            key={t}
            className={`tab ${activeTab === t ? 'active' : ''}`}
            onClick={() => setActiveTab(t)}
          >
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {/* ── Overview tab ── */}
      {activeTab === 'overview' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          {[
            { label: 'DID method', value: 'did:stellar' },
            { label: 'Network', value: 'Stellar Testnet' },
            { label: 'Created', value: '23 days ago' },
            { label: 'Credentials', value: `${MOCK_CREDENTIALS.filter(c => c.status === 'verified').length} verified` },
            { label: 'Daily limit', value: currentKycLevel === 1 ? '$200' : currentKycLevel === 2 ? '$2,000' : '$10,000' },
            { label: 'Credit score', value: '420 — Standard' },
          ].map((row) => (
            <div
              key={row.label}
              style={{
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-md)',
                padding: '1rem',
              }}
            >
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', letterSpacing: '0.04em', textTransform: 'uppercase', marginBottom: 4 }}>{row.label}</div>
              <div style={{ fontWeight: 500, fontSize: '0.9rem' }}>{row.value}</div>
            </div>
          ))}
        </div>
      )}

      {/* ── Credentials tab ── */}
      {activeTab === 'credentials' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {MOCK_CREDENTIALS.map((cred) => (
            <div
              key={cred.id}
              className="card"
              style={{ display: 'flex', alignItems: 'center', gap: 16 }}
            >
              <div
                style={{
                  width: 40, height: 40, borderRadius: 20, flexShrink: 0,
                  background: cred.status === 'verified' ? 'rgba(15,184,106,0.1)' : 'rgba(246,166,37,0.1)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}
              >
                <StatusIcon status={cred.status} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 500, fontSize: '0.9rem' }}>{cred.label}</div>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.77rem' }}>
                  Issued by {cred.issuer} · {timeAgo(cred.issuedAt)}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '0.85rem', fontFamily: 'var(--font-mono)', marginBottom: 4 }}>{cred.value}</div>
                <span className={`badge ${statusBadgeClass(cred.status)}`} style={{ fontSize: '0.65rem' }}>
                  {statusLabel(cred.status)}
                </span>
              </div>
            </div>
          ))}

          <div
            style={{
              padding: '1rem',
              background: 'rgba(15,184,106,0.04)',
              border: '1px dashed rgba(15,184,106,0.2)',
              borderRadius: 'var(--radius-md)',
              fontSize: '0.8rem',
              color: 'var(--text-muted)',
              display: 'flex', alignItems: 'center', gap: 8,
            }}
          >
            <Zap size={14} color="var(--green-400)" />
            Credentials are stored off-chain (IPFS) with their hash anchored to your Stellar account. You own them.
          </div>
        </div>
      )}

      {/* ── KYC upgrade tab ── */}
      {activeTab === 'kyc' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
            No government ID? No problem. AnchorOS supports alternative identity verification designed for the unbanked.
          </p>
          {ALT_KYC_METHODS.map((method) => {
            const Icon = method.icon;
            const isSelected = selectedMethod === method.id;
            return (
              <div
                key={method.id}
                className="card"
                style={{
                  display: 'flex', alignItems: 'center', gap: 16,
                  border: isSelected ? '1px solid var(--green-600)' : '1px solid var(--border-subtle)',
                  cursor: 'pointer',
                }}
                onClick={() => setSelectedMethod(method.id)}
              >
                <div
                  style={{
                    width: 44, height: 44, borderRadius: 12, flexShrink: 0,
                    background: 'rgba(15,184,106,0.06)',
                    border: '1px solid var(--border-soft)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}
                >
                  <Icon size={20} color="var(--green-400)" />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
                    <span style={{ fontWeight: 500, fontSize: '0.9rem' }}>{method.title}</span>
                    <span style={{ fontSize: '0.65rem', padding: '1px 6px', borderRadius: 4, background: `${method.badgeColor}18`, color: method.badgeColor }}>
                      {method.badge}
                    </span>
                  </div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>{method.desc}</div>
                </div>
                <div
                  style={{
                    width: 20, height: 20, borderRadius: 10,
                    border: `2px solid ${isSelected ? 'var(--green-500)' : 'var(--border-soft)'}`,
                    background: isSelected ? 'var(--green-500)' : 'transparent',
                    flexShrink: 0, transition: 'all var(--transition-fast)',
                  }}
                />
              </div>
            );
          })}

          <button
            className="btn btn-primary btn-lg"
            disabled={!selectedMethod || verifying}
            onClick={() => selectedMethod && handleVerify(selectedMethod)}
          >
            {verifying ? 'Submitting verification…' : 'Start verification →'}
          </button>
        </div>
      )}
    </div>
  );
}

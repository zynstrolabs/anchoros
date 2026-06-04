'use client';

import { useState } from 'react';
import { useStore } from '@/store';
import { generateKeypair, fundTestnetAccount } from '@/lib/stellar/client';
import { Zap, Globe, Shield, TrendingUp, ArrowRight, Wallet, Key } from 'lucide-react';
import toast from 'react-hot-toast';

const DEMO_KEY = 'GDEMOPUBLICKEY00000000000000000000000000000000000000000000000';

const STATS = [
  { value: '$860B', label: 'Annual remittance market' },
  { value: '1.4B', label: 'Adults without banking' },
  { value: '<1%', label: 'AnchorOS transaction fee' },
  { value: '5 sec', label: 'Settlement time' },
];

const FEATURES = [
  {
    icon: Globe,
    title: 'Global payments',
    desc: 'Send money across 40+ corridors in under 5 seconds via Stellar path payments and local anchors.',
  },
  {
    icon: TrendingUp,
    title: 'Smart savings',
    desc: 'Individual and group ROSCA vaults on Soroban. Earn yield on idle USDC balances.',
  },
  {
    icon: Shield,
    title: 'Self-sovereign identity',
    desc: 'W3C DID anchored to your Stellar account. KYC without a government ID.',
  },
];

export function LandingPage() {
  const { connectWallet, setProfile, setLoading } = useStore();
  const [mode, setMode] = useState<'choose' | 'manual'>('choose');
  const [secretKey, setSecretKey] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  async function handleCreateWallet() {
    setIsCreating(true);
    try {
      const { publicKey, secretKey: sk } = generateKeypair();
      const funded = await fundTestnetAccount(publicKey);
      if (!funded) throw new Error('Friendbot failed');
      connectWallet(publicKey, 'manual');
      setProfile({
        publicKey,
        displayName: 'My Wallet',
        country: 'NG',
        kycLevel: 0,
        avatarSeed: publicKey.slice(0, 8),
      });
      toast.success('Testnet wallet created and funded!');
      // In production: show recovery phrase, never log secret key
      console.info('TESTNET ONLY — Secret key:', sk);
    } catch {
      toast.error('Could not create wallet. Try again.');
    } finally {
      setIsCreating(false);
    }
  }

  function handleImportKey() {
    if (!secretKey.startsWith('S') || secretKey.length !== 56) {
      toast.error('Invalid Stellar secret key (starts with S, 56 chars)');
      return;
    }
    try {
      const { Keypair } = require('@stellar/stellar-sdk');
      const kp = Keypair.fromSecret(secretKey);
      connectWallet(kp.publicKey(), 'manual');
      setProfile({
        publicKey: kp.publicKey(),
        displayName: 'Imported Wallet',
        country: 'NG',
        kycLevel: 0,
        avatarSeed: kp.publicKey().slice(0, 8),
      });
      toast.success('Wallet imported!');
    } catch {
      toast.error('Could not import key');
    }
  }

  async function handleFreighter() {
    try {
      const freighter = await import('@stellar/freighter-api');
      const connected = await freighter.isConnected();
      if (!connected) {
        toast.error('Freighter not found. Install the Freighter browser extension.');
        return;
      }
      await freighter.requestAccess();
      const publicKey = await freighter.getPublicKey();
      connectWallet(publicKey, 'freighter');
      setProfile({
        publicKey,
        displayName: 'Freighter Wallet',
        country: 'NG',
        kycLevel: 0,
        avatarSeed: publicKey.slice(0, 8),
      });
      toast.success('Connected via Freighter!');
    } catch {
      toast.error('Freighter connection failed');
    }
  }

  return (
    <div
      style={{
        minHeight: '100dvh',
        background: 'var(--bg-base)',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Top nav */}
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '1.25rem 2rem',
          borderBottom: '1px solid var(--border-subtle)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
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
          <span style={{ fontWeight: 600, fontSize: '1rem', letterSpacing: '-0.01em' }}>AnchorOS</span>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <span className="badge badge-success">Stellar Testnet</span>
          <span className="badge badge-muted">v0.1.0</span>
        </div>
      </header>

      <div
        style={{
          flex: 1,
          display: 'grid',
          gridTemplateColumns: '1fr 420px',
          gap: 0,
          maxWidth: 1200,
          margin: '0 auto',
          padding: '4rem 2rem',
          width: '100%',
          alignItems: 'center',
        }}
      >
        {/* Left — hero */}
        <div style={{ paddingRight: '4rem' }}>
          <div className="badge badge-success" style={{ marginBottom: '1.5rem' }}>
            <span>●</span> Built on Stellar
          </div>

          <h1
            className="font-display animate-fade-up"
            style={{
              fontSize: 'clamp(2.5rem, 5vw, 4rem)',
              fontWeight: 400,
              lineHeight: 1.05,
              letterSpacing: '-0.02em',
              marginBottom: '1.25rem',
            }}
          >
            The financial OS
            <br />
            <span className="text-gradient">for the unbanked</span>
          </h1>

          <p
            className="animate-fade-up stagger-1"
            style={{
              color: 'var(--text-secondary)',
              fontSize: '1.1rem',
              lineHeight: 1.7,
              maxWidth: 480,
              marginBottom: '2.5rem',
            }}
          >
            Send money across borders in 5 seconds for under 1%.
            Build savings. Access credit. Own your financial identity.
            All powered by Soroban smart contracts on Stellar.
          </p>

          {/* Stats */}
          <div
            className="animate-fade-up stagger-2"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, 1fr)',
              gap: '1rem',
              marginBottom: '2.5rem',
            }}
          >
            {STATS.map((s) => (
              <div key={s.label} className="stat-card">
                <div style={{ fontSize: '1.75rem', fontWeight: 600, color: 'var(--green-400)', fontFamily: 'var(--font-mono)', letterSpacing: '-0.02em' }}>
                  {s.value}
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 2 }}>
                  {s.label}
                </div>
              </div>
            ))}
          </div>

          {/* Features */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {FEATURES.map((f, i) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className={`animate-fade-up stagger-${i + 3}`}
                  style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}
                >
                  <div
                    style={{
                      width: 36, height: 36, flexShrink: 0,
                      background: 'rgba(15,184,106,0.08)',
                      border: '1px solid var(--border-soft)',
                      borderRadius: 8,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}
                  >
                    <Icon size={16} color="var(--green-400)" />
                  </div>
                  <div>
                    <div style={{ fontWeight: 500, color: 'var(--text-primary)', fontSize: '0.9rem' }}>{f.title}</div>
                    <div style={{ color: 'var(--text-secondary)', fontSize: '0.83rem', lineHeight: 1.5 }}>{f.desc}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right — connect panel */}
        <div className="card-elevated" style={{ padding: '2rem' }}>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 500, marginBottom: '0.5rem' }}>
            Connect your wallet
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '1.5rem', lineHeight: 1.6 }}>
            AnchorOS is non-custodial. Your keys, your money.
          </p>

          {mode === 'choose' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {/* Freighter */}
              <button
                className="btn btn-secondary btn-lg"
                style={{ justifyContent: 'flex-start', gap: 12 }}
                onClick={handleFreighter}
              >
                <Wallet size={18} />
                <div style={{ textAlign: 'left' }}>
                  <div style={{ fontWeight: 500 }}>Freighter Wallet</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Browser extension recommended</div>
                </div>
                <ArrowRight size={16} style={{ marginLeft: 'auto' }} color="var(--text-muted)" />
              </button>

              {/* Create new */}
              <button
                className="btn btn-primary btn-lg"
                style={{ justifyContent: 'flex-start', gap: 12 }}
                onClick={handleCreateWallet}
                disabled={isCreating}
              >
                <Zap size={18} />
                <div style={{ textAlign: 'left' }}>
                  <div style={{ fontWeight: 500 }}>{isCreating ? 'Creating…' : 'Create new wallet'}</div>
                  <div style={{ fontSize: '0.75rem', opacity: 0.7 }}>Funded via Stellar Friendbot (testnet)</div>
                </div>
              </button>

              {/* Import */}
              <button
                className="btn btn-ghost"
                style={{ fontSize: '0.85rem' }}
                onClick={() => setMode('manual')}
              >
                <Key size={14} />
                Import secret key (testnet only)
              </button>

              <div className="divider" style={{ margin: '0.5rem 0' }} />
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: 'center', lineHeight: 1.6 }}>
                Running on Stellar Testnet. No real funds involved.
                <br />
                <a
                  href="https://stellar.org/learn/stellar-overview"
                  target="_blank"
                  rel="noreferrer"
                  style={{ color: 'var(--green-400)', textDecoration: 'none' }}
                >
                  Learn about Stellar →
                </a>
              </p>
            </div>
          )}

          {mode === 'manual' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <button className="btn btn-ghost btn-sm" onClick={() => setMode('choose')} style={{ alignSelf: 'flex-start' }}>
                ← Back
              </button>
              <div>
                <label className="input-label">Stellar Secret Key</label>
                <input
                  className="input"
                  type="password"
                  placeholder="S…"
                  value={secretKey}
                  onChange={(e) => setSecretKey(e.target.value)}
                  style={{ fontFamily: 'var(--font-mono)', letterSpacing: '0.05em' }}
                />
              </div>
              <button className="btn btn-primary" onClick={handleImportKey} disabled={!secretKey}>
                Import wallet
              </button>
              <p style={{ fontSize: '0.75rem', color: 'var(--red-400)' }}>
                ⚠ Never share your secret key. Testnet only.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

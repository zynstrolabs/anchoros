'use client';

import { useState, useEffect, useCallback } from 'react';
import { useStore } from '@/store';
import { ANCHOR_CORRIDORS, getPathPaymentQuote, ASSETS } from '@/lib/stellar/client';
import { Asset } from '@stellar/stellar-sdk';
import { ArrowRight, Search, Clock, Zap, AlertCircle, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';

const CORRIDORS = [
  { id: 'GBP-NGN', send: '🇬🇧 GBP', receive: '🇳🇬 NGN', name: 'UK → Nigeria',         fee: '1.2%', time: '<1 min',  method: 'M-Pesa / GTBank' },
  { id: 'USD-PHP', send: '🇺🇸 USD', receive: '🇵🇭 PHP', name: 'US → Philippines',      fee: '1.0%', time: '<1 min',  method: 'GCash' },
  { id: 'USD-KES', send: '🇺🇸 USD', receive: '🇰🇪 KES', name: 'US → Kenya',            fee: '1.5%', time: '<2 min',  method: 'M-Pesa' },
  { id: 'EUR-GHS', send: '🇪🇺 EUR', receive: '🇬🇭 GHS', name: 'Europe → Ghana',        fee: '1.3%', time: '<1 min',  method: 'MTN MoMo' },
  { id: 'USD-NGN', send: '🇺🇸 USD', receive: '🇳🇬 NGN', name: 'US → Nigeria',          fee: '1.2%', time: '<1 min',  method: 'Flutterwave' },
  { id: 'GBP-KES', send: '🇬🇧 GBP', receive: '🇰🇪 KES', name: 'UK → Kenya',           fee: '1.4%', time: '<2 min',  method: 'M-Pesa' },
];

const FX_RATES: Record<string, number> = {
  'GBP-NGN': 1842.5,
  'USD-PHP': 57.8,
  'USD-KES': 129.4,
  'EUR-GHS': 16.2,
  'USD-NGN': 1519.3,
  'GBP-KES': 165.8,
};

type Step = 'corridor' | 'amount' | 'recipient' | 'confirm' | 'done';

interface Quote {
  sendAmount: number;
  sendCurrency: string;
  receiveAmount: number;
  receiveCurrency: string;
  feeAmount: number;
  feePercent: number;
  rate: number;
  seconds: number;
}

export function SendMoney() {
  const { publicKey, addTransaction, addNotification } = useStore();

  const [step, setStep] = useState<Step>('corridor');
  const [corridor, setCorridor] = useState<typeof CORRIDORS[0] | null>(null);
  const [sendAmount, setSendAmount] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [recipientAccount, setRecipientAccount] = useState('');
  const [memo, setMemo] = useState('');
  const [quote, setQuote] = useState<Quote | null>(null);
  const [isFetching, setIsFetching] = useState(false);
  const [txHash, setTxHash] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [search, setSearch] = useState('');

  const filteredCorridors = CORRIDORS.filter(
    (c) =>
      !search ||
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.receive.toLowerCase().includes(search.toLowerCase())
  );

  const buildQuote = useCallback(() => {
    if (!corridor || !sendAmount || isNaN(parseFloat(sendAmount))) {
      setQuote(null);
      return;
    }
    const send = parseFloat(sendAmount);
    const feePercent = parseFloat(corridor.fee);
    const feeAmount = send * (feePercent / 100);
    const netSend = send - feeAmount;
    const rate = FX_RATES[corridor.id] ?? 1;
    const receive = netSend * rate;
    setQuote({
      sendAmount: send,
      sendCurrency: corridor.send.split(' ')[1],
      receiveAmount: parseFloat(receive.toFixed(2)),
      receiveCurrency: corridor.receive.split(' ')[1],
      feeAmount: parseFloat(feeAmount.toFixed(4)),
      feePercent,
      rate,
      seconds: 5,
    });
  }, [corridor, sendAmount]);

  useEffect(() => {
    const t = setTimeout(buildQuote, 300);
    return () => clearTimeout(t);
  }, [buildQuote]);

  async function handleSubmit() {
    if (!quote || !corridor) return;
    setIsSubmitting(true);
    try {
      // Simulate transaction (in production: build XDR, sign via Freighter, submit)
      await new Promise((r) => setTimeout(r, 2000));
      const fakeHash = `tx_${Date.now().toString(36).toUpperCase()}`;
      setTxHash(fakeHash);

      addTransaction({
        id: fakeHash,
        type: 'send',
        amount: quote.sendAmount,
        asset: quote.sendCurrency,
        counterparty: recipientName || recipientAccount,
        status: 'completed',
        timestamp: Date.now(),
        fee: quote.feeAmount,
        hash: fakeHash,
        memo,
        corridor: corridor.id,
      });

      addNotification({
        type: 'success',
        title: 'Payment sent',
        message: `${quote.sendAmount} ${quote.sendCurrency} → ${quote.receiveAmount} ${quote.receiveCurrency} to ${recipientName}`,
      });

      setStep('done');
    } catch {
      toast.error('Transaction failed. Try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  function reset() {
    setStep('corridor');
    setCorridor(null);
    setSendAmount('');
    setRecipientName('');
    setRecipientAccount('');
    setMemo('');
    setQuote(null);
    setTxHash('');
  }

  return (
    <div style={{ padding: '2rem', maxWidth: 680, margin: '0 auto' }}>

      {/* Header */}
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 500, marginBottom: 4 }}>Send money</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
          Instant cross-border payments via Stellar path payments
        </p>
      </div>

      {/* Step indicator */}
      <div style={{ display: 'flex', gap: 8, marginBottom: '2rem', alignItems: 'center' }}>
        {(['corridor', 'amount', 'recipient', 'confirm'] as Step[]).map((s, i) => {
          const steps = ['corridor', 'amount', 'recipient', 'confirm', 'done'];
          const currentIdx = steps.indexOf(step);
          const stepIdx = steps.indexOf(s);
          const done = currentIdx > stepIdx;
          const active = s === step;
          return (
            <div key={s} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div
                style={{
                  width: 28, height: 28, borderRadius: 14,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '0.75rem', fontWeight: 600,
                  background: done ? 'var(--green-600)' : active ? 'var(--green-500)' : 'var(--bg-elevated)',
                  color: done || active ? 'var(--bg-base)' : 'var(--text-muted)',
                  border: done || active ? 'none' : '1px solid var(--border-soft)',
                  transition: 'all 0.3s ease',
                }}
              >
                {done ? '✓' : i + 1}
              </div>
              <span style={{ fontSize: '0.78rem', color: active ? 'var(--green-400)' : 'var(--text-muted)', fontWeight: active ? 500 : 400 }}>
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </span>
              {i < 3 && <div style={{ width: 24, height: 1, background: 'var(--border-subtle)', flexShrink: 0 }} />}
            </div>
          );
        })}
      </div>

      {/* ── Step 1: Corridor ── */}
      {step === 'corridor' && (
        <div className="card animate-fade-in">
          <div style={{ marginBottom: '1rem', position: 'relative' }}>
            <Search size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              className="input"
              placeholder="Search corridors…"
              style={{ paddingLeft: 36 }}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {filteredCorridors.map((c) => (
              <button
                key={c.id}
                onClick={() => { setCorridor(c); setStep('amount'); }}
                style={{
                  display: 'flex', alignItems: 'center', gap: 16,
                  padding: '1rem',
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-md)',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all var(--transition-fast)',
                }}
                onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--border-medium)'; }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--border-subtle)'; }}
              >
                <div style={{ fontSize: '1.2rem' }}>{c.send.split(' ')[0]}</div>
                <ArrowRight size={14} color="var(--text-muted)" />
                <div style={{ fontSize: '1.2rem' }}>{c.receive.split(' ')[0]}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 500, fontSize: '0.9rem' }}>{c.name}</div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>{c.method}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ color: 'var(--green-400)', fontSize: '0.8rem', fontWeight: 500 }}>{c.fee} fee</div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.73rem', display: 'flex', alignItems: 'center', gap: 3, justifyContent: 'flex-end' }}>
                    <Clock size={10} />{c.time}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ── Step 2: Amount ── */}
      {step === 'amount' && corridor && (
        <div className="card animate-fade-in">
          <button className="btn btn-ghost btn-sm" onClick={() => setStep('corridor')} style={{ marginBottom: '1.5rem' }}>← Back</button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: '1.5rem' }}>
            <span style={{ fontSize: '1.5rem' }}>{corridor.send.split(' ')[0]}</span>
            <span style={{ fontWeight: 500 }}>{corridor.name}</span>
            <span className="badge badge-success">{corridor.fee} fee</span>
          </div>

          <div style={{ marginBottom: '1.5rem' }}>
            <label className="input-label">You send ({corridor.send.split(' ')[1]})</label>
            <div style={{ position: 'relative' }}>
              <input
                className="input"
                type="number"
                placeholder="0.00"
                value={sendAmount}
                onChange={(e) => setSendAmount(e.target.value)}
                style={{ fontSize: '1.5rem', fontFamily: 'var(--font-mono)', paddingRight: 70 }}
                autoFocus
              />
              <span
                style={{
                  position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
                  fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)',
                }}
              >
                {corridor.send.split(' ')[1]}
              </span>
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              {[50, 100, 200, 500].map((amt) => (
                <button
                  key={amt}
                  className="btn btn-secondary btn-sm"
                  onClick={() => setSendAmount(String(amt))}
                >
                  {amt}
                </button>
              ))}
            </div>
          </div>

          {/* Quote */}
          {quote && (
            <div
              style={{
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border-soft)',
                borderRadius: 'var(--radius-md)',
                padding: '1rem',
                marginBottom: '1.5rem',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>They receive</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: '1.1rem', color: 'var(--green-400)' }}>
                  {quote.receiveAmount.toLocaleString()} {quote.receiveCurrency}
                </span>
              </div>
              <div className="divider" style={{ margin: '0.5rem 0' }} />
              {[
                { label: 'Exchange rate', value: `1 ${quote.sendCurrency} = ${quote.rate} ${quote.receiveCurrency}` },
                { label: `AnchorOS fee (${quote.feePercent}%)`, value: `${quote.feeAmount} ${quote.sendCurrency}` },
                { label: 'Settlement time', value: `~${quote.seconds}s via Stellar` },
              ].map((row) => (
                <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: 4 }}>
                  <span style={{ color: 'var(--text-muted)' }}>{row.label}</span>
                  <span style={{ color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>{row.value}</span>
                </div>
              ))}
              <div
                style={{
                  marginTop: 8, padding: '6px 10px',
                  background: 'rgba(15,184,106,0.06)', borderRadius: 6,
                  display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.75rem', color: 'var(--green-400)',
                }}
              >
                <Zap size={12} />
                Rate locked for 30 seconds · Powered by Stellar DEX path payments
              </div>
            </div>
          )}

          <button
            className="btn btn-primary btn-lg"
            style={{ width: '100%' }}
            onClick={() => setStep('recipient')}
            disabled={!quote}
          >
            Continue <ArrowRight size={16} />
          </button>
        </div>
      )}

      {/* ── Step 3: Recipient ── */}
      {step === 'recipient' && corridor && (
        <div className="card animate-fade-in">
          <button className="btn btn-ghost btn-sm" onClick={() => setStep('amount')} style={{ marginBottom: '1.5rem' }}>← Back</button>
          <h3 style={{ marginBottom: '1.5rem' }}>Recipient details</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <label className="input-label">Full name</label>
              <input className="input" placeholder="John Okonkwo" value={recipientName} onChange={(e) => setRecipientName(e.target.value)} />
            </div>
            <div>
              <label className="input-label">{corridor.method} account / phone</label>
              <input className="input" placeholder="+234 800 000 0000" value={recipientAccount} onChange={(e) => setRecipientAccount(e.target.value)} />
            </div>
            <div>
              <label className="input-label">Memo (optional)</label>
              <input className="input" placeholder="e.g. School fees" value={memo} onChange={(e) => setMemo(e.target.value)} maxLength={28} />
            </div>
          </div>
          <button
            className="btn btn-primary btn-lg"
            style={{ width: '100%', marginTop: '1.5rem' }}
            onClick={() => setStep('confirm')}
            disabled={!recipientName || !recipientAccount}
          >
            Review transfer <ArrowRight size={16} />
          </button>
        </div>
      )}

      {/* ── Step 4: Confirm ── */}
      {step === 'confirm' && corridor && quote && (
        <div className="card animate-fade-in">
          <h3 style={{ marginBottom: '1.5rem' }}>Confirm transfer</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 1, marginBottom: '1.5rem' }}>
            {[
              { label: 'You send', value: `${quote.sendAmount} ${quote.sendCurrency}`, highlight: true },
              { label: 'They receive', value: `${quote.receiveAmount.toLocaleString()} ${quote.receiveCurrency}`, highlight: true },
              { label: 'To', value: recipientName },
              { label: 'Account', value: recipientAccount },
              { label: 'Via', value: corridor.method },
              { label: 'AnchorOS fee', value: `${quote.feeAmount} ${quote.sendCurrency}` },
              { label: 'Settled via', value: 'Stellar path payment → USDC bridge' },
              { label: 'ETA', value: '<1 minute' },
            ].map((r) => (
              <div
                key={r.label}
                style={{
                  display: 'flex', justifyContent: 'space-between',
                  padding: '0.75rem 0',
                  borderBottom: '1px solid var(--border-subtle)',
                  fontSize: '0.875rem',
                }}
              >
                <span style={{ color: 'var(--text-muted)' }}>{r.label}</span>
                <span style={{ fontWeight: r.highlight ? 600 : 400, color: r.highlight ? 'var(--green-400)' : 'var(--text-primary)', fontFamily: r.highlight ? 'var(--font-mono)' : 'inherit' }}>
                  {r.value}
                </span>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <button className="btn btn-secondary" onClick={() => setStep('recipient')} style={{ flex: 1 }}>Edit</button>
            <button
              className="btn btn-primary"
              onClick={handleSubmit}
              disabled={isSubmitting}
              style={{ flex: 2 }}
            >
              {isSubmitting ? (
                <><span style={{ animation: 'spin 1s linear infinite', display: 'inline-block' }}>⟳</span> Sending…</>
              ) : (
                <>Confirm & send</>
              )}
            </button>
          </div>
        </div>
      )}

      {/* ── Step 5: Done ── */}
      {step === 'done' && quote && (
        <div className="card animate-fade-in" style={{ textAlign: 'center', padding: '3rem 2rem' }}>
          <div
            style={{
              width: 64, height: 64, borderRadius: 32,
              background: 'rgba(15,184,106,0.12)',
              border: '2px solid var(--green-500)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 1.5rem',
            }}
          >
            <CheckCircle2 size={28} color="var(--green-400)" />
          </div>
          <h2 style={{ marginBottom: 8 }}>Payment sent!</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
            {quote.sendAmount} {quote.sendCurrency} → {quote.receiveAmount.toLocaleString()} {quote.receiveCurrency} to {recipientName}
          </p>
          <div
            className="address"
            style={{ marginBottom: '1.5rem', fontSize: '0.7rem', wordBreak: 'break-all' }}
            onClick={() => navigator.clipboard.writeText(txHash)}
            title="Click to copy"
          >
            Tx: {txHash}
          </div>
          <button className="btn btn-primary btn-lg" onClick={reset}>Send another</button>
        </div>
      )}
    </div>
  );
}

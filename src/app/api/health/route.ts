import { NextResponse } from 'next/server';

export async function GET() {
  const checks = await Promise.allSettled([
    fetch('https://horizon-testnet.stellar.org/').then((r) => r.ok),
    fetch('https://soroban-testnet.stellar.org/').then((r) => r.ok),
  ]);

  return NextResponse.json({
    status: 'ok',
    version: '0.1.0',
    network: process.env.STELLAR_NETWORK ?? 'TESTNET',
    services: {
      stellar_horizon:  checks[0].status === 'fulfilled' && checks[0].value,
      soroban_rpc:      checks[1].status === 'fulfilled' && checks[1].value,
    },
    timestamp: new Date().toISOString(),
  });
}

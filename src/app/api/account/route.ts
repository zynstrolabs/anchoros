import { NextRequest, NextResponse } from 'next/server';
import { loadAccount, getAccountTransactions } from '@/lib/stellar/client';
import { getCreditScore } from '@/lib/soroban/contracts';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const publicKey = searchParams.get('publicKey');

    if (!publicKey) {
      return NextResponse.json({ error: 'publicKey required' }, { status: 400 });
    }

    const [account, txs, creditScore] = await Promise.allSettled([
      loadAccount(publicKey),
      getAccountTransactions(publicKey, 20),
      getCreditScore(publicKey),
    ]);

    return NextResponse.json({
      success: true,
      data: {
        account: account.status === 'fulfilled' ? account.value : null,
        transactions: txs.status === 'fulfilled' ? txs.value : [],
        creditScore: creditScore.status === 'fulfilled' ? creditScore.value : null,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

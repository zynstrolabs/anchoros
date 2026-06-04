import { NextRequest, NextResponse } from 'next/server';
import { ANCHOR_CORRIDORS, getPathPaymentQuote, ASSETS } from '@/lib/stellar/client';
import { Asset } from '@stellar/stellar-sdk';

export async function POST(req: NextRequest) {
  try {
    const { corridorId, sendAmount, receiveAmount } = await req.json();

    const corridor = ANCHOR_CORRIDORS[corridorId];
    if (!corridor) {
      return NextResponse.json({ error: 'Corridor not found' }, { status: 404 });
    }

    if (!sendAmount && !receiveAmount) {
      return NextResponse.json({ error: 'Provide sendAmount or receiveAmount' }, { status: 400 });
    }

    // Use USDC as bridge asset for all corridors
    const quote = await getPathPaymentQuote(
      corridor.bridgeAsset,
      ASSETS.USDC,
      receiveAmount || '10',
      corridor.feePercent
    );

    return NextResponse.json({
      success: true,
      data: {
        corridorId,
        anchorName: corridor.name,
        sendAsset: corridor.sendAsset,
        receiveAsset: corridor.receiveAsset,
        sendAmount: quote.sendAmount,
        receiveAmount: quote.receiveAmount,
        feeAmount: quote.feeAmount,
        feePercent: quote.feePercent,
        exchangeRate: quote.exchangeRate,
        estimatedSeconds: quote.estimatedSeconds,
        expiresAt: Date.now() + 30_000, // 30 second quote validity
        quoteId: `q_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      },
    });
  } catch (err: any) {
    console.error('[quote] error:', err);
    return NextResponse.json(
      { error: err.message ?? 'Quote failed' },
      { status: 500 }
    );
  }
}

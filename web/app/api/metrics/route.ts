import { NextResponse } from "next/server";
import { getMetrics } from "@/lib/indexer";

export const dynamic = "force-dynamic";

export async function GET() {
  const m = await getMetrics();
  return NextResponse.json({
    totalMinted: m.totalMinted,
    feeBps: m.feeBps,
    usdcFees: m.usdcFees.toString(),
    backedCents: m.backedCents.toString(),
    treasuryCents: m.treasuryCents.toString(),
    dividendsCents: m.dividendsCents.toString(),
    stocks: m.stocks.map((s) => ({
      symbol: s.stock.symbol,
      address: s.stock.address,
      totalShares: s.totalShares.toString(),
      balance: s.balance.toString(),
      unclaimed: s.unclaimed.toString(),
      claimed: s.claimed.toString(),
      shortfall: s.shortfall.toString(),
      valueCents: s.valueCents.toString(),
    })),
    cards: m.cards.map((c) => ({
      id: c.id,
      symbol: c.stock.symbol,
      shares: c.shares.toString(),
      owner: c.owner,
      escrowed: c.escrowed,
      message: c.message,
    })),
  });
}
import { ImageResponse } from "next/og";
import { getCard } from "@/lib/indexer";
import { fmtShares } from "@/lib/format";

export const runtime = "nodejs";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const card = await getCard(Number(id));
  const color = card?.stock.color ?? "#2f6bff";
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", background: "#06070a", color: "#f2f4f8", display: "flex", padding: "48px", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%" }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 22, letterSpacing: 6, color: "#8a90a2" }}>
            <span>STOCKDROP</span>
            <span style={{ color }}>{card ? `${card.stock.symbol} · #${card.id}` : "Base"}</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ fontSize: 96, fontWeight: 800, letterSpacing: -4 }}>{card ? card.stock.symbol : "STOCKDROP"}</div>
            <div style={{ fontSize: 34, color }}>{card ? `${fmtShares(card.shares)} shares` : "gift a stock, keep the upside"}</div>
            <div style={{ fontSize: 24, color: "#a3a9b8" }}>{card?.message || "Fully backed tokenized-stock cards on Base."}</div>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 18, color: "#5e6579" }}>
            <span>1:1 backed · redeem anytime</span>
            <span>non-US · no voting rights</span>
          </div>
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
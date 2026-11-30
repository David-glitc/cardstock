import { ImageResponse } from "next/og";

export const runtime = "nodejs";

export async function GET() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", background: "#f3f5f9", color: "#0a0c10", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "64px 72px", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 24, fontWeight: 700, letterSpacing: 4 }}>STOCKDROP</span>
          <span style={{ fontSize: 18, color: "#0052ff", fontWeight: 600 }}>BASE · NON-US</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <span style={{ fontSize: 96, fontWeight: 800, letterSpacing: -5, lineHeight: 0.95 }}>Gift a stock.</span>
          <span style={{ fontSize: 96, fontWeight: 800, letterSpacing: -5, lineHeight: 0.95, color: "#0052ff" }}>Keep the upside.</span>
          <span style={{ fontSize: 26, color: "#5b6472", maxWidth: 900 }}>Fully backed tokenized-stock cards on Base. Gift in one tap. Redeem for the token anytime.</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 18, color: "#5b6472" }}>
          <span>1:1 backed · redeem anytime</span>
          <span style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ width: 44, height: 58, borderRadius: 8, background: "#0a0c10", display: "block" }} />
            stockdrop-theta.vercel.app
          </span>
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
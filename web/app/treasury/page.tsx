import { getMetrics } from "@/lib/indexer";
import { fmtShares, fmtUsd, fmtUsdc } from "@/lib/format";
import { TreasuryActions } from "@/components/treasury-actions";

export const dynamic = "force-dynamic";

export default async function TreasuryPage() {
  const m = await getMetrics();
  const fees = m.usdcFees.toString();
  const totalBacked = m.stocks.reduce((a, s) => a + s.valueCents, 0n);
  const unclaimedCents = m.stocks.reduce((a, s) => a + (s.unclaimed * BigInt(s.stock.price)) / 100_000_000n / 1_000_000n, 0n);

  return (
    <main className="mx-auto max-w-6xl px-5 py-12">
      <div className="mb-10">
        <div className="pill mb-4"><span className="h-1.5 w-1.5 rounded-full bg-[#c8ff4d]" /> Fee-funded stock treasury</div>
        <h1 className="text-4xl font-semibold tracking-[-0.04em] sm:text-5xl">The treasury only holds the stock it pays out.</h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#8a90a2]">
          Every USDC mint pays 1% into this contract. The operator swaps that USDC into the same tokenized stock and
          distributes it pro-rata to every card. The B20 never leaves the contract until a cardholder claims or redeems.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { l: "Stock in treasury", v: fmtUsd(totalBacked) },
          { l: "USDC fees waiting", v: `${fmtUsdc(m.usdcFees)} USDC` },
          { l: "Dividends unclaimed", v: fmtUsd(unclaimedCents) },
          { l: "Dividends paid", v: fmtUsd(m.dividendsCents) },
        ].map((s) => (
          <div key={s.l} className="panel-flat p-5">
            <div className="label">{s.l}</div>
            <div className="mono mt-2 text-xl font-semibold tracking-[-0.02em]">{s.v}</div>
          </div>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_380px] lg:items-start">
        <div className="space-y-3">
          {m.stocks.map((s) => (
            <div key={s.stock.symbol} className="panel p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.stock.color }} />
                  <div>
                    <div className="text-sm font-semibold">{s.stock.symbol}</div>
                    <div className="text-[11px] text-[#5e6579]">{s.stock.name}</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="mono text-sm">{fmtUsd(s.valueCents)}</div>
                  <div className={`text-[11px] ${s.shortfall === 0n ? "text-[#c8ff4d]" : "text-red-400"}`}>{s.shortfall === 0n ? "fully backed" : "shortfall"}</div>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg border border-[#1d2230] bg-[#080a0f] p-3">
                  <div className="text-[10px] uppercase tracking-wider text-[#5e6579]">Backing</div>
                  <div className="mono mt-1 text-xs">{fmtShares(s.totalShares)}</div>
                </div>
                <div className="rounded-lg border border-[#1d2230] bg-[#080a0f] p-3">
                  <div className="text-[10px] uppercase tracking-wider text-[#5e6579]">Unclaimed</div>
                  <div className="mono mt-1 text-xs">{fmtShares(s.unclaimed)}</div>
                </div>
                <div className="rounded-lg border border-[#1d2230] bg-[#080a0f] p-3">
                  <div className="text-[10px] uppercase tracking-wider text-[#5e6579]">Paid</div>
                  <div className="mono mt-1 text-xs">{fmtShares(s.claimed)}</div>
                </div>
              </div>
            </div>
          ))}
          <div className="panel p-5">
            <div className="label">Invariant</div>
            <p className="mt-2 text-sm text-[#a3a9b8]">
              <span className="mono text-white">balance(stock) ≥ Σ card shares + unclaimed dividends</span>. The contract exposes
              <span className="mono text-white"> solvency(stock)</span>; a non-zero shortfall is a bug, not a feature. Tests assert it across mint, gift, redeem and distribute.
            </p>
          </div>
        </div>
        <div className="lg:sticky lg:top-24">
          <TreasuryActions usdcFees={fees} />
        </div>
      </div>
    </main>
  );
}
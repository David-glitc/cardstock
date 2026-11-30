import { getMetrics } from "@/lib/indexer";
import { fmtShares, fmtUsd, fmtUsdc } from "@/lib/format";
import { TreasuryActions } from "@/components/treasury-actions";

export const dynamic = "force-dynamic";

export default async function TreasuryPage() {
  const m = await getMetrics();
  const unclaimedCents = m.stocks.reduce((a, s) => a + (s.unclaimed * BigInt(s.stock.price)) / 100_000_000n / 1_000_000n, 0n);
  const totalBacked = m.stocks.reduce((a, s) => a + s.valueCents, 0n);

  return (
    <main id="main" className="container py-12">
      <header className="mb-10 max-w-3xl">
        <h1 className="text-4xl font-bold tracking-[-0.04em] sm:text-5xl">The treasury only holds the stock it pays out.</h1>
        <p className="mt-4 text-base leading-relaxed text-[var(--muted)]">
          Every USDC mint pays 1% into this contract. The operator swaps that USDC into the same tokenized stock and distributes it pro-rata to every card. The B20 never leaves until a cardholder claims or redeems.
        </p>
      </header>

      <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Stock in treasury", fmtUsd(totalBacked)],
          ["USDC fees waiting", `${fmtUsdc(m.usdcFees)} USDC`],
          ["Dividends unclaimed", fmtUsd(unclaimedCents)],
          ["Dividends paid", fmtUsd(m.dividendsCents)],
        ].map(([l, v]) => (
          <div key={l} className="card p-5">
            <dt className="label">{l}</dt>
            <dd className="mono mt-2 text-xl font-semibold">{v}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_380px] lg:items-start">
        <div className="space-y-3">
          {m.stocks.map((s) => (
            <div key={s.stock.symbol} className="card p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.stock.color }} aria-hidden="true" />
                  <div>
                    <div className="text-sm font-semibold">{s.stock.symbol}</div>
                    <div className="text-[11px] text-[var(--muted)]">{s.stock.name}</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="mono text-sm">{fmtUsd(s.valueCents)}</div>
                  <div className={`text-[11px] ${s.shortfall === 0n ? "text-[var(--blue-dark)]" : "text-[#a3122b]"}`}>{s.shortfall === 0n ? "fully backed" : "shortfall"}</div>
                </div>
              </div>
              <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
                {[
                  ["Backing", fmtShares(s.totalShares)],
                  ["Unclaimed", fmtShares(s.unclaimed)],
                  ["Paid", fmtShares(s.claimed)],
                ].map(([l, v]) => (
                  <div key={l} className="rounded-lg border border-[var(--line)] bg-[var(--paper)] p-3">
                    <dt className="text-[10px] uppercase tracking-wider text-[var(--muted)]">{l}</dt>
                    <dd className="mono mt-1 text-xs">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
          <div className="card p-5">
            <h2 className="label">Invariant</h2>
            <p className="mt-2 text-sm text-[var(--muted)]">
              <span className="mono text-[var(--ink)]">balance(stock) ≥ Σ card shares + unclaimed dividends</span>. The contract exposes <span className="mono text-[var(--ink)]">solvency(stock)</span>; a non-zero shortfall is a bug, not a feature. Tests assert it across mint, gift, redeem and distribute.
            </p>
          </div>
        </div>
        <aside className="lg:sticky lg:top-24" aria-label="Treasury operator">
          <TreasuryActions usdcFees={m.usdcFees.toString()} />
        </aside>
      </div>
    </main>
  );
}
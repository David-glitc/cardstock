import Link from "next/link";
import { getMetrics } from "@/lib/indexer";
import { fmtShares, fmtUsd } from "@/lib/format";

export const dynamic = "force-dynamic";

const entries = [
  { date: "Nov 29", tag: "shipped", title: "Contracts, tests, and a live Sepolia deployment", body: "StockDrop (ERC-721 + B20 vault + fee treasury), 13 Foundry tests, Base Sepolia deployment, and the first Genesis cards. The web app, onchain card art, and the 58-second launch film shipped the same day." },
  { date: "Nov 30", tag: "next", title: "The gift loop and the first cohort", body: "Open the testnet to a gift-link cohort, publish daily onchain metrics, and tune the treasury cadence. Every claim is a real Base Sepolia transaction." },
  { date: "Dec 1–4", tag: "next", title: "Seed, measure, repeat", body: "Onboard cardholders, publish the onchain counts, and ship mainnet during the season. The build log is the receipt." },
];

export default async function BuildPage() {
  const m = await getMetrics();
  return (
    <main id="main" className="container py-12">
      <header className="mb-10 max-w-3xl">
        <h1 className="text-4xl font-bold tracking-[-0.04em] sm:text-5xl">The log.</h1>
        <p className="mt-4 text-base leading-relaxed text-[var(--muted)]">
          Dated progress, real contracts, and commands anyone can run. Tracks are judged on traction, product, and build in public — this page is the receipt.
        </p>
      </header>

      <dl className="mb-10 grid gap-3 sm:grid-cols-3">
        {[
          ["Cards", m.totalMinted.toString()],
          ["Backing", fmtUsd(m.backedCents)],
          ["Tests", "13 passing"],
        ].map(([l, v]) => (
          <div key={l} className="card p-5">
            <dt className="label">{l}</dt>
            <dd className="mono mt-2 text-xl font-semibold">{v}</dd>
          </div>
        ))}
      </dl>

      <div className="space-y-3">
        {entries.map((e) => (
          <article key={e.date} className="card p-6">
            <div className="flex flex-wrap items-center gap-3">
              <span className="mono text-xs text-[var(--blue)]">{e.date}</span>
              <span className={`badge ${e.tag === "shipped" ? "border-[var(--blue)]/40 text-[var(--blue-dark)]" : ""}`}>{e.tag}</span>
            </div>
            <h2 className="mt-3 text-lg font-semibold">{e.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">{e.body}</p>
          </article>
        ))}
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        <div className="card p-6">
          <h2 className="label">Verify it yourself</h2>
          <div className="mt-3 space-y-2 text-xs">
            {[
              ["Contracts", "forge test"],
              ["Live state", 'cast call 0x2641…0723 "totalMinted()(uint256)" --rpc-url https://sepolia.base.org'],
              ["Card art", 'cast call 0x2641…0723 "tokenURI(uint256)(string)" 1'],
            ].map(([l, c]) => (
              <div key={l} className="rounded-lg border border-[var(--line)] bg-[var(--paper)] p-3">
                <div className="text-[var(--muted)]">{l}</div>
                <code className="mono mt-1 block break-all text-[var(--blue-dark)]">{c}</code>
              </div>
            ))}
          </div>
        </div>
        <div className="card p-6">
          <h2 className="label">Track fit</h2>
          <ul className="mt-3 space-y-2 text-sm text-[var(--muted)]">
            <li>· <span className="text-[var(--ink)]">Meme and Community Economies</span> — giftable stock collectibles, fee-funded stock treasury, holder perks.</li>
            <li>· Launchpad: <span className="text-[var(--ink)]">Stonks Exchange</span> — narrative incubation and trader-group distribution.</li>
            <li>· Non-US only; no trading for U.S. users; no voting rights claimed.</li>
            <li>· Testnet submission; Base rules say testnet is not judged less favorably.</li>
          </ul>
          <div className="mt-4 rounded-lg border border-[var(--line)] bg-[var(--paper)] p-3 text-[11px] text-[var(--muted)]">
            Backing per stock: {m.stocks.map((s) => `${s.stock.symbol} ${fmtShares(s.totalShares)}`).join(" · ")}
          </div>
        </div>
      </div>

      <div className="card mt-10 p-6">
        <h2 className="label">What ships next</h2>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {["Mainnet deployment + BaseScan verification", "Agent keeper for treasury distribution", "Referral attribution for gift links", "Holder club perks for Genesis cards"].map((x) => (
            <li key={x} className="rounded-lg border border-[var(--line)] bg-[var(--paper)] p-3 text-sm text-[var(--muted)]">· {x}</li>
          ))}
        </ul>
        <Link href="/create" className="btn btn-primary mt-6">Make a card</Link>
      </div>
    </main>
  );
}
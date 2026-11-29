import { getMetrics } from "@/lib/indexer";
import { fmtShares, fmtUsd } from "@/lib/format";

export const dynamic = "force-dynamic";

const entries = [
  {
    date: "Nov 29",
    title: "Contracts, tests, and a live Sepolia deployment",
    body: "Wrote Cardstock (ERC-721 + B20 vault + fee treasury), 13 Foundry tests covering mint, gift/claim/expiry, redeem, dividends, solvency and stale prices. Deployed to Base Sepolia and minted the first three Genesis cards.",
    tag: "shipped",
  },
  {
    date: "Nov 30",
    title: "The gift loop and the demo",
    body: "Mint with USDC or stock, gift with a secret, claim on a link, redeem 1:1. Recording the demo and opening the testnet to the first cohort.",
    tag: "next",
  },
  {
    date: "Dec 1–4",
    title: "Seed, measure, repeat",
    body: "Onboard a small cohort through gift links, publish daily onchain metrics, and tune the treasury cadence. Every claim is a real Base Sepolia transaction.",
    tag: "next",
  },
];

export default async function BuildPage() {
  const m = await getMetrics();
  return (
    <main className="mx-auto max-w-5xl px-5 py-12">
      <div className="mb-10">
        <div className="pill mb-4"><span className="h-1.5 w-1.5 rounded-full bg-[#c8ff4d]" /> Build in public</div>
        <h1 className="text-4xl font-semibold tracking-[-0.04em] sm:text-5xl">The log.</h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#8a90a2]">
          Dated progress, real contracts, and commands anyone can run. Tracks are judged on traction, product, and build in public — this page is the receipt.
        </p>
        <a className="btn btn-ghost btn-sm mt-4" href="/demo.mp4" target="_blank" rel="noreferrer">Watch the 35s demo →</a>
      </div>

      <div className="mb-10 grid gap-3 sm:grid-cols-3">
        {[
          { l: "Cards", v: m.totalMinted.toString() },
          { l: "Backing", v: fmtUsd(m.backedCents) },
          { l: "Tests", v: "13 passing" },
        ].map((s) => (
          <div key={s.l} className="panel-flat p-5">
            <div className="label">{s.l}</div>
            <div className="mono mt-2 text-xl font-semibold">{s.v}</div>
          </div>
        ))}
      </div>

      <div className="space-y-3">
        {entries.map((e) => (
          <div key={e.date} className="panel p-6">
            <div className="flex flex-wrap items-center gap-3">
              <span className="mono text-xs text-[#2f6bff]">{e.date}</span>
              <span className={`pill ${e.tag === "shipped" ? "border-[#c8ff4d]/40 text-[#c8ff4d]" : ""}`}>{e.tag}</span>
            </div>
            <h2 className="mt-3 text-lg font-semibold">{e.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#8a90a2]">{e.body}</p>
          </div>
        ))}
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        <div className="panel p-6">
          <div className="label">Verify it yourself</div>
          <div className="mt-3 space-y-2 text-xs">
            <div className="rounded-lg border border-[#1d2230] bg-[#080a0f] p-3">
              <div className="text-[#5e6579]">Contracts</div>
              <code className="mono mt-1 block text-[#c8ff4d]">forge test</code>
            </div>
            <div className="rounded-lg border border-[#1d2230] bg-[#080a0f] p-3">
              <div className="text-[#5e6579]">Live state</div>
              <code className="mono mt-1 block text-[#c8ff4d]">cast call 0x2641…0723 "totalMinted()(uint256)" --rpc-url https://sepolia.base.org</code>
            </div>
            <div className="rounded-lg border border-[#1d2230] bg-[#080a0f] p-3">
              <div className="text-[#5e6579]">Card art</div>
              <code className="mono mt-1 block text-[#c8ff4d]">cast call 0x2641…0723 "tokenURI(uint256)(string)" 1</code>
            </div>
          </div>
          <p className="mt-3 text-[11px] text-[#5e6579]">Full addresses and the deployment JSON are in the repo.</p>
        </div>
        <div className="panel p-6">
          <div className="label">Track fit</div>
          <ul className="mt-3 space-y-2 text-sm text-[#a3a9b8]">
            <li>· <span className="text-white">Meme and Community Economies</span> — giftable stock collectibles, fee-funded stock treasury, holder perks.</li>
            <li>· Launchpad: <span className="text-white">Stonks Exchange</span> — narrative incubation and trader-group distribution.</li>
            <li>· Non-US only; no trading for U.S. users; no voting rights claimed.</li>
            <li>· Testnet submission; Base rules say testnet is not judged less favorably.</li>
          </ul>
          <div className="mt-4 rounded-lg border border-[#1d2230] bg-[#080a0f] p-3 text-[11px] text-[#5e6579]">
            Backing per stock: {m.stocks.map((s) => `${s.stock.symbol} ${fmtShares(s.totalShares)}`).join(" · ")}
          </div>
        </div>
      </div>

      <div className="panel mt-10 p-6">
        <div className="label">What ships next</div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {[
            "Mainnet deployment + BaseScan verification",
            "Agent keeper for treasury distribution",
            "Referral attribution for gift links",
            "Holder club perks for Genesis cards",
          ].map((x) => (
            <div key={x} className="rounded-lg border border-[#1d2230] bg-[#080a0f] p-3 text-sm text-[#a3a9b8]">· {x}</div>
          ))}
        </div>
      </div>
    </main>
  );
}
import Link from "next/link";
import { getMetrics } from "@/lib/indexer";
import { fmtShares, fmtUsd, fmtUsdc, short } from "@/lib/format";
import { STOCKS } from "@/lib/config";

export const dynamic = "force-dynamic";

function CardImage({ src, alt, className = "" }: { src?: string; alt: string; className?: string }) {
  if (!src) return <div className={`h-full w-full bg-gradient-to-br from-[#1b2440] to-[#0b0d12] ${className}`} />;
  // Card art is an onchain SVG data URI from tokenURI.
  return <img src={src} alt={alt} className={`h-full w-full object-cover ${className}`} />;
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="panel-flat p-5">
      <div className="label">{label}</div>
      <div className="mono mt-2 text-2xl font-semibold tracking-[-0.03em]">{value}</div>
      {sub && <div className="mt-1 text-xs text-[#5e6579]">{sub}</div>}
    </div>
  );
}

export default async function Home() {
  const m = await getMetrics();
  const hero = m.cards.slice(0, 3);

  return (
    <main>
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-60" />
        <div className="pointer-events-none absolute inset-0 glow" />
        <div className="relative mx-auto grid max-w-6xl gap-14 px-5 pb-20 pt-16 md:pt-24 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
          <div>
            <div className="pill mb-6">
              <span className="h-1.5 w-1.5 rounded-full bg-[#c8ff4d]" />
              Stocks Maxxing Season · Meme &amp; Community
            </div>
            <h1 className="text-balance text-[clamp(3.4rem,8.6vw,7rem)] font-semibold leading-[0.88] tracking-[-0.055em]">
              GIFT A<br />
              <span className="bg-gradient-to-br from-[#7fa2ff] via-[#2f6bff] to-[#1b3fb8] bg-clip-text text-transparent">STOCK.</span>
            </h1>
            <p className="mt-7 max-w-xl text-balance text-lg leading-relaxed text-[#a3a9b8]">
              Turn Coinbase tokenized stocks on Base into cards. Mint one with USDC or the stock itself, gift it with a link,
              redeem it 1:1 anytime. Every mint sends <span className="text-white">1% into a stock treasury</span> that pays cardholders more stock.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link className="btn btn-primary" href="/create">Make a card <span aria-hidden>→</span></Link>
              <Link className="btn btn-ghost" href="/treasury">See the treasury</Link>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#5e6579]">
              <span>Non-custodial wrapper</span>
              <span>·</span>
              <span>Onchain card art</span>
              <span>·</span>
              <span>Base Sepolia</span>
            </div>
          </div>

          <div className="relative mx-auto h-[420px] w-full max-w-[440px] sm:h-[500px]">
            <div className="absolute left-1/2 top-1/2 h-[360px] w-[250px] -translate-x-1/2 -translate-y-1/2 rotate-[-14deg] rounded-[28px] border border-white/10 bg-[#0b0d12] shadow-2xl sm:h-[420px] sm:w-[290px]" />
            <div className="absolute left-1/2 top-1/2 h-[360px] w-[250px] -translate-x-1/2 -translate-y-1/2 rotate-[9deg] rounded-[28px] border border-white/10 bg-[#0b0d12] shadow-2xl sm:h-[420px] sm:w-[290px]" />
            {hero[0] ? (
              <div className="card-tilt absolute left-1/2 top-1/2 h-[380px] w-[260px] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-[26px] border border-white/15 shadow-[0_40px_120px_-30px_rgba(47,107,255,0.65)] sm:h-[450px] sm:w-[305px]">
                <CardImage src={hero[0].image} alt={`Cardstock card #${hero[0].id}`} />
              </div>
            ) : (
              <div className="absolute left-1/2 top-1/2 h-[380px] w-[260px] -translate-x-1/2 -translate-y-1/2 rounded-[26px] border border-white/15 bg-gradient-to-br from-[#2f6bff] to-[#0b0d12]" />
            )}
            <div className="absolute -bottom-2 left-0 right-0 text-center text-xs text-[#5e6579]">
              {hero[0] ? `Card #${hero[0].id} · ${hero[0].stock.symbol} · ${fmtShares(hero[0].shares)} shares` : "The first card is one mint away"}
            </div>
          </div>
        </div>
      </section>

      <section className="overflow-hidden border-y border-[#1d2230] bg-[#080a0f] py-3">
        <div className="ticker-track gap-10">
          {[...STOCKS, ...STOCKS, ...STOCKS, ...STOCKS].map((s, i) => (
            <div key={i} className="flex items-center gap-3 text-sm">
              <span className="h-2 w-2 rounded-full" style={{ background: s.color }} />
              <span className="font-semibold">{s.symbol}</span>
              <span className="mono text-[#8a90a2]">{fmtUsd(BigInt(s.price) / 1_000_000n)}</span>
              <span className="text-[#5e6579]">·</span>
              <span className="text-[#5e6579]">24/5</span>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Cards minted" value={m.totalMinted.toString()} sub="ERC-721, serial numbered" />
          <Stat label="Stock backing" value={fmtUsd(m.backedCents)} sub="B20 held 1:1 in the vault" />
          <Stat label="Treasury fees" value={`${fmtUsdc(m.usdcFees)} USDC`} sub={`${m.feeBps / 100}% of every USDC mint`} />
          <Stat label="Dividends paid" value={fmtUsd(m.dividendsCents)} sub="Stock paid to cardholders" />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-10">
        <div className="mb-10 flex items-end justify-between gap-6">
          <div>
            <div className="label">The loop</div>
            <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">Three steps. One card.</h2>
          </div>
          <Link href="/create" className="btn btn-ghost btn-sm hidden sm:inline-flex">Start →</Link>
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          {[
            { n: "01", t: "Pick a tokenized stock", d: "TSLAc, NVDAc, AMZNc — Coinbase-issued B20 on Base. The price is the Chainlink NAV, not a DEX quote." },
            { n: "02", t: "Make it a card", d: "Pay in USDC at NAV + 1%, or deposit the stock itself. The card is minted with a serial, a message, and onchain art." },
            { n: "03", t: "Gift it. Or redeem it.", d: "Gift creates a claim link. The recipient connects and claims. Redeem burns the card and returns the B20 plus dividends." },
          ].map((s) => (
            <div key={s.n} className="panel p-6">
              <div className="mono text-xs text-[#2f6bff]">{s.n}</div>
              <h3 className="mt-4 text-lg font-semibold">{s.t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#8a90a2]">{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16">
        <div className="panel noise relative overflow-hidden p-7 sm:p-10">
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#2f6bff]/25 blur-3xl" />
          <div className="relative grid gap-10 lg:grid-cols-[1.1fr_0.9fr]">
            <div>
              <div className="label">Fee-funded stock treasury</div>
              <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">The fee buys the stock it pays out.</h2>
              <p className="mt-4 max-w-lg text-sm leading-relaxed text-[#a3a9b8]">
                Every USDC mint pays 1% into the treasury. The operator swaps that USDC into the same tokenized stock and
                distributes it pro-rata to every card. No native token, no points, no lockups — the dividend is the B20 itself.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href="/treasury" className="btn btn-lime">Open treasury</Link>
                <Link href="/build" className="btn btn-ghost">Read the build log</Link>
              </div>
            </div>
            <div className="space-y-2">
              {m.stocks.map((s) => (
                <div key={s.stock.symbol} className="flex items-center justify-between rounded-xl border border-[#1d2230] bg-[#080a0f] px-4 py-3">
                  <div className="flex items-center gap-3">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.stock.color }} />
                    <div>
                      <div className="text-sm font-semibold">{s.stock.symbol}</div>
                      <div className="text-[11px] text-[#5e6579]">{fmtShares(s.totalShares)} shares backed</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="mono text-sm">{fmtUsd(s.valueCents)}</div>
                    <div className="text-[11px] text-[#5e6579]">{s.shortfall === 0n ? "fully backed" : "shortfall"}</div>
                  </div>
                </div>
              ))}
              <div className="flex items-center justify-between rounded-xl border border-[#1d2230] bg-[#080a0f] px-4 py-3">
                <div className="text-sm text-[#8a90a2]">USDC fees waiting</div>
                <div className="mono text-sm">{fmtUsdc(m.usdcFees)}</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {m.cards.length > 0 && (
        <section className="mx-auto max-w-6xl px-5 py-10">
          <div className="mb-8 flex items-end justify-between">
            <div>
              <div className="label">Recently minted</div>
              <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em]">Cards in the wild</h2>
            </div>
            <span className="text-xs text-[#5e6579]">Live from Base Sepolia</span>
          </div>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {m.cards.slice(0, 4).map((c) => (
              <Link key={c.id} href={`/card/${c.id}`} className="group panel overflow-hidden">
                <div className="aspect-[3/4] overflow-hidden">
                  <CardImage src={c.image} alt={`Card #${c.id}`} className="transition duration-300 group-hover:scale-[1.03]" />
                </div>
                <div className="flex items-center justify-between p-3">
                  <div>
                    <div className="text-sm font-semibold">#{c.id} · {c.stock.symbol}</div>
                    <div className="text-[11px] text-[#5e6579]">{c.escrowed ? "gifted" : short(c.owner)}</div>
                  </div>
                  <div className="mono text-xs text-[#8a90a2]">{fmtShares(c.shares)}</div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="mx-auto max-w-6xl px-5 py-20">
        <div className="panel flex flex-col items-start justify-between gap-6 p-8 sm:flex-row sm:items-center sm:p-10">
          <div>
            <h2 className="text-2xl font-semibold tracking-[-0.02em] sm:text-3xl">Your first card is 30 seconds away.</h2>
            <p className="mt-2 text-sm text-[#8a90a2]">No mint page, no allowlist. Connect a wallet on Base Sepolia and make one.</p>
          </div>
          <Link href="/create" className="btn btn-primary">Make a card →</Link>
        </div>
      </section>
    </main>
  );
}
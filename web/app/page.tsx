import Link from "next/link";
import { getMetrics } from "@/lib/indexer";
import { fmtShares, fmtUsd, fmtUsdc, short } from "@/lib/format";
import { STOCKS } from "@/lib/config";
import { Arrow, Badge, Stat } from "@/components/ui";
import { CardVisual } from "@/components/card-visual";

export const dynamic = "force-dynamic";

const faq = [
  {
    q: "What is a StockDrop card?",
    a: "An ERC-721 claim on a specific amount of a Coinbase tokenized stock (B20) held by the StockDrop vault. Redeem it to receive the B20 plus any stock dividends.",
  },
  {
    q: "How is it backed?",
    a: "Every card is minted against B20 held by the contract. The contract exposes solvency(stock) for each token; a shortfall is a bug, not a feature.",
  },
  {
    q: "What does the 1% fee do?",
    a: "USDC mints pay 1% into the treasury. The operator swaps that USDC into the same stock and distributes it pro-rata to every cardholder.",
  },
];

export default async function Home() {
  const m = await getMetrics();
  const hero = m.cards[0];

  return (
    <main id="main">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "SoftwareApplication",
            name: "StockDrop",
            applicationCategory: "FinanceApplication",
            operatingSystem: "Web",
            url: "https://stockdrop-theta.vercel.app",
            description:
              "Giftable, fully backed tokenized-stock cards on Base. Mint with USDC or the stock, gift with a claim link, redeem 1:1.",
            offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
          }),
        }}
      />

      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 grid-paper opacity-70" aria-hidden="true" />
        <div className="container relative grid items-center gap-12 py-12 lg:grid-cols-[1.05fr_0.95fr] lg:py-16">
          <div>
            <Badge className="mb-6"><span className="dot" aria-hidden="true" /> Stocks Maxxing Season</Badge>
            <h1 className="text-balance text-[clamp(2.9rem,6.4vw,5.4rem)] font-bold leading-[0.92] tracking-[-0.055em]">
              Gift a stock.
              <br />
              <span className="text-[var(--blue)]">Keep the upside.</span>
            </h1>
            <p className="mt-6 max-w-[54ch] text-lg leading-relaxed text-[var(--muted)]">
              Turn Coinbase tokenized stocks on Base into cards. Fully backed, redeemable, and every mint pays cardholders more stock.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/create" className="btn btn-primary btn-lg">Make a card <Arrow /></Link>
              <Link href="/treasury" className="btn btn-secondary btn-lg">See the treasury</Link>
            </div>
            <p className="mt-6 text-xs text-[var(--muted)]">Non-custodial wrapper · onchain card art · Base Sepolia</p>
          </div>

          <div className="relative">
            <div className="absolute -inset-6 rounded-[36px] bg-[radial-gradient(closest-side,rgba(0,82,255,0.18),transparent)]" aria-hidden="true" />
            <div className="card relative overflow-hidden p-4">
              <div className="relative aspect-[3/4] w-full overflow-hidden rounded-[26px] bg-[#0a0c10]">
                <CardVisual src={hero?.image ?? "/card9.png"} alt="StockDrop card" />
                <div className="pointer-events-none absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1 text-[11px] font-semibold text-[#0a0c10] backdrop-blur">
                  1:1 backed
                </div>
                <div className="pointer-events-none absolute bottom-4 right-4 rounded-full bg-[#0052ff] px-3 py-1 text-[11px] font-semibold text-white">
                  Redeem anytime
                </div>
              </div>
              <div className="flex items-center justify-between px-2 pb-1 pt-4 text-xs text-[var(--muted)]">
                <span>{hero ? `Card #${hero.id} · ${hero.stock.symbol}` : "Genesis card"}</span>
                <span className="mono">{hero ? fmtShares(hero.shares) : "0.05"} shares</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="overflow-hidden border-y border-[var(--line)] bg-[var(--surface)] py-3" aria-label="Supported tokenized stocks">
        <div className="ticker gap-10">
          {[...STOCKS, ...STOCKS, ...STOCKS, ...STOCKS].map((s, i) => (
            <div key={i} className="flex items-center gap-3 text-sm">
              <span className="h-2 w-2 rounded-full" style={{ background: s.color }} aria-hidden="true" />
              <span className="font-semibold">{s.symbol}</span>
              <span className="mono text-[var(--muted)]">{fmtUsd(BigInt(s.price) / 1_000_000n)}</span>
              <span className="text-[var(--line)]">/</span>
              <span className="text-[var(--muted)]">24/5</span>
            </div>
          ))}
        </div>
      </section>

      <section className="container py-14">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Cards minted" value={m.totalMinted.toString()} sub="ERC-721, serial numbered" />
          <Stat label="Stock backing" value={fmtUsd(m.backedCents)} sub="B20 held 1:1 in the vault" />
          <Stat label="Treasury fees" value={`${fmtUsdc(m.usdcFees)} USDC`} sub={`${m.feeBps / 100}% of every USDC mint`} />
          <Stat label="Dividends paid" value={fmtUsd(m.dividendsCents)} sub="Stock paid to cardholders" />
        </div>
      </section>

      <section className="container grid items-center gap-12 py-16 lg:grid-cols-2">
        <div>
          <h2 className="text-balance text-4xl font-bold tracking-[-0.04em] sm:text-5xl">The old way is a wire transfer.</h2>
          <p className="mt-5 max-w-[56ch] text-base leading-relaxed text-[var(--muted)]">
            No message. No collectible. No way to make it a gift. StockDrop keeps the stock and adds the social layer: a card with a serial, a message, and art that lives onchain.
          </p>
          <ul className="mt-8 space-y-4 text-sm">
            {[
              ["A real claim", "Every card is backed by the B20 in the vault, not a points balance."],
              ["A real gift", "Escrowed claim links expire in 30 days and return to the sender."],
              ["A real dividend", "The 1% fee buys the same stock and pays every cardholder."],
            ].map(([t, d]) => (
              <li key={t} className="flex gap-3">
                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[var(--blue)]" aria-hidden="true" />
                <span><strong className="font-semibold">{t}.</strong> <span className="text-[var(--muted)]">{d}</span></span>
              </li>
            ))}
          </ul>
        </div>
        <div className="card mx-auto w-full max-w-md p-6">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">
            <span>Transfer</span><span>0.05 TSLAc</span>
          </div>
          <div className="mt-6 rounded-xl border border-[var(--line)] bg-[var(--paper)] p-4">
            <div className="label">To</div>
            <div className="mono mt-1 break-all text-sm">0x7A19140F7d60b6eAdea93bD386F67cAA41F5696b</div>
          </div>
          <div className="mt-4 flex items-center justify-between">
            <span className="text-sm text-[var(--muted)]">No note. No collectible.</span>
            <span className="rotate-[-6deg] rounded-md border-2 border-[#c0263a] px-2 py-1 text-xs font-bold tracking-[0.12em] text-[#c0263a]">NO CARD</span>
          </div>
        </div>
      </section>

      <section className="border-y border-[var(--line)] bg-[var(--surface)]">
        <div className="container grid items-center gap-12 py-16 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="mx-auto w-full max-w-[300px]">
            <CardVisual src="/card9.png" alt="StockDrop card" />
          </div>
          <div>
            <h2 className="text-balance text-4xl font-bold tracking-[-0.04em] sm:text-5xl">A card that behaves like stock.</h2>
            <p className="mt-5 max-w-[56ch] text-base leading-relaxed text-[var(--muted)]">
              Mint with USDC at the Chainlink NAV, or deposit the stock itself. The card is an ERC-721 with the amount, the message, and the art encoded onchain.
            </p>
            <div className="mt-8 divide-y divide-[var(--line)] border-y border-[var(--line)]">
              {[
                ["01", "Mint", "Pay at NAV + 1%, or deposit the exact B20."],
                ["02", "Gift", "Move it into escrow with a secret. Send the link."],
                ["03", "Redeem", "Burn the card, receive the B20 and dividends."],
              ].map(([n, t, d]) => (
                <div key={n} className="grid grid-cols-[48px_1fr] gap-4 py-4">
                  <span className="mono text-xs text-[var(--blue)]">{n}</span>
                  <span><strong className="font-semibold">{t}.</strong> <span className="text-[var(--muted)]">{d}</span></span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="container py-16">
        <div className="relative overflow-hidden rounded-[28px] bg-[#0a0c10] p-8 text-white sm:p-12">
          <div className="pointer-events-none absolute inset-0 grid-paper opacity-[0.08]" aria-hidden="true" />
          <div className="relative grid gap-10 lg:grid-cols-[1.1fr_0.9fr]">
            <div>
              <div className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8fa3ff]">Fee-funded stock treasury</div>
              <h2 className="mt-3 text-4xl font-bold tracking-[-0.04em] sm:text-5xl">The fee buys the stock it pays out.</h2>
              <p className="mt-5 max-w-[54ch] text-base leading-relaxed text-[#b9c0d0]">
                Every USDC mint sends 1% into the treasury. The operator swaps it into the same tokenized stock, then pays every cardholder pro-rata. No points. No lockups.
              </p>
              <Link href="/treasury" className="btn btn-primary mt-7">Open the treasury <Arrow /></Link>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <div className="flex items-baseline justify-between">
                <span className="text-5xl font-bold tracking-[-0.05em]">1%</span>
                <span className="text-xs text-[#8fa3ff]">of every USDC mint</span>
              </div>
              <div className="mt-5 space-y-3 text-sm">
                {m.stocks.map((s) => (
                  <div key={s.stock.symbol} className="flex items-center justify-between border-b border-white/10 pb-2 last:border-0">
                    <span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full" style={{ background: s.stock.color }} aria-hidden="true" />{s.stock.symbol}</span>
                    <span className="mono text-[#b9c0d0]">{fmtShares(s.totalShares)} backed</span>
                  </div>
                ))}
              </div>
              <div className="mt-5 flex items-center justify-between text-xs text-[#8fa3ff]">
                <span>USDC fees waiting</span><span className="mono">{fmtUsdc(m.usdcFees)}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {m.cards.length > 0 ? (
        <section className="container pb-16">
          <div className="mb-8 flex items-end justify-between">
            <h2 className="text-3xl font-bold tracking-[-0.03em]">Cards in the wild</h2>
            <span className="text-xs text-[var(--muted)]">Live from Base Sepolia</span>
          </div>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {m.cards.slice(0, 4).map((c) => (
              <Link key={c.id} href={`/card/${c.id}`} className="group card overflow-hidden">
                <div className="aspect-[3/4] overflow-hidden bg-[#0a0c10]">
                  {c.image ? <img src={c.image} alt={`Card #${c.id}`} className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]" /> : null}
                </div>
                <div className="flex items-center justify-between p-3">
                  <div>
                    <div className="text-sm font-semibold">#{c.id} · {c.stock.symbol}</div>
                    <div className="text-[11px] text-[var(--muted)]">{c.escrowed ? "gifted" : short(c.owner)}</div>
                  </div>
                  <span className="mono text-xs text-[var(--muted)]">{fmtShares(c.shares)}</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <section className="container pb-20">
        <div className="card flex flex-col items-start justify-between gap-6 p-8 sm:flex-row sm:items-center sm:p-10">
          <div>
            <h2 className="text-2xl font-bold tracking-[-0.02em] sm:text-3xl">Your first card is 30 seconds away.</h2>
            <p className="mt-2 text-sm text-[var(--muted)]">No allowlist. Connect a wallet on Base Sepolia and make one.</p>
          </div>
          <Link href="/create" className="btn btn-primary btn-lg">Make a card <Arrow /></Link>
        </div>
      </section>

      <section className="container pb-20">
        <h2 className="text-2xl font-bold tracking-[-0.02em]">Questions</h2>
        <div className="mt-6 divide-y divide-[var(--line)] border-y border-[var(--line)]">
          {faq.map((f) => (
            <details key={f.q} className="group py-4">
              <summary className="flex cursor-pointer items-center justify-between text-base font-medium">
                {f.q}
                <span className="text-[var(--muted)] transition group-open:rotate-45" aria-hidden="true">+</span>
              </summary>
              <p className="mt-3 max-w-[70ch] text-sm leading-relaxed text-[var(--muted)]">{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </main>
  );
}
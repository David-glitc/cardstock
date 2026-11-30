import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCard } from "@/lib/indexer";
import { fmtShares, fmtUsd, short } from "@/lib/format";
import { CardActions } from "@/components/card-actions";
import { CardVisual } from "@/components/card-visual";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const card = await getCard(Number(id), true);
  if (!card) return { title: "Card not found" };
  return {
    title: `Card #${card.id} · ${card.stock.symbol}`,
    description: `${fmtShares(card.shares)} ${card.stock.symbol} on Base, fully backed and redeemable. ${card.escrowed ? "Gifted and waiting for a claim." : "Make it a gift."}`,
    alternates: { canonical: `/card/${card.id}` },
  };
}

export default async function CardPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ gift?: string }> }) {
  const { id } = await params;
  const { gift } = await searchParams;
  const card = await getCard(Number(id), true);
  if (!card) notFound();

  return (
    <main id="main" className="container py-10">
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-xs text-[var(--muted)]">
        <Link href="/" className="hover:text-[var(--ink)]">Home</Link><span aria-hidden="true">/</span><span>Card #{card.id}</span>
      </nav>
      <div className="grid gap-10 lg:grid-cols-[minmax(0,440px)_1fr] lg:items-start">
        <div>
          <CardVisual src={card.image || "/card9.png"} alt={`StockDrop card #${card.id}`} className="card overflow-hidden p-3" />
          <p className="mt-3 text-center text-[11px] text-[var(--muted)]">Rendered from the contract&apos;s onchain tokenURI.</p>
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="badge"><span className="h-1.5 w-1.5 rounded-full" style={{ background: card.stock.color }} aria-hidden="true" />{card.stock.symbol}</span>
            <span className="badge">{card.series}</span>
            <span className="badge">Base Sepolia</span>
            {card.escrowed ? <span className="badge border-[var(--blue)]/40 text-[var(--blue-dark)]">in escrow</span> : null}
          </div>
          <h1 className="mt-5 text-4xl font-bold tracking-[-0.04em] sm:text-5xl">Card #{card.id}</h1>
          <p className="mt-3 text-lg text-[var(--muted)]">“{card.message || "no message"}”</p>

          <dl className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ["Shares", fmtShares(card.shares)],
              ["Value", fmtUsd(card.valueCents)],
              ["Owner", card.escrowed ? "escrow" : short(card.owner)],
              ["Minted", new Date(card.mintedAt * 1000).toLocaleDateString("en-US", { month: "short", day: "numeric" })],
            ].map(([l, v]) => (
              <div key={l} className="card p-4">
                <dt className="label">{l}</dt>
                <dd className="mono mt-1 text-sm">{v}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-4 grid gap-3 lg:grid-cols-2">
            <CardActions id={card.id} owner={card.owner} escrowed={card.escrowed} shares={card.shares.toString()} symbol={card.stock.symbol} pending={card.pending.toString()} startGift={gift === "1"} />
            <div className="card p-5">
              <h2 className="label">Backing</h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
                This card is a claim on <span className="text-[var(--ink)]">{fmtShares(card.shares)} {card.stock.symbol}</span> held by the StockDrop vault. Redeem burns the card and returns the B20 plus any dividends. No voting rights are granted.
              </p>
              <dl className="mt-4 space-y-1.5 text-xs">
                <div className="flex justify-between"><dt className="text-[var(--muted)]">Stock contract</dt><dd className="mono">{short(card.stock.address)}</dd></div>
                <div className="flex justify-between"><dt className="text-[var(--muted)]">Pending dividend</dt><dd className="mono">{fmtShares(card.pending)} {card.stock.symbol}</dd></div>
                <div className="flex justify-between"><dt className="text-[var(--muted)]">Series</dt><dd>{card.series}</dd></div>
              </dl>
              {card.giftExpiry > 0 ? (
                <p className="mt-4 rounded-lg border border-[var(--line)] bg-[var(--paper)] p-3 text-xs text-[var(--muted)]">
                  Gifted by {short(card.giftFrom)} · expires {new Date(card.giftExpiry * 1000).toLocaleDateString()}
                </p>
              ) : null}
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/create" className="btn btn-secondary btn-sm">Make another</Link>
            <Link href="/treasury" className="btn btn-secondary btn-sm">Treasury</Link>
            <a className="btn btn-secondary btn-sm" href={`https://sepolia.basescan.org/token/${card.stock.address}?a=${card.owner}`} target="_blank" rel="noreferrer">BaseScan</a>
          </div>
        </div>
      </div>
    </main>
  );
}
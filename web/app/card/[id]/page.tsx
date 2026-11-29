import Link from "next/link";
import { notFound } from "next/navigation";
import { getCard } from "@/lib/indexer";
import { fmtShares, fmtUsd, short } from "@/lib/format";
import { CardActions } from "@/components/card-actions";

export const dynamic = "force-dynamic";

export default async function CardPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ gift?: string }> }) {
  const { id } = await params;
  const { gift } = await searchParams;
  const card = await getCard(Number(id), true);
  if (!card) notFound();

  return (
    <main className="mx-auto max-w-6xl px-5 py-10">
      <div className="mb-6 flex items-center gap-2 text-xs text-[#5e6579]">
        <Link href="/" className="hover:text-white">Home</Link><span>/</span><span>Card #{card.id}</span>
      </div>
      <div className="grid gap-10 lg:grid-cols-[minmax(0,420px)_1fr] lg:items-start">
        <div>
          {card.image ? (
            <img src={card.image} alt={`Cardstock card #${card.id}`} className="w-full rounded-[26px] border border-white/15 shadow-[0_40px_120px_-40px_rgba(47,107,255,0.55)]" />
          ) : (
            <div className="aspect-[3/4] w-full rounded-[26px] border border-white/15 bg-gradient-to-br from-[#2f6bff] to-[#0b0d12]" />
          )}
          <p className="mt-3 text-center text-[11px] text-[#5e6579]">Rendered from the contract&apos;s onchain tokenURI.</p>
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="pill"><span className="h-1.5 w-1.5 rounded-full" style={{ background: card.stock.color }} />{card.stock.symbol}</span>
            <span className="pill">{card.series}</span>
            <span className="pill">Base Sepolia</span>
            {card.escrowed && <span className="pill border-[#c8ff4d]/40 text-[#c8ff4d]">in escrow</span>}
          </div>
          <h1 className="mt-5 text-4xl font-semibold tracking-[-0.04em] sm:text-5xl">Card #{card.id}</h1>
          <p className="mt-3 text-lg text-[#a3a9b8]">“{card.message || "no message"}”</p>

          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { l: "Shares", v: fmtShares(card.shares) },
              { l: "Value", v: fmtUsd(card.valueCents) },
              { l: "Owner", v: card.escrowed ? "escrow" : short(card.owner) },
              { l: "Minted", v: new Date(card.mintedAt * 1000).toLocaleDateString("en-US", { month: "short", day: "numeric" }) },
            ].map((s) => (
              <div key={s.l} className="panel-flat p-4">
                <div className="label">{s.l}</div>
                <div className="mono mt-1 text-sm">{s.v}</div>
              </div>
            ))}
          </div>

          <div className="mt-4 grid gap-3 lg:grid-cols-2">
            <CardActions id={card.id} owner={card.owner} escrowed={card.escrowed} shares={card.shares.toString()} symbol={card.stock.symbol} pending={card.pending.toString()} startGift={gift === "1"} />
            <div className="panel p-5">
              <div className="label">Backing</div>
              <p className="mt-2 text-sm leading-relaxed text-[#a3a9b8]">
                This card is a claim on <span className="text-white">{fmtShares(card.shares)} {card.stock.symbol}</span> held by the Cardstock vault.
                Redeem burns the card and returns the B20 plus any dividends. No voting rights are granted.
              </p>
              <div className="mt-4 space-y-1.5 text-xs">
                <div className="flex justify-between"><span className="text-[#5e6579]">Stock contract</span><span className="mono">{short(card.stock.address)}</span></div>
                <div className="flex justify-between"><span className="text-[#5e6579]">Pending dividend</span><span className="mono">{fmtShares(card.pending)} {card.stock.symbol}</span></div>
                <div className="flex justify-between"><span className="text-[#5e6579]">Series</span><span>{card.series}</span></div>
              </div>
              {card.giftExpiry > 0 && (
                <div className="mt-4 rounded-lg border border-[#1d2230] bg-[#080a0f] p-3 text-xs text-[#8a90a2]">
                  Gifted by {short(card.giftFrom)} · expires {new Date(card.giftExpiry * 1000).toLocaleDateString()}
                </div>
              )}
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/create" className="btn btn-ghost btn-sm">Make another</Link>
            <Link href="/treasury" className="btn btn-ghost btn-sm">Treasury</Link>
            <a className="btn btn-ghost btn-sm" href={`https://sepolia.basescan.org/token/${card.stock.address}?a=${card.owner}`} target="_blank" rel="noreferrer">BaseScan</a>
          </div>
        </div>
      </div>
    </main>
  );
}
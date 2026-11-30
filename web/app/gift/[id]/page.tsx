import Link from "next/link";
import { notFound } from "next/navigation";
import { getCard } from "@/lib/indexer";
import { fmtShares } from "@/lib/format";
import { GiftClaim } from "@/components/gift-claim";
import { CardVisual } from "@/components/card-visual";

export const dynamic = "force-dynamic";

export default async function GiftPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const card = await getCard(Number(id), true);
  if (!card) notFound();

  return (
    <main id="main" className="container py-14">
      <div className="mb-8 text-center">
        <span className="badge mx-auto mb-5"><span className="dot" aria-hidden="true" /> A card is waiting</span>
        <h1 className="text-4xl font-bold tracking-[-0.04em] sm:text-5xl">Someone sent you stock.</h1>
        <p className="mt-3 text-sm text-[var(--muted)]">Card #{card.id} · {fmtShares(card.shares)} {card.stock.symbol}</p>
      </div>
      <div className="mx-auto mb-8 max-w-[260px]">
        <CardVisual src={card.image || "/card9.png"} alt={`Card #${card.id}`} className="card overflow-hidden p-2" />
      </div>
      <div className="mx-auto max-w-md">
        <GiftClaim id={card.id} escrowed={card.escrowed} owner={card.owner} />
        <Link href={`/card/${card.id}`} className="mt-4 block text-center text-xs text-[var(--muted)] hover:text-[var(--ink)]">View card details →</Link>
      </div>
    </main>
  );
}
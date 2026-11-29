import Link from "next/link";
import { notFound } from "next/navigation";
import { getCard } from "@/lib/indexer";
import { fmtShares } from "@/lib/format";
import { GiftClaim } from "@/components/gift-claim";

export const dynamic = "force-dynamic";

export default async function GiftPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const card = await getCard(Number(id), true);
  if (!card) notFound();

  return (
    <main className="mx-auto max-w-3xl px-5 py-16">
      <div className="mb-8 text-center">
        <div className="pill mx-auto mb-5"><span className="h-1.5 w-1.5 rounded-full bg-[#c8ff4d]" /> A card is waiting</div>
        <h1 className="text-4xl font-semibold tracking-[-0.04em] sm:text-5xl">Someone sent you stock.</h1>
        <p className="mt-3 text-sm text-[#8a90a2]">Card #{card.id} · {fmtShares(card.shares)} {card.stock.symbol}</p>
      </div>
      <div className="mx-auto mb-8 max-w-[260px]">
        {card.image ? (
          <img src={card.image} alt={`Card #${card.id}`} className="w-full rounded-[24px] border border-white/15" />
        ) : (
          <div className="aspect-[3/4] rounded-[24px] border border-white/15 bg-gradient-to-br from-[#2f6bff] to-[#0b0d12]" />
        )}
      </div>
      <div className="mx-auto max-w-md">
        <GiftClaim id={card.id} escrowed={card.escrowed} owner={card.owner} />
        <Link href={`/card/${card.id}`} className="mt-4 block text-center text-xs text-[#5e6579] hover:text-white">View card details →</Link>
      </div>
    </main>
  );
}
import type { Stock } from "@/lib/config";
import { fmtShares } from "@/lib/format";

export function CardPreview({
  stock,
  shares,
  message,
  serial,
  className = "",
}: {
  stock: Stock;
  shares: bigint;
  message: string;
  serial: number;
  className?: string;
}) {
  const series = serial <= 500 ? "GENESIS" : "SERIES 1";
  return (
    <div
      className={`relative aspect-[3/4] w-full overflow-hidden rounded-[24px] border border-white/15 bg-[#0b0d12] ${className}`}
      style={{ boxShadow: `0 40px 120px -40px ${stock.color}88` }}
    >
      <div
        className="absolute inset-0 opacity-25"
        style={{ background: `radial-gradient(120% 90% at 50% 35%, ${stock.color}, transparent 60%)` }}
      />
      <div className="absolute inset-3 rounded-[18px] border" style={{ borderColor: `${stock.color}66` }} />
      <div className="relative flex h-full flex-col justify-between p-6">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold tracking-[0.28em] text-white/90">STOCKDROP</span>
          <span className="text-[10px] font-semibold tracking-[0.18em]" style={{ color: stock.color }}>{series} #{serial}</span>
        </div>
        <div>
          <div className="text-[11px] font-semibold tracking-[0.2em] text-white/40">TOKENIZED STOCK</div>
          <div className="mt-1 text-5xl font-extrabold tracking-[-0.04em] text-white">{stock.symbol}</div>
          <div className="mono mt-2 text-lg" style={{ color: stock.color }}>{fmtShares(shares)} shares</div>
        </div>
        <div>
          <div className="text-[10px] font-semibold tracking-[0.2em] text-white/35">GIFT MESSAGE</div>
          <div className="mt-1 line-clamp-2 min-h-[44px] text-sm text-white/85">{message || "your message here"}</div>
          <div className="mt-4 border-t border-white/10 pt-3 text-[10px] leading-relaxed text-white/40">
            1:1 backed by {stock.symbol} on Base · redeem anytime
          </div>
        </div>
      </div>
    </div>
  );
}
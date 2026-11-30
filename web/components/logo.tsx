import Link from "next/link";

export function LogoMark({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <rect x="3" y="3" width="34" height="34" rx="10" fill="#0A0C10" />
      <rect x="10" y="9" width="20" height="24" rx="4" stroke="#fff" strokeWidth="2" />
      <path d="M13 16h14M13 21h9" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
      <circle cx="27.5" cy="27.5" r="5.5" fill="#0052FF" stroke="#0A0C10" strokeWidth="2" />
    </svg>
  );
}

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2.5" aria-label="StockDrop home">
      <LogoMark />
      <span className="text-[17px] font-bold tracking-[-0.03em]">StockDrop</span>
    </Link>
  );
}

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-3 ${className}`}>
      <LogoMark size={44} />
      <span className="text-[clamp(2rem,4vw,3.25rem)] font-bold leading-none tracking-[-0.045em]">StockDrop</span>
    </span>
  );
}
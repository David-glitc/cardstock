import Link from "next/link";

export default function NotFound() {
  return (
    <main id="main" className="container flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <span className="badge mb-5">404</span>
      <h1 className="text-4xl font-bold tracking-[-0.04em]">That card is not here.</h1>
      <p className="mt-3 text-sm text-[var(--muted)]">It may not exist yet, or it was redeemed.</p>
      <Link href="/create" className="btn btn-primary mt-6">Make a card</Link>
    </main>
  );
}
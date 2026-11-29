import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-5 text-center">
      <div className="pill mb-5">404</div>
      <h1 className="text-4xl font-semibold tracking-[-0.04em]">That card is not here.</h1>
      <p className="mt-3 text-sm text-[#8a90a2]">It may not exist yet, or it was redeemed.</p>
      <Link href="/create" className="btn btn-primary mt-6">Make a card →</Link>
    </main>
  );
}
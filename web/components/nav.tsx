"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useWallet } from "./wallet-provider";
import { Logo } from "./logo";
import { short } from "@/lib/format";

function WalletButton() {
  const { address, providers, connect, connectDemo, disconnect, connecting, error, demo, clearError } = useWallet();
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setOpen(false); clearError(); }
      if (e.key !== "Tab") return;
      const nodes = dialog.current?.querySelectorAll<HTMLElement>("button, a[href], input, select, textarea, [tabindex]:not([tabindex='-1'])");
      if (!nodes || nodes.length === 0) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("keydown", onKey); previous?.focus(); };
  }, [open, clearError]);

  if (address) {
    return (
      <button
        className="btn btn-secondary btn-sm"
        onClick={disconnect}
        aria-label={`Disconnect wallet ${short(address)}${demo ? " (demo wallet)" : ""}`}
      >
        <span className="dot" aria-hidden="true" />
        <span className="mono">{short(address)}</span>
      </button>
    );
  }

  return (
    <>
      <button className="btn btn-primary btn-sm" onClick={() => setOpen(true)}>Connect wallet</button>
      {open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(10,12,16,0.45)] p-4 backdrop-blur-sm" onClick={() => { setOpen(false); clearError(); }}>
          <div
            ref={dialog}
            role="dialog"
            aria-modal="true"
            aria-labelledby="wallet-title"
            className="card w-full max-w-md p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 id="wallet-title" className="text-xl font-semibold tracking-[-0.02em]">Connect a wallet</h2>
              <button ref={closeRef} className="btn btn-ghost btn-sm" onClick={() => { setOpen(false); clearError(); }} aria-label="Close dialog">Close</button>
            </div>
            <p className="mt-2 text-sm text-[var(--muted)]">Base Sepolia · testnet assets have no monetary value.</p>
            <div className="mt-5 grid gap-2">
              {providers.map((p, i) => (
                <button
                  key={i}
                  className="btn btn-secondary w-full justify-between"
                  disabled={connecting}
                  onClick={async () => { await connect(p.provider, p.name); setOpen(false); }}
                >
                  <span>{p.name}</span>
                  <span className="text-xs text-[var(--muted)]">Detected</span>
                </button>
              ))}
              {providers.length === 0 ? (
                <p className="rounded-xl border border-[var(--line)] bg-[var(--paper)] p-3 text-sm text-[var(--muted)]">
                  No injected wallet detected. Install Coinbase Wallet or MetaMask, or use the testnet demo wallet.
                </p>
              ) : null}
              {process.env.NEXT_PUBLIC_DEMO_KEY ? (
                <button
                  className="btn btn-primary w-full justify-between"
                  disabled={connecting}
                  onClick={async () => { await connectDemo(); setOpen(false); }}
                >
                  <span>Demo wallet</span>
                  <span className="text-xs opacity-80">testnet</span>
                </button>
              ) : null}
            </div>
            {error ? <p className="error mt-3" role="alert">{error}</p> : null}
            <p className="mt-4 text-xs leading-relaxed text-[var(--muted)]">Non-US only. Never enter a seed phrase on a website.</p>
          </div>
        </div>
      ) : null}
    </>
  );
}

export function Nav() {
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--line)] bg-[rgba(243,245,249,0.85)] backdrop-blur-xl">
      <div className="container flex h-16 items-center justify-between">
        <Logo />
        <nav aria-label="Primary" className="hidden items-center gap-7 text-sm text-[var(--muted)] md:flex">
          <Link className="hover:text-[var(--ink)]" href="/create">Create</Link>
          <Link className="hover:text-[var(--ink)]" href="/treasury">Treasury</Link>
          <Link className="hover:text-[var(--ink)]" href="/build">Build log</Link>
        </nav>
        <WalletButton />
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="mt-24 border-t border-[var(--line)] bg-[var(--surface)]">
      <div className="container grid gap-10 py-14 md:grid-cols-[1.5fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-[var(--muted)]">
            Giftable, fully backed tokenized-stock cards on Base. Built for the Stocks Maxxing Season.
          </p>
        </div>
        <nav aria-label="Product" className="text-sm">
          <h2 className="label">Product</h2>
          <Link className="mt-2 block text-[var(--muted)] hover:text-[var(--ink)]" href="/create">Create a card</Link>
          <Link className="mt-2 block text-[var(--muted)] hover:text-[var(--ink)]" href="/treasury">Treasury</Link>
          <Link className="mt-2 block text-[var(--muted)] hover:text-[var(--ink)]" href="/build">Build log</Link>
        </nav>
        <nav aria-label="Onchain" className="text-sm">
          <h2 className="label">Onchain</h2>
          <a className="mt-2 block text-[var(--muted)] hover:text-[var(--ink)]" href="https://sepolia.basescan.org/address/0x2641CB431D04A2Da62C9674D930d04b0580b0723" target="_blank" rel="noreferrer">Contract</a>
          <a className="mt-2 block text-[var(--muted)] hover:text-[var(--ink)]" href="https://base.org/stocksmaxxing" target="_blank" rel="noreferrer">Stocks Maxxing</a>
          <a className="mt-2 block text-[var(--muted)] hover:text-[var(--ink)]" href="https://docs.base.org/sdks/tokenized-stocks/overview" target="_blank" rel="noreferrer">Tokenized stocks API</a>
        </nav>
      </div>
      <div className="border-t border-[var(--line)] px-6 py-6 text-center text-xs leading-relaxed text-[var(--muted)]">
        Non-US only. A card is a claim on B20 held by the StockDrop vault, redeemable 1:1. No voting rights. Testnet demo; no monetary value. Nothing here is investment advice.
      </div>
    </footer>
  );
}
"use client";

import { useState } from "react";
import Link from "next/link";
import { useWallet } from "./wallet-provider";
import { short } from "@/lib/format";

export function WalletButton() {
  const { address, providers, connect, connectDemo, disconnect, connecting, error, demo, clearError } = useWallet();
  const [open, setOpen] = useState(false);

  if (address) {
    return (
      <button className="btn btn-ghost btn-sm" onClick={disconnect} title={demo ? "Demo wallet (testnet)" : "Disconnect"}>
        <span className="h-2 w-2 rounded-full bg-[#c8ff4d]" />
        <span className="mono">{short(address)}</span>
      </button>
    );
  }

  return (
    <>
      <button className="btn btn-primary btn-sm" onClick={() => setOpen(true)}>Connect wallet</button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={() => { setOpen(false); clearError(); }}>
          <div className="panel w-full max-w-sm p-5" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold">Connect a wallet</h3>
              <button className="text-sm text-[#8a90a2]" onClick={() => { setOpen(false); clearError(); }}>Close</button>
            </div>
            <div className="space-y-2">
              {providers.map((p, i) => (
                <button key={i} className="btn btn-ghost w-full justify-between" disabled={connecting} onClick={async () => { await connect(p.provider, p.name); setOpen(false); }}>
                  <span>{p.name}</span><span className="text-[#8a90a2]">Base Sepolia</span>
                </button>
              ))}
              {providers.length === 0 && <p className="text-sm text-[#8a90a2]">No injected wallet detected. Install Coinbase Wallet or MetaMask, or use the testnet demo wallet below.</p>}
              {process.env.NEXT_PUBLIC_DEMO_KEY && (
                <button className="btn btn-lime w-full justify-between" disabled={connecting} onClick={async () => { await connectDemo(); setOpen(false); }}>
                  <span>Demo wallet</span><span className="text-xs opacity-70">testnet</span>
                </button>
              )}
            </div>
            {error && <p className="mt-3 text-sm text-red-400">{error}</p>}
            <p className="mt-4 text-xs leading-relaxed text-[#8a90a2]">Non-US only. Base Sepolia testnet assets have no monetary value.</p>
          </div>
        </div>
      )}
    </>
  );
}

export function ConnectInline() {
  const { address, connectDemo } = useWallet();
  if (address) return null;
  return (
    <button className="btn btn-lime w-full" onClick={connectDemo} disabled={!process.env.NEXT_PUBLIC_DEMO_KEY}>
      Try with a demo wallet
    </button>
  );
}

export function Nav() {
  return (
    <header className="sticky top-0 z-40 border-b border-[#1d2230]/80 bg-[#06070a]/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#2f6bff] text-sm font-black text-white shadow-[0_0_30px_-6px_#2f6bff]">C</span>
          <span className="text-[15px] font-bold tracking-[-0.02em]">CARDSTOCK</span>
          <span className="pill ml-2 hidden sm:inline-flex">Base</span>
        </Link>
        <nav className="hidden items-center gap-6 text-sm text-[#a3a9b8] md:flex">
          <Link className="hover:text-white" href="/create">Create</Link>
          <Link className="hover:text-white" href="/treasury">Treasury</Link>
          <Link className="hover:text-white" href="/build">Build log</Link>
        </nav>
        <WalletButton />
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="mt-24 border-t border-[#1d2230]">
      <div className="mx-auto grid max-w-6xl gap-8 px-5 py-12 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="mb-3 flex items-center gap-2.5">
            <span className="grid h-7 w-7 place-items-center rounded-md bg-[#2f6bff] text-xs font-black text-white">C</span>
            <span className="text-sm font-bold tracking-[-0.02em]">CARDSTOCK</span>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-[#8a90a2]">Giftable, fully backed tokenized-stock cards on Base. Built for Stocks Maxxing Season.</p>
        </div>
        <div className="text-sm">
          <div className="label">Product</div>
          <Link className="block py-1 text-[#a3a9b8] hover:text-white" href="/create">Create a card</Link>
          <Link className="block py-1 text-[#a3a9b8] hover:text-white" href="/treasury">Treasury</Link>
          <Link className="block py-1 text-[#a3a9b8] hover:text-white" href="/build">Build log</Link>
        </div>
        <div className="text-sm">
          <div className="label">Onchain</div>
          <a className="block py-1 text-[#a3a9b8] hover:text-white" href="https://sepolia.basescan.org/address/0x2641CB431D04A2Da62C9674D930d04b0580b0723" target="_blank" rel="noreferrer">Contract</a>
          <a className="block py-1 text-[#a3a9b8] hover:text-white" href="https://base.org/stocksmaxxing" target="_blank" rel="noreferrer">Stocks Maxxing</a>
          <a className="block py-1 text-[#a3a9b8] hover:text-white" href="https://docs.base.org/sdks/tokenized-stocks/overview" target="_blank" rel="noreferrer">Tokenized stocks API</a>
        </div>
      </div>
      <div className="border-t border-[#1d2230] px-5 py-6 text-center text-xs leading-relaxed text-[#5e6579]">
        Non-US only. Cardstock is a non-custodial wrapper: a card is a claim on B20 held by the contract, redeemable 1:1. No voting rights. Testnet demo; no monetary value. Nothing here is investment advice.
      </div>
    </footer>
  );
}
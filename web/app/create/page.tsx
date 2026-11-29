"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CARDSTOCK, STOCKS, USDC } from "@/lib/config";
import { CARDSTOCK_ABI, ERC20_ABI } from "@/lib/abi";
import { publicClient } from "@/lib/client";
import { fmtShares, fmtUsdc } from "@/lib/format";
import { useWallet } from "@/components/wallet-provider";
import { CardPreview } from "@/components/card-preview";

type Pay = "usdc" | "stock";

export default function CreatePage() {
  const router = useRouter();
  const { address, write } = useWallet();
  const [stock, setStock] = useState(STOCKS[0]);
  const [usd, setUsd] = useState("50");
  const [message, setMessage] = useState("");
  const [pay, setPay] = useState<Pay>("usdc");
  const [quote, setQuote] = useState<{ notional: bigint; fee: bigint; usdcIn: bigint } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [minted, setMinted] = useState<number | null>(null);
  const [balances, setBalances] = useState<{ usdc: bigint; stock: bigint }>({ usdc: 0n, stock: 0n });

  const shares = useMemo(() => {
    const cents = Math.round(Number(usd || "0") * 100);
    if (!Number.isFinite(cents) || cents <= 0) return 0n;
    return (BigInt(cents) * 1_000_000n * 100_000_000n) / BigInt(stock.price);
  }, [usd, stock.price]);

  const nextSerial = minted ?? 0;

  useEffect(() => {
    let alive = true;
    if (shares <= 0n) { setQuote(null); return; }
    publicClient.readContract({ address: CARDSTOCK, abi: CARDSTOCK_ABI, functionName: "quoteMint", args: [stock.address, shares] })
      .then((q) => { if (alive) setQuote({ notional: q[0], fee: q[1], usdcIn: q[2] }); })
      .catch(() => { if (alive) setQuote(null); });
    return () => { alive = false; };
  }, [shares, stock.address]);

  useEffect(() => {
    let alive = true;
    if (!address) { setBalances({ usdc: 0n, stock: 0n }); return; }
    Promise.all([
      publicClient.readContract({ address: USDC, abi: ERC20_ABI, functionName: "balanceOf", args: [address] }),
      publicClient.readContract({ address: stock.address, abi: ERC20_ABI, functionName: "balanceOf", args: [address] }),
    ]).then(([u, s]) => { if (alive) setBalances({ usdc: u, stock: s }); }).catch(() => {});
    return () => { alive = false; };
  }, [address, stock.address]);

  async function ensureAllowance(token: `0x${string}`, amount: bigint) {
    if (!address) throw new Error("Connect a wallet first");
    const allowance = await publicClient.readContract({ address: token, abi: ERC20_ABI, functionName: "allowance", args: [address, CARDSTOCK] });
    if (allowance < amount) {
      const hash = await write({ address: token, abi: ERC20_ABI, functionName: "approve", args: [CARDSTOCK, amount] });
      await publicClient.waitForTransactionReceipt({ hash });
    }
  }

  async function mint() {
    setError(null);
    setBusy(true);
    try {
      if (!address) throw new Error("Connect a wallet first");
      if (shares <= 0n) throw new Error("Enter an amount above $1");
      const before = Number(await publicClient.readContract({ address: CARDSTOCK, abi: CARDSTOCK_ABI, functionName: "totalMinted" }));
      if (pay === "usdc") {
        if (!quote) throw new Error("Could not quote that amount");
        await ensureAllowance(USDC, quote.usdcIn);
        const hash = await write({ address: CARDSTOCK, abi: CARDSTOCK_ABI, functionName: "mintWithUsdc", args: [stock.address, shares, message.slice(0, 140)] });
        await publicClient.waitForTransactionReceipt({ hash });
      } else {
        await ensureAllowance(stock.address, shares);
        const hash = await write({ address: CARDSTOCK, abi: CARDSTOCK_ABI, functionName: "mintWithStock", args: [stock.address, shares, message.slice(0, 140)] });
        await publicClient.waitForTransactionReceipt({ hash });
      }
      const after = Number(await publicClient.readContract({ address: CARDSTOCK, abi: CARDSTOCK_ABI, functionName: "totalMinted" }));
      setMinted(after > before ? after : before + 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Mint failed");
    } finally {
      setBusy(false);
    }
  }

  if (minted) {
    return (
      <main className="mx-auto max-w-3xl px-5 py-20">
        <div className="panel p-8 text-center">
          <div className="mx-auto mb-6 h-2 w-2 rounded-full bg-[#c8ff4d] shadow-[0_0_20px_#c8ff4d]" />
          <h1 className="text-3xl font-semibold tracking-[-0.03em]">Card #{minted} is yours.</h1>
          <p className="mt-3 text-sm text-[#8a90a2]">It is onchain, backed 1:1, and redeemable anytime. Now give it to someone.</p>
          <div className="mx-auto mt-8 max-w-[280px]">
            <CardPreview stock={stock} shares={shares} message={message} serial={minted} />
          </div>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <button className="btn btn-primary" onClick={() => router.push(`/card/${minted}?gift=1`)}>Gift this card →</button>
            <Link className="btn btn-ghost" href={`/card/${minted}`}>View card</Link>
            <button className="btn btn-ghost" onClick={() => { setMinted(null); setMessage(""); }}>Make another</button>
          </div>
          <p className="mt-6 text-xs text-[#5e6579]">Card art is generated onchain by tokenURI. No Cardstock server required to render it.</p>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-5 py-12">
      <div className="mb-10">
        <div className="pill mb-4"><span className="h-1.5 w-1.5 rounded-full bg-[#c8ff4d]" /> Base Sepolia · testnet</div>
        <h1 className="text-4xl font-semibold tracking-[-0.04em] sm:text-5xl">Make a card.</h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#8a90a2]">
          Pick a tokenized stock, choose an amount, write a message. Pay in USDC at NAV + 1%, or deposit the stock itself.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_360px] lg:items-start">
        <div className="space-y-4">
          <div className="panel p-5 sm:p-6">
            <div className="label">1 · Stock</div>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {STOCKS.map((s) => (
                <button
                  key={s.symbol}
                  onClick={() => setStock(s)}
                  className={`rounded-xl border p-3 text-left transition ${stock.symbol === s.symbol ? "border-[#2f6bff] bg-[#2f6bff]/10" : "border-[#1d2230] bg-[#080a0f] hover:border-[#2a3142]"}`}
                >
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full" style={{ background: s.color }} />
                    <span className="text-sm font-semibold">{s.symbol}</span>
                  </div>
                  <div className="mt-1 truncate text-[10px] text-[#5e6579]">{s.name}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="panel p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <div className="label">2 · Amount</div>
              <div className="text-[11px] text-[#5e6579]">≈ {fmtShares(shares)} shares</div>
            </div>
            <div className="mt-3 flex gap-2">
              {["25", "50", "100"].map((v) => (
                <button key={v} onClick={() => setUsd(v)} className={`btn btn-sm ${usd === v ? "btn-primary" : "btn-ghost"}`}>${v}</button>
              ))}
              <div className="relative flex-1">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-[#5e6579]">$</span>
                <input className="input pl-7" value={usd} onChange={(e) => setUsd(e.target.value.replace(/[^0-9.]/g, ""))} inputMode="decimal" />
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between text-[11px] text-[#5e6579]">
              <span>Min $1 · max 1,000 shares per card</span>
              <span className="mono">{address ? `${fmtUsdc(balances.usdc)} USDC` : "wallet not connected"}</span>
            </div>
          </div>

          <div className="panel p-5 sm:p-6">
            <div className="label">3 · Message</div>
            <input className="input mt-3" maxLength={140} placeholder="gm. for you." value={message} onChange={(e) => setMessage(e.target.value)} />
            <div className="mt-2 text-right text-[11px] text-[#5e6579]">{message.length}/140</div>
          </div>

          <div className="panel p-5 sm:p-6">
            <div className="label">4 · Pay with</div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button onClick={() => setPay("usdc")} className={`rounded-xl border p-3 text-left ${pay === "usdc" ? "border-[#2f6bff] bg-[#2f6bff]/10" : "border-[#1d2230] bg-[#080a0f]"}`}>
                <div className="text-sm font-semibold">USDC</div>
                <div className="text-[11px] text-[#5e6579]">NAV + 1% fee</div>
              </button>
              <button onClick={() => setPay("stock")} className={`rounded-xl border p-3 text-left ${pay === "stock" ? "border-[#2f6bff] bg-[#2f6bff]/10" : "border-[#1d2230] bg-[#080a0f]"}`}>
                <div className="text-sm font-semibold">{stock.symbol}</div>
                <div className="text-[11px] text-[#5e6579]">deposit the stock</div>
              </button>
            </div>
            <div className="mt-4 rounded-xl border border-[#1d2230] bg-[#080a0f] p-4">
              {pay === "usdc" ? (
                quote ? (
                  <div className="space-y-1.5 text-sm">
                    <div className="flex justify-between"><span className="text-[#8a90a2]">Notional</span><span className="mono">{fmtUsdc(quote.notional / 100n)} USD</span></div>
                    <div className="flex justify-between"><span className="text-[#8a90a2]">Treasury fee (1%)</span><span className="mono">{fmtUsdc(quote.fee / 100n)} USD</span></div>
                    <div className="flex justify-between border-t border-[#1d2230] pt-1.5 font-semibold"><span>You pay</span><span className="mono">{fmtUsdc(quote.usdcIn)} USDC</span></div>
                  </div>
                ) : <div className="text-sm text-[#8a90a2]">Enter an amount to quote.</div>
              ) : (
                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between"><span className="text-[#8a90a2]">You deposit</span><span className="mono">{fmtShares(shares)} {stock.symbol}</span></div>
                  <div className="flex justify-between"><span className="text-[#8a90a2]">Fee</span><span className="mono">0</span></div>
                  <div className="flex justify-between border-t border-[#1d2230] pt-1.5 text-[#8a90a2]"><span>Balance</span><span className="mono">{address ? `${fmtShares(balances.stock)} ${stock.symbol}` : "—"}</span></div>
                </div>
              )}
            </div>
            {error && <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">{error}</div>}
            <button className="btn btn-primary mt-4 w-full" disabled={busy || shares <= 0n} onClick={mint}>
              {busy ? "Minting…" : `Mint card · ${fmtShares(shares)} ${stock.symbol}`}
            </button>
            {!address && <p className="mt-3 text-center text-xs text-[#5e6579]">Connect a wallet in the top right to mint.</p>}
          </div>
        </div>

        <div className="lg:sticky lg:top-24">
          <div className="mb-3 flex items-center justify-between">
            <span className="label mb-0">Live preview</span>
            <span className="text-[11px] text-[#5e6579]">#{nextSerial || "—"}</span>
          </div>
          <CardPreview stock={stock} shares={shares} message={message} serial={nextSerial || 1} />
          <div className="mt-4 space-y-2 text-[11px] leading-relaxed text-[#5e6579]">
            <p>· Card art is rendered from the contract&apos;s tokenURI.</p>
            <p>· Redeem returns the B20 plus any stock dividends.</p>
            <p>· Gifting moves the card into escrow until the secret is used.</p>
          </div>
        </div>
      </div>
    </main>
  );
}
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { STOCKDROP, STOCKS, USDC } from "@/lib/config";
import { STOCKDROP_ABI, ERC20_ABI } from "@/lib/abi";
import { publicClient } from "@/lib/client";
import { fmtShares, fmtUsdc } from "@/lib/format";
import { useWallet } from "@/components/wallet-provider";
import { CardVisual } from "@/components/card-visual";
import { Arrow, Button, Field, Spinner } from "@/components/ui";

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

  useEffect(() => {
    let alive = true;
    if (shares <= 0n) { setQuote(null); return; }
    publicClient.readContract({ address: STOCKDROP, abi: STOCKDROP_ABI, functionName: "quoteMint", args: [stock.address, shares] })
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
    const allowance = await publicClient.readContract({ address: token, abi: ERC20_ABI, functionName: "allowance", args: [address, STOCKDROP] });
    if (allowance < amount) {
      const hash = await write({ address: token, abi: ERC20_ABI, functionName: "approve", args: [STOCKDROP, amount] });
      await publicClient.waitForTransactionReceipt({ hash });
    }
  }

  async function mint() {
    setError(null);
    setBusy(true);
    try {
      if (!address) throw new Error("Connect a wallet first");
      if (shares <= 0n) throw new Error("Enter an amount above $1");
      const before = Number(await publicClient.readContract({ address: STOCKDROP, abi: STOCKDROP_ABI, functionName: "totalMinted" }));
      if (pay === "usdc") {
        if (!quote) throw new Error("Could not quote that amount");
        await ensureAllowance(USDC, quote.usdcIn);
        const hash = await write({ address: STOCKDROP, abi: STOCKDROP_ABI, functionName: "mintWithUsdc", args: [stock.address, shares, message.slice(0, 140)] });
        await publicClient.waitForTransactionReceipt({ hash });
      } else {
        await ensureAllowance(stock.address, shares);
        const hash = await write({ address: STOCKDROP, abi: STOCKDROP_ABI, functionName: "mintWithStock", args: [stock.address, shares, message.slice(0, 140)] });
        await publicClient.waitForTransactionReceipt({ hash });
      }
      const after = Number(await publicClient.readContract({ address: STOCKDROP, abi: STOCKDROP_ABI, functionName: "totalMinted" }));
      setMinted(after > before ? after : before + 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Mint failed");
    } finally {
      setBusy(false);
    }
  }

  if (minted) {
    return (
      <main id="main" className="container py-16">
        <div className="card mx-auto max-w-2xl p-8 text-center sm:p-12">
          <span className="mx-auto mb-6 block h-2.5 w-2.5 rounded-full bg-[var(--blue)]" aria-hidden="true" />
          <h1 className="text-3xl font-bold tracking-[-0.03em] sm:text-4xl">Card #{minted} is yours.</h1>
          <p className="mt-3 text-sm text-[var(--muted)]">Onchain, backed 1:1, and redeemable anytime. Now give it to someone.</p>
          <div className="mx-auto mt-8 max-w-[280px]">
            <CardVisual src="/card9.png" alt={`Card #${minted}`} />
          </div>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button onClick={() => router.push(`/card/${minted}?gift=1`)}>Gift this card <Arrow /></Button>
            <Link className="btn btn-secondary" href={`/card/${minted}`}>View card</Link>
            <Button variant="ghost" onClick={() => { setMinted(null); setMessage(""); }}>Make another</Button>
          </div>
          <p className="mt-6 text-xs text-[var(--muted)]">Card art is generated onchain by tokenURI. No StockDrop server required to render it.</p>
        </div>
      </main>
    );
  }

  return (
    <main id="main" className="container py-10 sm:py-14">
      <header className="mb-10 max-w-2xl">
        <h1 className="text-4xl font-bold tracking-[-0.04em] sm:text-5xl">Make a card.</h1>
        <p className="mt-3 text-base leading-relaxed text-[var(--muted)]">
          Pick a tokenized stock, choose an amount, write a message. Pay in USDC at NAV + 1%, or deposit the stock itself.
        </p>
      </header>

      <div className="grid gap-10 lg:grid-cols-[1fr_400px] lg:items-start">
        <div className="space-y-4">
          <fieldset className="card p-5 sm:p-6">
            <legend className="label">1 · Stock</legend>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {STOCKS.map((s) => (
                <button
                  key={s.symbol}
                  type="button"
                  aria-pressed={stock.symbol === s.symbol}
                  onClick={() => setStock(s)}
                  className={`rounded-xl border p-3 text-left transition ${stock.symbol === s.symbol ? "border-[var(--blue)] bg-[var(--blue-soft)]" : "border-[var(--line)] bg-[var(--paper)] hover:border-[#b9c2d0]"}`}
                >
                  <span className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full" style={{ background: s.color }} aria-hidden="true" />
                    <span className="text-sm font-semibold">{s.symbol}</span>
                  </span>
                  <span className="mt-1 block truncate text-[10px] text-[var(--muted)]">{s.name}</span>
                </button>
              ))}
            </div>
          </fieldset>

          <div className="card p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <label className="label" htmlFor="amount">2 · Amount</label>
              <span className="text-[11px] text-[var(--muted)]">≈ {fmtShares(shares)} shares</span>
            </div>
            <div className="mt-3 flex gap-2">
              {["25", "50", "100"].map((v) => (
                <Button key={v} variant={usd === v ? "primary" : "secondary"} size="sm" onClick={() => setUsd(v)}>${v}</Button>
              ))}
              <div className="relative flex-1">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-[var(--muted)]">$</span>
                <input id="amount" className="input pl-7" value={usd} onChange={(e) => setUsd(e.target.value.replace(/[^0-9.]/g, ""))} inputMode="decimal" aria-describedby="amount-hint" />
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between text-[11px] text-[var(--muted)]">
              <span id="amount-hint">Min $1 · max 1,000 shares per card</span>
              <span className="mono">{address ? `${fmtUsdc(balances.usdc)} USDC` : "wallet not connected"}</span>
            </div>
          </div>

          <div className="card p-5 sm:p-6">
            <Field label="3 · Message" hint={`${message.length}/140`} id="message">
              <input id="message" className="input" maxLength={140} placeholder="gm. for you." value={message} onChange={(e) => setMessage(e.target.value)} />
            </Field>
          </div>

          <div className="card p-5 sm:p-6">
            <fieldset>
              <legend className="label">4 · Pay with</legend>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {([
                  ["usdc", "USDC", "NAV + 1% fee"],
                  ["stock", stock.symbol, "deposit the stock"],
                ] as const).map(([v, t, d]) => (
                  <button
                    key={v}
                    type="button"
                    aria-pressed={pay === v}
                    onClick={() => setPay(v)}
                    className={`rounded-xl border p-3 text-left ${pay === v ? "border-[var(--blue)] bg-[var(--blue-soft)]" : "border-[var(--line)] bg-[var(--paper)]"}`}
                  >
                    <span className="block text-sm font-semibold">{t}</span>
                    <span className="block text-[11px] text-[var(--muted)]">{d}</span>
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="mt-4 rounded-xl border border-[var(--line)] bg-[var(--paper)] p-4" aria-live="polite">
              {pay === "usdc" ? (
                quote ? (
                  <dl className="space-y-1.5 text-sm">
                    <div className="flex justify-between"><dt className="text-[var(--muted)]">Notional</dt><dd className="mono">{fmtUsdc(quote.notional / 100n)} USD</dd></div>
                    <div className="flex justify-between"><dt className="text-[var(--muted)]">Treasury fee (1%)</dt><dd className="mono">{fmtUsdc(quote.fee / 100n)} USD</dd></div>
                    <div className="flex justify-between border-t border-[var(--line)] pt-1.5 font-semibold"><dt>You pay</dt><dd className="mono">{fmtUsdc(quote.usdcIn)} USDC</dd></div>
                  </dl>
                ) : <p className="text-sm text-[var(--muted)]">Enter an amount to quote.</p>
              ) : (
                <dl className="space-y-1.5 text-sm">
                  <div className="flex justify-between"><dt className="text-[var(--muted)]">You deposit</dt><dd className="mono">{fmtShares(shares)} {stock.symbol}</dd></div>
                  <div className="flex justify-between"><dt className="text-[var(--muted)]">Fee</dt><dd className="mono">0</dd></div>
                  <div className="flex justify-between border-t border-[var(--line)] pt-1.5 text-[var(--muted)]"><dt>Balance</dt><dd className="mono">{address ? `${fmtShares(balances.stock)} ${stock.symbol}` : "—"}</dd></div>
                </dl>
              )}
            </div>

            {error ? <p className="error mt-4" role="alert">{error}</p> : null}
            <Button className="mt-4 w-full" size="lg" disabled={busy || shares <= 0n} onClick={mint}>
              {busy ? <Spinner label="Minting" /> : `Mint card · ${fmtShares(shares)} ${stock.symbol}`}
            </Button>
            {!address ? <p className="mt-3 text-center text-xs text-[var(--muted)]">Connect a wallet in the top right to mint.</p> : null}
          </div>
        </div>

        <aside className="lg:sticky lg:top-24" aria-label="Live card preview">
          <div className="mb-3 flex items-center justify-between">
            <span className="label">Live preview</span>
            <span className="mono text-[11px] text-[var(--muted)]">#{minted ?? "—"}</span>
          </div>
          <CardVisual src="/card9.png" alt="Live card preview" className="card overflow-hidden p-3" />
          <ul className="mt-4 space-y-2 text-[11px] leading-relaxed text-[var(--muted)]">
            <li>· Card art is rendered from the contract&apos;s tokenURI.</li>
            <li>· Redeem returns the B20 plus any stock dividends.</li>
            <li>· Gifting moves the card into escrow until the secret is used.</li>
          </ul>
        </aside>
      </div>
    </main>
  );
}
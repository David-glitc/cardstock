"use client";

import { useState } from "react";
import { parseUnits } from "viem";
import { STOCKDROP, DEPLOYER, STOCKS } from "@/lib/config";
import { STOCKDROP_ABI } from "@/lib/abi";
import { publicClient } from "@/lib/client";
import { fmtUsdc } from "@/lib/format";
import { useWallet } from "./wallet-provider";
import { Arrow, Button, Spinner } from "./ui";

export function TreasuryActions({ usdcFees }: { usdcFees: string }) {
  const { address, write } = useWallet();
  const [stock, setStock] = useState(STOCKS[0]);
  const [amount, setAmount] = useState("10");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const isOperator = address?.toLowerCase() === DEPLOYER.toLowerCase();

  async function distribute() {
    setBusy(true);
    setError(null);
    setDone(null);
    try {
      const hash = await write({
        address: STOCKDROP,
        abi: STOCKDROP_ABI,
        functionName: "distribute",
        args: [stock.address, 500, parseUnits(amount || "0", 6), 0n],
      });
      await publicClient.waitForTransactionReceipt({ hash });
      setDone(`Swapped ${amount} USDC into ${stock.symbol} and distributed it to cardholders.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Distribute failed");
    } finally {
      setBusy(false);
    }
  }

  if (!isOperator) {
    return (
      <div className="card p-5">
        <h2 className="label">Operator</h2>
        <p className="mt-2 text-sm text-[var(--muted)]">Only the treasury operator can swap fees into stock. The demo wallet is the operator on testnet.</p>
      </div>
    );
  }

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between">
        <h2 className="label">Distribute fees</h2>
        <span className="badge">{fmtUsdc(BigInt(usdcFees))} USDC</span>
      </div>
      <fieldset className="mt-4">
        <legend className="label">Stock</legend>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {STOCKS.map((s) => (
            <button key={s.symbol} type="button" aria-pressed={stock.symbol === s.symbol} onClick={() => setStock(s)} className={`rounded-xl border p-3 text-left text-sm ${stock.symbol === s.symbol ? "border-[var(--blue)] bg-[var(--blue-soft)]" : "border-[var(--line)] bg-[var(--paper)]"}`}>
              {s.symbol}
            </button>
          ))}
        </div>
      </fieldset>
      <label className="label mt-4 block" htmlFor="swap-amount">USDC to swap</label>
      <input id="swap-amount" className="input mt-2" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))} inputMode="decimal" />
      <Button className="mt-3 w-full" disabled={busy} onClick={distribute}>{busy ? <Spinner label="Swapping" /> : <>Swap into {stock.symbol} &amp; distribute <Arrow /></>}</Button>
      {done ? <p className="mt-3 rounded-xl border border-[var(--blue)]/30 bg-[var(--blue-soft)] p-3 text-sm text-[var(--blue-dark)]" role="status">{done}</p> : null}
      {error ? <p className="error mt-3" role="alert">{error}</p> : null}
      <p className="mt-3 text-[11px] leading-relaxed text-[var(--muted)]">The swap is a keeper action. On Base mainnet this is an agent; on testnet it is the deployer.</p>
    </div>
  );
}
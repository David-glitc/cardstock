"use client";

import { useState } from "react";
import { parseUnits } from "viem";
import { CARDSTOCK, DEPLOYER, STOCKS } from "@/lib/config";
import { CARDSTOCK_ABI } from "@/lib/abi";
import { publicClient } from "@/lib/client";
import { fmtUsdc } from "@/lib/format";
import { useWallet } from "./wallet-provider";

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
        address: CARDSTOCK,
        abi: CARDSTOCK_ABI,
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
      <div className="panel p-5">
        <div className="label">Operator</div>
        <p className="mt-2 text-sm text-[#8a90a2]">Only the treasury operator can swap fees into stock. The demo wallet is the operator on testnet.</p>
      </div>
    );
  }

  return (
    <div className="panel p-5">
      <div className="flex items-center justify-between">
        <div className="label mb-0">Distribute fees</div>
        <span className="pill">{fmtUsdc(BigInt(usdcFees))} USDC</span>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2">
        {STOCKS.map((s) => (
          <button key={s.symbol} onClick={() => setStock(s)} className={`rounded-xl border p-3 text-left text-sm ${stock.symbol === s.symbol ? "border-[#2f6bff] bg-[#2f6bff]/10" : "border-[#1d2230] bg-[#080a0f]"}`}>
            {s.symbol}
          </button>
        ))}
      </div>
      <label className="label mt-4">USDC to swap</label>
      <input className="input" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))} inputMode="decimal" />
      <button className="btn btn-lime mt-3 w-full" disabled={busy} onClick={distribute}>{busy ? "Swapping…" : `Swap into ${stock.symbol} & distribute`}</button>
      {done && <div className="mt-3 rounded-xl border border-[#c8ff4d]/30 bg-[#c8ff4d]/5 p-3 text-sm text-[#c8ff4d]">{done}</div>}
      {error && <div className="mt-3 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">{error}</div>}
      <p className="mt-3 text-[11px] leading-relaxed text-[#5e6579]">The swap is a keeper action. On Base mainnet this is an agent; on testnet it is the deployer.</p>
    </div>
  );
}
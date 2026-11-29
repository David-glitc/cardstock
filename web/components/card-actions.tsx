"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { keccak256, toHex } from "viem";
import { publicClient } from "@/lib/client";
import { CARDSTOCK } from "@/lib/config";
import { CARDSTOCK_ABI } from "@/lib/abi";
import { fmtShares } from "@/lib/format";
import { useWallet } from "./wallet-provider";

type Props = {
  id: number;
  owner: string;
  escrowed: boolean;
  shares: string;
  symbol: string;
  pending: string;
  startGift: boolean;
};

export function CardActions({ id, owner, escrowed, shares, symbol, pending, startGift }: Props) {
  const router = useRouter();
  const { address, write } = useWallet();
  const [open, setOpen] = useState(startGift);
  const [secret, setSecret] = useState("");
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isOwner = address?.toLowerCase() === owner.toLowerCase();

  async function run(fn: () => Promise<unknown>) {
    setBusy(true);
    setError(null);
    try {
      await fn();
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Transaction failed");
    } finally {
      setBusy(false);
    }
  }

  if (escrowed) {
    return (
      <div className="panel p-5">
        <div className="label">Gifted</div>
        <p className="mt-2 text-sm text-[#a3a9b8]">This card is in escrow. The recipient needs the secret to claim it.</p>
        <a className="btn btn-primary mt-4 w-full" href={`/gift/${id}`}>Open claim page →</a>
      </div>
    );
  }

  return (
    <div className="panel p-5">
      <div className="flex items-center justify-between">
        <div className="label mb-0">Card actions</div>
        {isOwner && <span className="pill">you own this</span>}
      </div>

      {isOwner ? (
        <div className="mt-4 space-y-3">
          <button className="btn btn-primary w-full" onClick={() => setOpen((v) => !v)}>Gift this card</button>
          {open && (
            <div className="rounded-xl border border-[#1d2230] bg-[#080a0f] p-3">
              <label className="label">Secret (share it separately)</label>
              <input className="input" placeholder="pick a secret phrase" value={secret} onChange={(e) => { setSecret(e.target.value); setLink(""); }} />
              <button
                className="btn btn-lime btn-sm mt-2 w-full"
                disabled={busy || secret.length < 4}
                onClick={() => run(async () => {
                  const hash = await write({ address: CARDSTOCK, abi: CARDSTOCK_ABI, functionName: "gift", args: [BigInt(id), keccak256(toHex(secret))] });
                  const receipt = await publicClient.waitForTransactionReceipt({ hash });
                  if (receipt.status !== "success") throw new Error("Gift transaction reverted");
                  setLink(`${window.location.origin}/gift/${id}`);
                })}
              >{busy ? "Moving to escrow…" : "Put card in escrow"}</button>
              {link && (
                <div className="mt-3 rounded-lg border border-[#c8ff4d]/30 bg-[#c8ff4d]/5 p-3 text-xs">
                  <div className="font-semibold text-[#c8ff4d]">Claim link</div>
                  <div className="mono mt-1 break-all text-[#a3a9b8]">{link}</div>
                  <div className="mt-2 text-[#5e6579]">Send the secret separately. It expires in 30 days.</div>
                </div>
              )}
            </div>
          )}

          {pending !== "0" && (
            <button className="btn btn-ghost w-full" disabled={busy} onClick={() => run(async () => {
              await write({ address: CARDSTOCK, abi: CARDSTOCK_ABI, functionName: "claimDividend", args: [BigInt(id)] });
            })}>
              Claim {fmtShares(BigInt(pending))} {symbol} dividend
            </button>
          )}

          <button className="btn btn-ghost w-full" disabled={busy} onClick={() => {
            if (!window.confirm(`Redeem card #${id} for ${fmtShares(BigInt(shares))} ${symbol}? The card is burned.`)) return;
            void run(async () => {
              await write({ address: CARDSTOCK, abi: CARDSTOCK_ABI, functionName: "redeem", args: [BigInt(id)] });
            });
          }}>Redeem for {symbol}</button>
        </div>
      ) : (
        <p className="mt-3 text-sm text-[#8a90a2]">Connect the owner wallet to gift, redeem, or claim dividends.</p>
      )}

      {error && <div className="mt-3 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">{error}</div>}
    </div>
  );
}
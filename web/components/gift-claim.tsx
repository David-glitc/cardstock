"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CARDSTOCK } from "@/lib/config";
import { CARDSTOCK_ABI } from "@/lib/abi";
import { publicClient } from "@/lib/client";
import { useWallet } from "./wallet-provider";

export function GiftClaim({ id, escrowed, owner }: { id: number; escrowed: boolean; owner: string }) {
  const router = useRouter();
  const { address, write } = useWallet();
  const [secret, setSecret] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!escrowed) {
    return (
      <div className="panel p-6">
        <div className="label">Already claimed</div>
        <p className="mt-2 text-sm text-[#a3a9b8]">This card is held by <span className="mono text-white">{owner.slice(0, 6)}…{owner.slice(-4)}</span>.</p>
        <a className="btn btn-primary mt-5 w-full" href={`/card/${id}`}>View card →</a>
      </div>
    );
  }

  async function claim() {
    setBusy(true);
    setError(null);
    try {
      if (!address) throw new Error("Connect a wallet first");
      const hash = await write({ address: CARDSTOCK, abi: CARDSTOCK_ABI, functionName: "claimGift", args: [BigInt(id), secret] });
      await publicClient.waitForTransactionReceipt({ hash });
      router.push(`/card/${id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Claim failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="panel p-6">
      <div className="label">You have been gifted a card</div>
      <p className="mt-2 text-sm leading-relaxed text-[#a3a9b8]">Enter the secret phrase the sender gave you. The card moves to your wallet instantly.</p>
      <input className="input mt-4" placeholder="secret phrase" value={secret} onChange={(e) => setSecret(e.target.value)} />
      {error && <div className="mt-3 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">{error}</div>}
      <button className="btn btn-primary mt-4 w-full" disabled={busy || secret.length < 1} onClick={claim}>{busy ? "Claiming…" : "Claim card"}</button>
      {!address && <p className="mt-3 text-center text-xs text-[#5e6579]">Connect a wallet in the top right.</p>}
    </div>
  );
}
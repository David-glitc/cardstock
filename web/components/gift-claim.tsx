"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { STOCKDROP } from "@/lib/config";
import { STOCKDROP_ABI } from "@/lib/abi";
import { publicClient } from "@/lib/client";
import { useWallet } from "./wallet-provider";
import { Arrow, Button, Spinner } from "./ui";

export function GiftClaim({ id, escrowed, owner }: { id: number; escrowed: boolean; owner: string }) {
  const router = useRouter();
  const { address, write } = useWallet();
  const [secret, setSecret] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!escrowed) {
    return (
      <div className="card p-6">
        <h2 className="label">Already claimed</h2>
        <p className="mt-2 text-sm text-[var(--muted)]">This card is held by <span className="mono text-[var(--ink)]">{owner.slice(0, 6)}…{owner.slice(-4)}</span>.</p>
        <a className="btn btn-primary mt-5 w-full" href={`/card/${id}`}>View card <Arrow /></a>
      </div>
    );
  }

  async function claim() {
    setBusy(true);
    setError(null);
    try {
      if (!address) throw new Error("Connect a wallet first");
      const hash = await write({ address: STOCKDROP, abi: STOCKDROP_ABI, functionName: "claimGift", args: [BigInt(id), secret] });
      await publicClient.waitForTransactionReceipt({ hash });
      router.push(`/card/${id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Claim failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card p-6">
      <h2 className="label">You have been gifted a card</h2>
      <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">Enter the secret phrase the sender gave you. The card moves to your wallet instantly.</p>
      <label className="label mt-4 block" htmlFor="claim-secret">Secret phrase</label>
      <input id="claim-secret" className="input mt-2" placeholder="secret phrase" value={secret} onChange={(e) => setSecret(e.target.value)} autoComplete="off" aria-describedby={error ? "claim-error" : undefined} aria-invalid={error ? true : undefined} />
      {error ? <p id="claim-error" className="error mt-2" role="alert">{error}</p> : null}
      <Button className="mt-4 w-full" disabled={busy || secret.length < 1} onClick={claim}>{busy ? <Spinner label="Claiming" /> : <>Claim card <Arrow /></>}</Button>
      {!address ? <p className="mt-3 text-center text-xs text-[var(--muted)]">Connect a wallet in the top right.</p> : null}
    </div>
  );
}
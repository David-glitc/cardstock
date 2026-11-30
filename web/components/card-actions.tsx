"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { keccak256, toHex } from "viem";
import { STOCKDROP } from "@/lib/config";
import { STOCKDROP_ABI } from "@/lib/abi";
import { publicClient } from "@/lib/client";
import { fmtShares } from "@/lib/format";
import { useWallet } from "./wallet-provider";
import { Arrow, Button, Spinner } from "./ui";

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
      <div className="card p-5">
        <h2 className="label">Gifted</h2>
        <p className="mt-2 text-sm text-[var(--muted)]">This card is in escrow. The recipient needs the secret to claim it.</p>
        <a className="btn btn-primary mt-4 w-full" href={`/gift/${id}`}>Open claim page <Arrow /></a>
      </div>
    );
  }

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between">
        <h2 className="label">Card actions</h2>
        {isOwner ? <span className="badge">you own this</span> : null}
      </div>

      {isOwner ? (
        <div className="mt-4 space-y-3">
          <Button className="w-full" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-controls="gift-panel">Gift this card</Button>
          {open ? (
            <div id="gift-panel" className="rounded-xl border border-[var(--line)] bg-[var(--paper)] p-3">
              <label className="label" htmlFor="gift-secret">Secret (share it separately)</label>
              <input id="gift-secret" className="input mt-2" placeholder="pick a secret phrase" value={secret} onChange={(e) => { setSecret(e.target.value); setLink(""); }} autoComplete="off" />
              <Button
                className="mt-2 w-full"
                size="sm"
                disabled={busy || secret.length < 4}
                onClick={() => run(async () => {
                  const hash = await write({ address: STOCKDROP, abi: STOCKDROP_ABI, functionName: "gift", args: [BigInt(id), keccak256(toHex(secret))] });
                  const receipt = await publicClient.waitForTransactionReceipt({ hash });
                  if (receipt.status !== "success") throw new Error("Gift transaction reverted");
                  setLink(`${window.location.origin}/gift/${id}`);
                })}
              >
                {busy ? <Spinner label="Moving to escrow" /> : "Put card in escrow"}
              </Button>
              {link ? (
                <div className="mt-3 rounded-lg border border-[var(--blue)]/30 bg-[var(--blue-soft)] p-3 text-xs" role="status">
                  <div className="font-semibold text-[var(--blue-dark)]">Claim link</div>
                  <div className="mono mt-1 break-all text-[var(--ink)]">{link}</div>
                  <div className="mt-2 text-[var(--muted)]">Send the secret separately. It expires in 30 days.</div>
                </div>
              ) : null}
            </div>
          ) : null}

          {pending !== "0" ? (
            <Button variant="secondary" className="w-full" disabled={busy} onClick={() => run(async () => {
              await write({ address: STOCKDROP, abi: STOCKDROP_ABI, functionName: "claimDividend", args: [BigInt(id)] });
            })}>
              Claim {fmtShares(BigInt(pending))} {symbol} dividend
            </Button>
          ) : null}

          <Button variant="secondary" className="w-full" disabled={busy} onClick={() => {
            if (!window.confirm(`Redeem card #${id} for ${fmtShares(BigInt(shares))} ${symbol}? The card is burned.`)) return;
            void run(async () => {
              await write({ address: STOCKDROP, abi: STOCKDROP_ABI, functionName: "redeem", args: [BigInt(id)] });
            });
          }}>Redeem for {symbol}</Button>
        </div>
      ) : (
        <p className="mt-3 text-sm text-[var(--muted)]">Connect the owner wallet to gift, redeem, or claim dividends.</p>
      )}

      {error ? <p className="error mt-3" role="alert">{error}</p> : null}
    </div>
  );
}
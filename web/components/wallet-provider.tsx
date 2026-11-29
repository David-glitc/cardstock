"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { createWalletClient, custom, http, type Address, type Hex, type WalletClient } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { CHAIN } from "@/lib/chain";
import { RPC_URL } from "@/lib/config";

type Provider = {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
};

type WalletState = {
  address: Address | null;
  walletClient: WalletClient | null;
  providers: { name: string; provider: Provider }[];
  demo: boolean;
  connecting: boolean;
  error: string | null;
  connect: (provider: Provider, name: string) => Promise<void>;
  connectDemo: () => Promise<void>;
  disconnect: () => void;
  write: (args: unknown) => Promise<Hex>;
  clearError: () => void;
};

const Ctx = createContext<WalletState | null>(null);

const DEMO_KEY = process.env.NEXT_PUBLIC_DEMO_KEY as Hex | undefined;

export function WalletProvider({ children }: { children: ReactNode }) {
  const [address, setAddress] = useState<Address | null>(null);
  const [walletClient, setWalletClient] = useState<WalletClient | null>(null);
  const [providers, setProviders] = useState<{ name: string; provider: Provider }[]>([]);
  const [demo, setDemo] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const found = new Map<string, { name: string; provider: Provider }>();
    const announce = (event: Event) => {
      const detail = (event as CustomEvent).detail as { info: { uuid: string; name: string }; provider: Provider };
      if (!detail?.info?.uuid) return;
      found.set(detail.info.uuid, { name: detail.info.name, provider: detail.provider });
      setProviders([...found.values()]);
    };
    window.addEventListener("eip6963:announceProvider", announce);
    window.dispatchEvent(new Event("eip6963:requestProvider"));
    // EIP-6963 injected provider is not typed on Window; name the boundary before reading it.
    const win = window as unknown as { ethereum?: Provider };
    const injected = win.ethereum;
    if (injected) setProviders((p) => p.length ? p : [{ name: "Browser wallet", provider: injected }]);
    return () => window.removeEventListener("eip6963:announceProvider", announce);
  }, []);

  const connect = useCallback(async (provider: Provider, _name: string) => {
    setConnecting(true);
    try {
      const accounts = (await provider.request({ method: "eth_requestAccounts" })) as string[];
      const account = (accounts?.[0] ?? "") as Address;
      if (!account) throw new Error("No account returned");
      const chainIdHex = (await provider.request({ method: "eth_chainId" })) as string;
      if (parseInt(chainIdHex, 16) !== CHAIN.id) {
        await provider.request({
          method: "wallet_switchEthereumChain",
          params: [{ chainId: `0x${CHAIN.id.toString(16)}` }],
        });
      }
      const client = createWalletClient({ account, chain: CHAIN, transport: custom(provider) });
      setAddress(account);
      setWalletClient(client);
      setDemo(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Connection failed");
    } finally {
      setConnecting(false);
    }
  }, []);

  const connectDemo = useCallback(async () => {
    if (!DEMO_KEY) {
      setError("Demo wallet is not configured on this deployment.");
      return;
    }
    setConnecting(true);
    setError(null);
    try {
      const account = privateKeyToAccount(DEMO_KEY);
      const client = createWalletClient({ account, chain: CHAIN, transport: http(RPC_URL) });
      setAddress(account.address);
      setWalletClient(client);
      setDemo(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Demo wallet failed");
    } finally {
      setConnecting(false);
    }
  }, []);

  const disconnect = useCallback(() => {
    setAddress(null);
    setWalletClient(null);
    setDemo(false);
  }, []);

  const write = useCallback(async (args: unknown) => {
    if (!walletClient) throw new Error("Connect a wallet first");
    return (await walletClient.writeContract(args as never)) as Hex;
  }, [walletClient]);

  const value = useMemo<WalletState>(() => ({
    address, walletClient, providers, demo, connecting, error,
    connect, connectDemo, disconnect, write,
    clearError: () => setError(null),
  }), [address, walletClient, providers, demo, connecting, error, connect, connectDemo, disconnect, write]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useWallet() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useWallet must be used inside WalletProvider");
  return ctx;
}
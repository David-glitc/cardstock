import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { WalletProvider } from "@/components/wallet-provider";
import { Footer, Nav } from "@/components/nav";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist", display: "swap" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono", display: "swap" });

const base = "https://stockdrop-theta.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(base),
  title: {
    default: "StockDrop — gift a stock, keep the upside",
    template: "%s · StockDrop",
  },
  description:
    "Giftable, fully backed tokenized-stock cards on Base. Mint with USDC or the stock, gift with a claim link, redeem 1:1. A 1% fee buys more stock for cardholders.",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: base,
    siteName: "StockDrop",
    title: "StockDrop — gift a stock, keep the upside",
    description: "Fully backed tokenized-stock cards on Base. Gift in one tap. Redeem for the token anytime.",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "StockDrop — gift a stock, keep the upside" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "StockDrop — gift a stock, keep the upside",
    description: "Fully backed tokenized-stock cards on Base. Gift in one tap. Redeem anytime.",
    images: ["/og.png"],
  },
  robots: { index: true, follow: true },
  category: "finance",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geist.variable} ${mono.variable}`}>
      <body>
        <a className="skip-link" href="#main">Skip to content</a>
        <WalletProvider>
          <Nav />
          {children}
          <Footer />
        </WalletProvider>
      </body>
    </html>
  );
}
import type { Metadata } from "next";
import "./globals.css";
import { WalletProvider } from "@/components/wallet-provider";
import { Footer, Nav } from "@/components/nav";

export const metadata: Metadata = {
  title: "Cardstock — gift a stock, keep the upside",
  description: "Giftable, fully backed tokenized-stock cards on Base. Mint with USDC or stock, gift with a link, redeem 1:1. 1% of every mint buys more stock for cardholders.",
  openGraph: {
    title: "Cardstock — gift a stock, keep the upside",
    description: "Fully backed tokenized-stock cards on Base. Gift in one tap. Redeem for the token anytime.",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <WalletProvider>
          <Nav />
          {children}
          <Footer />
        </WalletProvider>
      </body>
    </html>
  );
}
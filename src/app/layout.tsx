import type { Metadata } from "next";
import "./globals.css";
import { Web3Provider } from "@/providers/Web3Provider";

export const metadata: Metadata = {
  title: "ImpactDex - Impact & Decision Markets",
  description: "Trade assets conditionally based on real-world events. Experience Impact Markets and Futarchy-powered Decision Markets for the next generation of prediction trading.",
  keywords: ["prediction markets", "impact markets", "decision markets", "futarchy", "conditional trading", "DeFi", "Base"],
  authors: [{ name: "ImpactDex" }],
  openGraph: {
    title: "ImpactDex - Impact & Decision Markets",
    description: "Trade assets conditionally based on real-world events. The next frontier of prediction markets.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <Web3Provider>
          {children}
        </Web3Provider>
      </body>
    </html>
  );
}

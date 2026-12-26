import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { Providers } from "@/components/Providers";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "DocSy — Know before you sign",
    template: "%s · DocSy",
  },
  description:
    "Citation-grounded Hybrid RAG for insurance policies, rental leases, and loan agreements. Spot hidden red flags, ask in plain language, and verify every answer on the highlighted PDF page.",
};

const apiOrigin = (process.env.NEXT_PUBLIC_API_URL || "https://docsy-api-production.up.railway.app")
  .replace(/\/+$/, "");

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme="dark"
      className={`${inter.variable} ${jakarta.variable} ${mono.variable}`}
    >
      <head>
        <link rel="preconnect" href={apiOrigin} crossOrigin="anonymous" />
        <link rel="dns-prefetch" href={apiOrigin} />
      </head>
      <body className="antialiased selection:bg-emerald-500/25 selection:text-[var(--text)]">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

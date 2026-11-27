import type { Metadata } from "next";
import { JetBrains_Mono, Literata } from "next/font/google";
import { getBook } from "@/content/book";
import { toNavTree } from "@/content/navTree";
import { SiteHeader } from "@/components/SiteHeader";
import "./globals.css";

// Self-hosted at build time: every reader gets the same fonts, so lessons cut into the same pages everywhere.
const bookSerif = Literata({ subsets: ["latin"], variable: "--font-book", display: "swap" });
const bookMono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-code", display: "swap" });

export const metadata: Metadata = {
  title: "pyfromzero — read and understand any Python code",
  description: "A free book that teaches you to read Python code, one idea at a time, in every setting.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const tree = toNavTree(getBook());
  return (
    <html lang="en" className={`${bookSerif.variable} ${bookMono.variable}`}>
      <body>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <SiteHeader tree={tree} />
        <main id="main" tabIndex={-1} className="desk">
          {children}
        </main>
      </body>
    </html>
  );
}

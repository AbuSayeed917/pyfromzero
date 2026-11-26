import type { Metadata } from "next";
import { getBook } from "@/content/book";
import { toNavTree } from "@/content/navTree";
import { DesktopSidebar } from "@/components/nav/Sidebar";
import { SiteHeader } from "@/components/SiteHeader";
import "./globals.css";

export const metadata: Metadata = {
  title: "pyfromzero — read and understand any Python code",
  description: "A free book that teaches you to read Python code, one idea at a time, in every setting.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const tree = toNavTree(getBook());
  return (
    <html lang="en">
      <body>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <SiteHeader tree={tree} />
        <div className="site-shell">
          <DesktopSidebar tree={tree} />
          <main id="main" tabIndex={-1}>
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}

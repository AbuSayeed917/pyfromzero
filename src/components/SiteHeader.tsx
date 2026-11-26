import Link from "next/link";
import type { NavPart } from "@/content/navTree";
import { MobileContentsButton } from "./nav/Sidebar";

type SiteHeaderProps = { tree: readonly NavPart[] };

export function SiteHeader({ tree }: SiteHeaderProps) {
  return (
    <header className="site-header">
      <Link href="/" className="site-title">
        pyfromzero
      </Link>
      <nav aria-label="Site" className="site-nav">
        <Link href="/contents">Contents</Link>
        <Link href="/glossary">Glossary</Link>
      </nav>
      <MobileContentsButton tree={tree} />
    </header>
  );
}

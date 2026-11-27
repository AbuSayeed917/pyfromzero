import Link from "next/link";
import type { NavPart } from "@/content/navTree";
import { ContentsDrawer } from "./nav/Sidebar";
import { SearchDialog } from "./search/SearchDialog";

type SiteHeaderProps = { tree: readonly NavPart[] };

export function SiteHeader({ tree }: SiteHeaderProps) {
  return (
    <header className="site-header">
      <Link href="/" className="site-title">
        pyfromzero
      </Link>
      <nav aria-label="Site" className="site-nav">
        <Link href="/glossary">Glossary</Link>
        <Link href="/library">My library</Link>
      </nav>
      <SearchDialog />
      <ContentsDrawer tree={tree} />
    </header>
  );
}

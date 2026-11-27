"use client";

import Link from "next/link";
import { useCallback, useRef } from "react";
import type { NavPart } from "@/content/navTree";
import { ContentsTree } from "./ContentsTree";

type SidebarProps = { tree: readonly NavPart[] };

export function ContentsDrawer({ tree }: SidebarProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const openDialog = useCallback(() => dialogRef.current?.showModal(), []);
  const closeDialog = useCallback(() => dialogRef.current?.close(), []);
  return (
    <>
      <button type="button" className="header-button" onClick={openDialog}>
        Contents
      </button>
      <dialog ref={dialogRef} aria-labelledby="mobile-contents-title" className="contents-dialog">
        <div className="contents-dialog-header">
          <h2 id="mobile-contents-title">Contents</h2>
          <button type="button" className="header-button" onClick={closeDialog}>
            Close
          </button>
        </div>
        <nav aria-label="Book pages" className="contents-dialog-links">
          <Link href="/contents" onClick={closeDialog}>
            All contents
          </Link>
          <Link href="/glossary" onClick={closeDialog}>
            Glossary
          </Link>
          <Link href="/library" onClick={closeDialog}>
            My library
          </Link>
        </nav>
        <ContentsTree tree={tree} onNavigate={closeDialog} />
      </dialog>
    </>
  );
}

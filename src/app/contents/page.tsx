import type { Metadata } from "next";
import { getBook } from "@/content/book";
import { toNavTree } from "@/content/navTree";
import { ContentsTree } from "@/components/nav/ContentsTree";

export const metadata: Metadata = { title: "Contents · pyfromzero" };

export default function ContentsPage() {
  return (
    <div className="page paper-sheet">
      <h1>Contents</h1>
      <p className="page-lead">Every lesson, in reading order. More lessons are added in batches of about ten.</p>
      <ContentsTree tree={toNavTree(getBook())} />
    </div>
  );
}

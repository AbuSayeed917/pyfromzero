import type { Metadata } from "next";
import Link from "next/link";
import { getBook } from "@/content/book";
import { buildGlossary } from "@/content/glossary";
import { termAnchorId } from "@/content/slugify";
import type { GlossaryEntry } from "@/content/types";

export const metadata: Metadata = { title: "Glossary · pyfromzero" };

function firstLetter(term: string): string {
  const letter = term.replace(/^[^a-zA-Z]+/, "").charAt(0).toUpperCase();
  return letter === "" ? "#" : letter;
}

function groupByLetter(entries: readonly GlossaryEntry[]): [string, GlossaryEntry[]][] {
  const groups = new Map<string, GlossaryEntry[]>();
  for (const entry of entries) {
    const letter = firstLetter(entry.term);
    groups.set(letter, [...(groups.get(letter) ?? []), entry]);
  }
  return [...groups.entries()].sort(([left], [right]) => left.localeCompare(right));
}

function lessonPath(lessonId: string): string {
  return `/${lessonId}`;
}

export default function GlossaryPage() {
  const book = getBook();
  const publishedBook = { ...book, lessons: book.lessons.filter((lesson) => !lesson.isFixture) };
  const groups = groupByLetter(buildGlossary(publishedBook));
  return (
    <div className="page paper-sheet">
      <h1>Glossary</h1>
      <p className="page-lead">Every term defined in the book, A–Z. Each links to the lesson that introduces it.</p>
      <nav aria-label="Jump to letter" className="letter-bar">
        {groups.map(([letter]) => (
          <a key={letter} href={`#letter-${letter}`}>
            {letter}
          </a>
        ))}
      </nav>
      {groups.map(([letter, entries]) => (
        <section key={letter} aria-labelledby={`letter-${letter}`}>
          <h2 id={`letter-${letter}`} className="letter-heading">
            {letter}
          </h2>
          <dl className="glossary-list">
            {entries.map((entry) => (
              <div key={entry.term} className="glossary-entry">
                <dt>
                  <Link href={`${lessonPath(entry.lessonId)}#${termAnchorId(entry.term)}`}>{entry.term}</Link>
                </dt>
                <dd>
                  {entry.definition} <span className="glossary-source">({entry.lessonTitle})</span>
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}

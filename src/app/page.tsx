import Link from "next/link";
import { getBook, getPublishedLessons } from "@/content/book";
import { ContinueReading } from "@/components/ContinueReading";

const LESSON_BLOCKS = [
  { name: "Terms introduced", detail: "every new word, defined precisely before it is used" },
  { name: "The code", detail: "one real Python example, with line numbers" },
  { name: "Line by line", detail: "a note for every line, so nothing is left unexplained" },
  { name: "Output", detail: "exactly what the code prints, verified by running it" },
  { name: "What to notice", detail: "the point of the lesson in a few sentences" },
];

export default function HomePage() {
  const lessons = getPublishedLessons(getBook()).map((lesson) => ({
    id: lesson.id,
    title: lesson.title,
    href: `/part-${lesson.part}/${lesson.slug}`,
  }));
  const firstLesson = lessons[0];
  return (
    <div className="home">
      <figure className="book-cover" aria-label="Book cover">
        <div className="book-cover-spine" aria-hidden="true" />
        <div className="book-cover-face">
          <p className="book-cover-kicker">A free book</p>
          <h1 id="cover-title">pyfromzero</h1>
          <p className="book-cover-subtitle">Read and understand any Python code</p>
          <div className="home-actions">
            {firstLesson && (
              <Link href={firstLesson.href} className="button-primary">
                Open the book
              </Link>
            )}
            <ContinueReading lessons={lessons} />
          </div>
        </div>
        <figcaption className="visually-hidden">Book cover</figcaption>
      </figure>
      <div className="page paper-sheet">
      <p>
        No exercises, no sign-up. You read. Each Part of the book follows one idea, starting with{" "}
        <code>print</code>, through every setting a programmer meets: short scripts, functions, classes, data
        structures, algorithms, APIs and back ends. Every term is defined the first time it appears, in the precise
        language programmers use, so you finish able to read code <em>and</em> talk about it.
      </p>
      <p>
        <strong>Who it is for:</strong> anyone. No programming experience is needed. Turn pages with ← → like a real book.
      </p>
      <h2>How every lesson works</h2>
      <ol className="home-blocks">
        {LESSON_BLOCKS.map((block) => (
          <li key={block.name}>
            <strong>{block.name}</strong>: {block.detail}
          </li>
        ))}
      </ol>
      <footer className="home-footer">
        <p>
          Open source on{" "}
          <a href="https://github.com/AbuSayeed917/pyfromzero" rel="noopener noreferrer">
            GitHub
          </a>
          . Code under the MIT licence; book text under CC BY-SA 4.0.
        </p>
      </footer>
      </div>
    </div>
  );
}

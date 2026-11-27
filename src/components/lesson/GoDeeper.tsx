import type { LessonLink } from "@/content/types";

type GoDeeperProps = { links: readonly LessonLink[] };

const KIND_LABELS: Record<LessonLink["kind"], string> = {
  docs: "Official documentation",
  reading: "Further reading",
};

export function GoDeeper({ links }: GoDeeperProps) {
  if (links.length === 0) return null;
  return (
    <section aria-labelledby="go-deeper" className="lesson-block go-deeper" data-flow-container>
      <h2 id="go-deeper">Go deeper</h2>
      <ul>
        {links.map((link) => (
          <li key={link.url}>
            <a href={link.url} target="_blank" rel="noopener noreferrer">
              {link.title}
            </a>{" "}
            <span className="muted">· {KIND_LABELS[link.kind]}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

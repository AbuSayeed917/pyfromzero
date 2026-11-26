import { termAnchorId } from "@/content/slugify";
import type { Term } from "@/content/types";

type TermsListProps = { terms: readonly Term[] };

export function TermsList({ terms }: TermsListProps) {
  if (terms.length === 0) return null;
  return (
    <section aria-labelledby="terms" className="lesson-block">
      <h2 id="terms">Terms introduced</h2>
      <dl className="terms-list">
        {terms.map((term) => (
          <div key={term.term} id={termAnchorId(term.term)} className="term">
            <dt>{term.term}</dt>
            <dd>{term.definition}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

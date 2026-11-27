import { termAnchorId } from "@/content/slugify";
import type { Term } from "@/content/types";
import { EditableBlock } from "@/components/reader/EditableBlock";

type TermsListProps = { terms: readonly Term[] };

export function TermsList({ terms }: TermsListProps) {
  if (terms.length === 0) return null;
  return (
    <section aria-labelledby="terms" className="lesson-block" data-flow-container>
      <h2 id="terms">Terms introduced</h2>
      <dl className="terms-list">
        {terms.map((term) => (
          <div key={term.term} id={termAnchorId(term.term)} className="term">
            <dt>{term.term}</dt>
            <dd>
              <EditableBlock blockId={termAnchorId(term.term)}>{term.definition}</EditableBlock>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

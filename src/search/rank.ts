export type SearchEntry = {
  lessonId: string;
  url: string;
  title: string;
  terms: readonly string[];
  headings: readonly string[];
};

const TITLE_WEIGHT = 3;
const TERM_WEIGHT = 2;
const HEADING_WEIGHT = 1;

function toQueryWords(query: string): string[] {
  return query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word !== "");
}

function scoreWord(entry: SearchEntry, word: string): number {
  const isInTitle = entry.title.toLowerCase().includes(word);
  const isInTerms = entry.terms.some((term) => term.toLowerCase().includes(word));
  const isInHeadings = entry.headings.some((heading) => heading.toLowerCase().includes(word));
  return (isInTitle ? TITLE_WEIGHT : 0) + (isInTerms ? TERM_WEIGHT : 0) + (isInHeadings ? HEADING_WEIGHT : 0);
}

export function rankSearchResults(entries: readonly SearchEntry[], query: string, limit = 20): SearchEntry[] {
  const words = toQueryWords(query);
  if (words.length === 0) return [];

  const scored = entries.flatMap((entry, bookOrder) => {
    const wordScores = words.map((word) => scoreWord(entry, word));
    const isEveryWordMatched = wordScores.every((score) => score > 0);
    if (!isEveryWordMatched) return [];
    return [{ entry, bookOrder, score: wordScores.reduce((total, score) => total + score, 0) }];
  });

  return scored
    .sort((left, right) => right.score - left.score || left.bookOrder - right.bookOrder)
    .slice(0, limit)
    .map(({ entry }) => entry);
}

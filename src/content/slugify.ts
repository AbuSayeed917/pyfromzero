export function toKebabCase(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function termAnchorId(term: string): string {
  return `term-${toKebabCase(term)}`;
}

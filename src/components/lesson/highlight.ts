import { codeToHtml } from "shiki";

export async function highlightPython(source: string): Promise<string> {
  // A trailing newline would otherwise render as an empty, numbered last line.
  const trimmedSource = source.replace(/\n+$/, "");
  return codeToHtml(trimmedSource, {
    lang: "python",
    themes: { dark: "github-dark", light: "github-light" },
    defaultColor: false,
    transformers: [
      {
        // Shiki separates line spans with "\n" text nodes; the lines are display:block, so those would render as blank rows.
        code(node) {
          node.children = node.children.filter((child) => !(child.type === "text" && child.value === "\n"));
        },
        line(node, line) {
          node.properties["data-line"] = line;
        },
      },
    ],
  });
}

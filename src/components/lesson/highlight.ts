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
        line(node, line) {
          node.properties["data-line"] = line;
        },
      },
    ],
  });
}

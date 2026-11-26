// Edited lesson text is stored as HTML and can arrive from an imported file, so only a small allow-list survives.
const ALLOWED_TAGS = new Set([
  "P", "BR", "STRONG", "EM", "B", "I", "CODE", "PRE", "UL", "OL", "LI", "A",
  "H2", "H3", "H4", "BLOCKQUOTE", "TABLE", "THEAD", "TBODY", "TR", "TH", "TD",
]);
const DROPPED_WITH_CONTENT = new Set(["SCRIPT", "STYLE", "IFRAME", "OBJECT", "EMBED", "TEMPLATE", "NOSCRIPT", "SVG", "MATH"]);
// Absolute http(s) links, or links inside this site ("/..."); "//host" and "/\\host" reach other sites, so they are excluded.
const SAFE_LINK = /^(https?:\/\/|\/(?![/\\]))/i;

function copyCleanChildren(source: Node, target: Node, outputDocument: Document): void {
  source.childNodes.forEach((child) => {
    if (child.nodeType === Node.TEXT_NODE) {
      target.appendChild(outputDocument.createTextNode(child.textContent ?? ""));
      return;
    }
    if (child.nodeType !== Node.ELEMENT_NODE) return;

    const element = child as Element;
    // SVG and MathML elements report lower-case tag names, so compare in one case.
    const tagName = element.tagName.toUpperCase();
    if (DROPPED_WITH_CONTENT.has(tagName)) return;
    if (!ALLOWED_TAGS.has(tagName)) {
      copyCleanChildren(element, target, outputDocument);
      return;
    }

    const cleanElement = outputDocument.createElement(element.tagName.toLowerCase());
    const href = element.getAttribute("href");
    if (tagName === "A" && href !== null && SAFE_LINK.test(href.trim())) {
      cleanElement.setAttribute("href", href.trim());
      cleanElement.setAttribute("rel", "noopener noreferrer");
    }
    copyCleanChildren(element, cleanElement, outputDocument);
    target.appendChild(cleanElement);
  });
}

export function sanitizeHtml(html: string): string {
  // DOMParser builds an inert document: scripts do not run and images do not load while parsing.
  const parsed = new DOMParser().parseFromString(`<body>${html}</body>`, "text/html");
  const outputDocument = document.implementation.createHTMLDocument("");
  const container = outputDocument.createElement("div");
  copyCleanChildren(parsed.body, container, outputDocument);
  return container.innerHTML;
}

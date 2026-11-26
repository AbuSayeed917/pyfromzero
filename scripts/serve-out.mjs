// Mimics GitHub Pages: the export is served under /pyfromzero, and "/x" resolves to "x.html".
import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const OUT_DIR = path.resolve("out");
const BASE_PATH = "/pyfromzero";
const PORT = 4173;

const CONTENT_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".woff2": "font/woff2",
};

function resolveFile(urlPath) {
  if (!urlPath.startsWith(BASE_PATH)) return null;
  const relative = decodeURIComponent(urlPath.slice(BASE_PATH.length)) || "/";
  const candidates = relative.endsWith("/")
    ? [path.join(OUT_DIR, relative, "index.html")]
    : [path.join(OUT_DIR, relative), path.join(OUT_DIR, `${relative}.html`), path.join(OUT_DIR, relative, "index.html")];
  return candidates.find((candidate) => candidate.startsWith(OUT_DIR) && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) ?? null;
}

const server = http.createServer((request, response) => {
  const urlPath = new URL(request.url ?? "/", "http://localhost").pathname;
  const filePath = resolveFile(urlPath);
  if (!filePath) {
    const notFoundPage = path.join(OUT_DIR, "404.html");
    response.writeHead(404, { "content-type": CONTENT_TYPES[".html"] });
    response.end(fs.existsSync(notFoundPage) ? fs.readFileSync(notFoundPage) : "Not found");
    return;
  }
  const contentType = CONTENT_TYPES[path.extname(filePath)] ?? "application/octet-stream";
  response.writeHead(200, { "content-type": contentType });
  fs.createReadStream(filePath).pipe(response);
});

server.listen(PORT, () => {
  console.log(`Serving ${OUT_DIR} at http://localhost:${PORT}${BASE_PATH}/`);
});

// Mimics GitHub Pages: the export is served under /pyfromzero; "/x" redirects to "/x/" when x/ is a folder, and "/x/" serves x/index.html.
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

function isFile(candidate) {
  return candidate.startsWith(OUT_DIR) && fs.existsSync(candidate) && fs.statSync(candidate).isFile();
}

function isFolder(candidate) {
  return candidate.startsWith(OUT_DIR) && fs.existsSync(candidate) && fs.statSync(candidate).isDirectory();
}

function resolveRequest(urlPath) {
  if (!urlPath.startsWith(BASE_PATH)) return { kind: "missing" };
  const relative = decodeURIComponent(urlPath.slice(BASE_PATH.length)) || "/";
  const target = path.join(OUT_DIR, relative);
  if (relative.endsWith("/")) {
    const indexFile = path.join(target, "index.html");
    return isFile(indexFile) ? { kind: "file", filePath: indexFile } : { kind: "missing" };
  }
  if (isFolder(target)) return { kind: "redirect", location: `${urlPath}/` };
  if (isFile(target)) return { kind: "file", filePath: target };
  const htmlFile = `${target}.html`;
  return isFile(htmlFile) ? { kind: "file", filePath: htmlFile } : { kind: "missing" };
}

const server = http.createServer((request, response) => {
  const urlPath = new URL(request.url ?? "/", "http://localhost").pathname;
  const resolution = resolveRequest(urlPath);
  if (resolution.kind === "redirect") {
    response.writeHead(301, { location: resolution.location });
    response.end();
    return;
  }
  if (resolution.kind === "missing") {
    const notFoundPage = path.join(OUT_DIR, "404.html");
    response.writeHead(404, { "content-type": CONTENT_TYPES[".html"] });
    response.end(fs.existsSync(notFoundPage) ? fs.readFileSync(notFoundPage) : "Not found");
    return;
  }
  const { filePath } = resolution;
  const contentType = CONTENT_TYPES[path.extname(filePath)] ?? "application/octet-stream";
  response.writeHead(200, { "content-type": contentType });
  fs.createReadStream(filePath).pipe(response);
});

server.listen(PORT, () => {
  console.log(`Serving ${OUT_DIR} at http://localhost:${PORT}${BASE_PATH}/`);
});

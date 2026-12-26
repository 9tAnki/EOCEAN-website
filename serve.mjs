import { createServer } from "node:http";
import { readFile } from "node:fs/promises";

const mime = {
  html: "text/html",
  css: "text/css",
  js: "text/javascript",
  webp: "image/webp",
  svg: "image/svg+xml",
};
const port = 43819;
createServer(async (req, res) => {
  const path = new URL(req.url, "http://localhost").pathname;
  const file = path === "/" ? "index.html" : path.slice(1);
  if (/^(index\.html|collection\.js|app\.js|site\.css|art\/[\w-]+\.(webp|svg))$/.test(file)) {
    try {
      const data = await readFile(new URL(file, import.meta.url));
      res.writeHead(200, { "Content-Type": mime[file.split(".").pop()], "Cache-Control": "no-store" });
      return res.end(data);
    } catch {
      /* missing file */
    }
  }
  res.writeHead(404).end("Not found");
}).listen(port, "127.0.0.1", () => console.log(`http://127.0.0.1:${port}/`));

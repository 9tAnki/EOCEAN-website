import { createHash } from "node:crypto";
import { copyFile, mkdir, readdir, readFile, writeFile } from "node:fs/promises";

const assets = (await readdir("art")).filter((name) => /\.(webp|svg)$/.test(name));
const code = ["site.css", "collection.js", "app.js"];
await mkdir("dist/art", { recursive: true });
for (const name of assets) await copyFile("art/" + name, "dist/art/" + name);

// The CDN caches scripts and styles longer than the HTML. Give each revision a distinct URL.
let html = await readFile("index.html", "utf8");
for (const file of code) {
  const data = await readFile(file);
  const version = createHash("sha256").update(data).digest("hex").slice(0, 12);
  html = html.replace(`"${file}"`, `"${file}?v=${version}"`);
  await writeFile("dist/" + file, data);
}
await writeFile("dist/index.html", html);
await copyFile("app-ads.txt", "dist/app-ads.txt");
await import("./privacy/build.mjs");
const policies = await readdir("dist/privacy");
console.log(`Built ${assets.length + code.length + policies.length + 2} files in dist/`);

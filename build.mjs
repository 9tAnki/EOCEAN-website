import { copyFile, mkdir, readdir } from "node:fs/promises";

const assets = (await readdir("art")).filter((name) => /\.(webp|svg)$/.test(name));
const files = ["index.html", "site.css", "collection.js", "app.js", ...assets.map((name) => "art/" + name)];
await mkdir("dist/art", { recursive: true });
for (const file of files) await copyFile(file, "dist/" + file);
console.log(`Built ${files.length} files in dist/`);

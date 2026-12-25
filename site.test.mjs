import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";

execFileSync(process.execPath, ["build.mjs"]);
const html = readFileSync("dist/index.html", "utf8");
const assets = new Set([...html.matchAll(/(?:href|src)="(art\/[^"]+)"/g)].map((match) => match[1]));

test("Only the two featured games have descriptions and platform information", () => {
  assert.equal(html.match(/<article\b/g).length, 2);
  for (const id of ["orange", "rock"]) {
    assert.ok(html.includes(`id="${id}"`));
    assert.ok(html.includes(`aria-controls="${id}"`));
    assert.ok(assets.has(`art/${id}.webp`));
    assert.ok(assets.has(`art/${id}-icon.webp`));
  }
  for (const text of ["小橘烤串", "深岩守望", "微信小游戏", "Google Play", "即将上架"])
    assert.ok(html.includes(text));
});

test("Each upcoming game has a title, one illustration and a status", () => {
  const covers = [...html.matchAll(/<li>([\s\S]+?)<\/li>/g)];
  assert.equal(covers.length, 7);
  for (const [, item] of covers) {
    assert.equal(item.match(/<img\b/g).length, 1);
    assert.match(item, /即将推出/);
    assert.match(item, /<h3\b/);
    assert.doesNotMatch(item, /<(?:p|a|button)\b/);
  }
});

test("The site is self-contained and displays contact information", () => {
  assert.doesNotMatch(html, /<(?:a|iframe)\b|(?:src|href)="(?:https?:|\/\/)|亿澳芯科技|mailto:/i);
  assert.match(html, /Anson/);
  assert.equal(html.match(/>\s*anson@eocean\.email\s*</g).length, 2);
  for (const attr of html.matchAll(/(?:aria-controls|aria-labelledby)="(.*?)"/g)) {
    assert.ok(html.includes('id="' + attr[1] + '"'));
  }
});

test("The production bundle includes exactly the referenced public files", () => {
  assert.deepEqual(readdirSync("dist").sort(), ["app.js", "art", "index.html", "site.css"]);
  assert.deepEqual(readdirSync("dist/art").sort(), [...assets].map((file) => file.slice(4)).sort());
  for (const path of [...assets, "app.js", "index.html", "site.css"]) {
    const data = readFileSync("dist/" + path);
    assert.deepEqual(data, readFileSync(path));
    if (path.endsWith(".webp")) assert.equal(data.toString("ascii", 8, 12), "WEBP");
    if (path.endsWith(".svg")) assert.match(data.toString(), /^<svg\b/);
  }
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { runInNewContext } from "node:vm";
import { createHash } from "node:crypto";

execFileSync(process.execPath, ["build.mjs"]);
const html = readFileSync("dist/index.html", "utf8");
const app = readFileSync("dist/app.js", "utf8");
const catalog = readFileSync("dist/collection.js", "utf8");
const { games, platforms, stages, playUrl } = runInNewContext(
  catalog + "\n;({games,platforms,stages,playUrl})",
  { URL },
);
const ids = Object.keys(games);
const featured = ids.filter((id) => games[id].shot);
const upcoming = ids.filter((id) => !games[id].shot);
const assets = new Set([...html.matchAll(/(?:href|src)="(art\/[^"]+)"/g)].map((match) => match[1]));
for (const id of ids) {
  assets.add("art/" + id + ".webp");
  if (games[id].shot) assets.add(games[id].shot.src);
}

function bilingual(pair) {
  assert.ok(Array.isArray(pair));
  assert.equal(pair.length, 2);
  for (const text of pair) assert.ok(typeof text === "string" && text.trim().length > 0);
}

test("Two featured games have local, annotated in-game photos", () => {
  assert.deepEqual(featured, ["orange", "rock"]);
  assert.equal(html.match(/<article\b/g).length, 2);
  for (const id of featured) {
    const { shot, reactions, releases } = games[id];
    assert.ok(html.includes('id="' + id + '"'));
    assert.ok(html.includes('aria-controls="' + id + '"'));
    assert.ok(assets.has("art/" + id + "-icon.webp"));
    assert.ok(assets.has("art/" + id + "-title.svg"));
    assert.ok(Object.keys(releases).length > 0);
    assert.equal(shot.src, "art/" + id + "-scene.webp");
    const image = readFileSync("dist/" + shot.src);
    // Verify the dimensions of the lossy WebP captures used for pin placement.
    assert.equal(image.toString("ascii", 12, 16), "VP8 ");
    assert.equal(image.readUInt16LE(26) & 0x3fff, shot.width);
    assert.equal(image.readUInt16LE(28) & 0x3fff, shot.height);
    bilingual(shot.caption);
    for (const response of reactions) bilingual(response);
    assert.equal(shot.notes.length, 3);
    for (const note of shot.notes) {
      assert.ok(note.x > 0 && note.x < 100 && note.y > 0 && note.y < 100);
      bilingual(note.label);
      bilingual(note.tip);
    }
  }
});

test("Eight upcoming games reuse a single cover and have bilingual titles", () => {
  assert.equal(upcoming.length, 8);
  for (const id of ids) bilingual(games[id].title);
  for (const id of upcoming) {
    const images = [...assets].filter(
      (file) => file.startsWith("art/" + id + "-") || file === "art/" + id + ".webp",
    );
    assert.deepEqual(images, ["art/" + id + ".webp"]);
    assert.ok(Object.values(games[id].releases).every((row) => row.stage !== "live"));
  }
  assert.match(html, /即将推出/);
  assert.match(app, /Coming soon/);
});

test("Each release refers to a known platform and has a valid status", () => {
  for (const [key, label] of Object.entries(platforms)) {
    bilingual(label);
    assert.ok(html.includes('id="' + key + '"'));
  }
  for (const game of Object.values(games)) {
    for (const [key, row] of Object.entries(game.releases)) {
      assert.ok(Object.hasOwn(platforms, key));
      bilingual(stages[row.stage]);
      if (row.details) bilingual(row.details);
      else assert.ok(key === "wx" && row.stage === "developing");
      assert.equal(Boolean(row.address), row.stage === "live");
    }
  }
});

test("Only the public TapTap Play community edition is live, not WeChat or Android", () => {
  const release = games.orange.releases;
  assert.equal(release.tap.stage, "live");
  assert.equal(release.tap.address, "https://play.taptap.com/p/5apcj5-ginger-s-skewer-shop");
  assert.equal(release.wx.stage, "submitted");
  assert.equal(release.android.stage, "preparing");
  assert.equal(release.douyin.stage, "preparing");
  assert.deepEqual(Object.keys(games.rock.releases), ["wx"]);
  assert.equal(games.rock.releases.wx.stage, "preview");
  assert.equal(games.pot.releases.tap.stage, "developing");
  assert.equal(
    Object.values(games)
      .flatMap((game) => Object.values(game.releases))
      .filter((row) => row.stage === "live").length,
    1,
  );
});

test("All label and control targets exist and UI IDs are unique", () => {
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(ids.length, new Set(ids).size);
  for (const attr of html.matchAll(/(?:aria-controls|aria-labelledby)="(.*?)"/g)) {
    assert.ok(ids.includes(attr[1]), attr[1]);
  }
  for (const id of [
    "guide",
    "toggle-pins",
    "greet",
    "album",
    "wishlist",
    "saved",
    "surprise",
    "platform-game",
    "menu-toggle",
    "intro",
  ])
    assert.ok(ids.includes(id), id);
  assert.match(
    html,
    /<script src="collection\.js\?v=\w+" defer><\/script>\s*<script src="app\.js\?v=\w+" defer><\/script>/,
  );
});

test("Every script and stylesheet URL identifies the contents currently deployed", () => {
  for (const file of ["site.css", "collection.js", "app.js"]) {
    const version = createHash("sha256")
      .update(readFileSync("dist/" + file))
      .digest("hex")
      .slice(0, 12);
    assert.ok(html.includes(`"${file}?v=${version}"`), file);
  }
  assert.equal(html.replace(/\?v=[a-f0-9]{12}/g, ""), readFileSync("index.html", "utf8"));
});

test("Only a live version with a public HTTPS address gets a direct link", () => {
  const live = games.orange.releases.tap;
  const rows = Object.values(games).flatMap((game) => Object.values(game.releases));
  assert.deepEqual(rows.map(playUrl).filter(Boolean), [live.address]);
  for (const stage of Object.keys(stages).filter((stage) => stage !== "live")) {
    assert.equal(playUrl({ ...live, stage }), null);
  }
  for (const address of [undefined, "", "not a URL", "http://example.org", "/game"]) {
    assert.equal(playUrl({ ...live, address }), null);
  }
  assert.doesNotMatch(
    app + catalog + html,
    /copy-address|复制作品地址|复制地址|Copy address|Paste the address/i,
  );
});

test("Assets stay local and the email contact remains available", () => {
  assert.doesNotMatch(
    html + app,
    /<(?:a|iframe)\b|(?:src|href)="(?:https?:|\/\/)|亿澳芯科技|mailto:|window\.open\(|location\.(?:href|assign|replace)/i,
  );
  assert.match(html, /Anson/);
  assert.equal(html.match(/>\s*anson@eocean\.email\s*</g).length, 2);
});

test("The production bundle includes exactly the referenced public files", () => {
  const sources = ["app.js", "collection.js", "index.html", "site.css", "app-ads.txt"];
  assert.deepEqual(readdirSync("dist").sort(), [...sources, "art", "privacy"].sort());
  assert.deepEqual(readdirSync("dist/privacy").sort(), [
    "deep-rock-watch.css", "deep-rock-watch.html", "language.js", "orange-skewers.html", "policy.css",
  ]);
  assert.deepEqual(readdirSync("dist/art").sort(), [...assets].map((file) => file.slice(4)).sort());
  for (const path of [...assets, ...sources]) {
    const data = readFileSync("dist/" + path);
    if (path !== "index.html") assert.deepEqual(data, readFileSync(path));
    if (path.endsWith(".webp")) assert.equal(data.toString("ascii", 8, 12), "WEBP");
    if (path.endsWith(".svg")) assert.match(data.toString(), /^<svg\b/);
  }
});

test("AdMob direct seller records survive the build unchanged", () => {
  const body = readFileSync("dist/app-ads.txt", "utf8");
  assert.equal(body, readFileSync("app-ads.txt", "utf8"));
  const entries = body.split(/\r?\n/).map(line => line.trim()).filter(line => line && !line.startsWith("#"));
  assert.ok(entries.some(line => /^google\.com,\s*pub-\d{16},\s*DIRECT,\s*f08c47fec0942fa0$/.test(line)));
  assert.equal(new Set(entries).size, entries.length);
  assert.doesNotMatch(body, /ca-app-pub-|<html|3940256099942544/);
});

test("Orange Skewers privacy policy includes all locales as static text with working anchors", () => {
  const policy = JSON.parse(readFileSync("privacy/orange-skewers.json", "utf8"));
  const page = readFileSync("dist/privacy/orange-skewers.html", "utf8");
  assert.match(policy.email, /^[^\s@]+@[^\s@]+\.[^\s@]+$/);
  assert.equal(Object.keys(policy.texts).length, 7);
  assert.equal(page.match(/<article /g).length, 7);
  assert.equal(page.split("mailto:" + policy.email).length, 8);
  for (const [lang, copy] of Object.entries(policy.texts)) {
    assert.ok(page.includes('id="' + lang + '" lang="' + lang + '"'));
    assert.ok(page.includes(copy.title));
    assert.ok(page.includes(copy.app));
    assert.equal(copy.sections.length, 6);
    assert.match(copy.sections[1].join(" "), /Google Drive/);
    assert.match(copy.sections[2].join(" "), /AdMob/);
    assert.match(copy.sections[2].join(" "), /UMP/);
    assert.ok(page.includes("https://developer.android.com/games/pgs/data-collection?hl=" + lang));
    assert.ok(copy.sections.flat().every(line => line.length));
  }
  for (const anchor of page.matchAll(/href="#([^"]+)"/g)) {
    assert.ok(page.includes('id="' + anchor[1] + '"'));
  }
  assert.doesNotMatch(page, /<iframe|<form|<script[^>]+https:|\[支持邮箱\]|\[日期\]|草稿/);
  for (const name of ["language.js", "policy.css"]) {
    const content = readFileSync("dist/privacy/" + name);
    assert.ok(page.includes(name + "?v=" + createHash("sha256").update(content).digest("hex").slice(0,12)));
  }
});

test("Deep Rock Watch publishes a complete privacy and deletion path in every supported language", () => {
  const doc = JSON.parse(readFileSync("privacy/deep-rock-watch.json", "utf8"));
  const site = readFileSync("dist/privacy/deep-rock-watch.html", "utf8");
  const expected = ["zh-CN", "zh-TW", "en", "fr", "ja", "ko", "es"];
  assert.deepEqual(Object.keys(doc.texts), expected);
  assert.equal(doc.package, "cn.eoceantech.deeprockwatch");
  assert.equal(doc.url, "https://www.eoceantech.cn/privacy/deep-rock-watch.html");
  assert.ok(site.includes('<link rel="canonical" href="' + doc.url + '">'));
  assert.ok(site.includes(doc.package) && site.includes(doc.developer));
  assert.match(site, /rock-icon\.webp/);
  assert.doesNotMatch(site, /orange-icon|skewers|小橘烤串|Ginger’s Grill|<iframe|<form|<script[^>]+https:|localhost/i);
  const ids = [...site.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
  assert.equal(ids.length, new Set(ids).size);
  for (const [, target] of site.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.includes(target));
  for (const [lang, copy] of Object.entries(doc.texts)) {
    const article = site.split('<article id="' + lang + '" lang="' + lang + '">')[1].split("</article>")[0];
    assert.equal(copy.sections.length, 8);
    assert.ok(article.includes(copy.title) && article.includes(copy.app) && article.includes(copy.date));
    for (const line of copy.sections.flat()) {
      assert.ok(line.length && article.includes(line.replaceAll("&", "&amp;")));
    }
    assert.ok(article.includes('href="#' + lang + '-s5">' + copy.quick));
    const erase = article.split('<section id="' + lang + '-s5">')[1].split("</section>")[0];
    assert.ok(erase.includes(copy.app) && erase.includes(copy.request) && erase.includes("OrangePaw Studio"));
    assert.ok(erase.includes("mailto:" + doc.email + "?subject=" + encodeURIComponent(copy.app + " - " + copy.request)));
    assert.ok(erase.includes("https://support.google.com/googleplay/answer/9130646?hl=" + lang));
    for (const term of ["AdMob", "UMP", "Google Drive", "HTTPS", "24", "13", "Vercel", "Cloudflare"]) {
      assert.ok(article.includes(term));
    }
  }
  assert.doesNotMatch(readFileSync("dist/privacy/language.js", "utf8"), /fetch\(|localStorage|document\.cookie|sendBeacon/);
  for (const name of ["language.js", "policy.css", "deep-rock-watch.css"]) {
    const digest = createHash("sha256").update(readFileSync("dist/privacy/" + name)).digest("hex").slice(0,12);
    assert.ok(site.includes(name + "?v=" + digest));
  }
});

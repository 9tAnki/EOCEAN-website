import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";

const esc = (s) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const root = new URL("../dist/privacy/", import.meta.url);
await mkdir(root, { recursive: true });
async function publish(name) {
  const data = await readFile(new URL(name, import.meta.url));
  await writeFile(new URL(name, root), data);
  return name + "?v=" + createHash("sha256").update(data).digest("hex").slice(0, 12);
}
const css = await publish("policy.css");
const script = await publish("language.js");
const rockCss = await publish("deep-rock-watch.css");

await buildPolicy("orange-skewers", "orange-icon.webp", "com.littleorange.skewers");
await buildPolicy("deep-rock-watch", "rock-icon.webp", "cn.eoceantech.deeprockwatch", rockCss);

async function buildPolicy(slug, icon, appId, extraCss = "") {
  const policy = JSON.parse(await readFile(new URL(`./${slug}.json`, import.meta.url), "utf8"));
  const { texts, email, url, developer, updated } = policy;
  const languages = Object.entries(texts);
  const zh = esc(texts["zh-CN"].app);
  const en = esc(texts.en.app);
  const theme = extraCss ? `\n  <link rel="stylesheet" href="${extraCss}">` : "";
  if (!url.endsWith("/privacy/" + slug + ".html") || (policy.package && appId !== policy.package)) {
    throw new Error("Inconsistent privacy policy metadata for " + slug);
  }
  const options = languages
    .map(([id, t]) => `<option value="${id}" lang="${id}">${esc(t.label)}</option>`)
    .join("");
  const fallback = languages
    .map(([id, t]) => `<a href="#${id}" lang="${id}">${esc(t.label)}</a>`)
    .join(" · ");
  const articles = languages
    .map(([id, t]) => {
      const menu = t.sections
        .map(([name], index) => `<a href="#${id}-s${index}">${esc(name)}</a>`)
        .join("");
      const shortcut = t.quick
        ? `<p class="quick"><a href="#${id}-s5">${esc(t.quick)}</a></p>`
        : "";
      // The CDN can make mailto links depend on its decoding script.
      const plainContact = t.request
        ? `<noscript><p>${esc(t.contact)} · ${esc(email.replace("@", " [at] "))}</p></noscript>`
        : "";
      const deletion = t.request
        ? `<p class="request"><a href="mailto:${esc(email)}?subject=${encodeURIComponent(t.app+" - "+t.request)}">${esc(t.request)}</a><span>${esc(email)}</span></p>` +
          plainContact + `<p><a href="https://support.google.com/googleplay/answer/9130646?hl=${id}">${esc(t.support)}</a></p>`
        : "";
      const body = t.sections
        .map(
          ([heading, ...lines], index) =>
            `<section id="${id}-s${index}"><h2>${esc(heading)}</h2>${lines.map((line) => `<p>${esc(line)}</p>`).join("")}${index === 5 ? deletion : ""}</section>`,
        )
        .join("\n");
      return `<article id="${id}" lang="${id}">
    <header>
      <img src="/art/${icon}" alt="" width="92" height="92">
      <div><p class="app">${esc(t.app)} <span>Android</span></p>
      <h1>${esc(t.title)}</h1>
      <time datetime="${updated}">${esc(t.date)}</time>${shortcut}</div>
    </header>
    <div class="reading">
      <nav aria-label="${esc(t.title)}">${menu}<a href="#${id}-contact">${esc(t.contact)}</a></nav>
      <div class="body">
        ${body}
        <section class="contact" id="${id}-contact">
          <h2>${esc(t.contact)}</h2><p><a href="mailto:${esc(email)}">${esc(email)}</a></p>${plainContact}
        </section>
        <section class="resources">
          <h2>${esc(t.more)}</h2>
          <ul>
          <li><a href="https://policies.google.com/privacy?hl=${id}">Google · ${esc(t.title)}</a></li>
          <li><a href="https://developers.google.com/admob/android/privacy/play-data-disclosure?hl=${id}">Google AdMob · Android SDK</a></li>
          <li><a href="https://developer.android.com/games/pgs/data-collection?hl=${id}">Google Play Games · Android SDK</a></li>
          <li><a href="https://policies.google.com/technologies/retention?hl=${id}">Google · Data retention</a></li>
          <li><a href="https://vercel.com/legal/privacy-policy">Vercel · ${esc(t.title)}</a></li>
          <li><a href="https://www.cloudflare.com/privacypolicy/">Cloudflare · ${esc(t.title)}</a></li>
          </ul>
        </section>
      </div>
    </div>
  </article>`;
    })
    .join("\n");
  const html = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="description" content="${esc(developer)} · ${zh} Android 版隐私政策 · ${en} Privacy Policy">
  <link rel="canonical" href="${esc(url)}">
  <link rel="icon" href="/art/${icon}">
  <title>${zh} · 隐私政策 | ${en} Privacy Policy</title>
  <link rel="stylesheet" href="${css}">${theme}
  <script src="${script}" defer></script>
</head>
<body>
  <div class="top"><div class="wrap">
    <a href="/" class="brand"><svg aria-hidden="true" viewBox="0 0 32 32" width="29" height="29" fill="currentColor"><ellipse cx="16" cy="21" rx="10" ry="7"/><ellipse cx="5" cy="13" rx="3.1" ry="4.4" transform="rotate(-24 5 13)"/><ellipse cx="12" cy="7.5" rx="3.3" ry="4.8"/><ellipse cx="20.5" cy="7.5" rx="3.3" ry="4.8"/><ellipse cx="27" cy="13" rx="3.1" ry="4.4" transform="rotate(24 27 13)"/></svg>${esc(developer)}</a>
    <select aria-label="Language · 语言" id="lang" hidden>${options}</select>
    </div>
  </div>
  <main class="wrap"><noscript><div class="translations">${fallback}</div></noscript>${articles}</main>
  <footer class="wrap">© 2026 ${esc(developer)} <span>${esc(appId)}</span></footer>
</body>
</html>\n`;
  await writeFile(new URL(slug + ".html", root), html);
}

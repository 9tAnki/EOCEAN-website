const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const root = document.documentElement;
const hero = $("#featured");
const featured = Object.keys(games).filter((id) => games[id].shot);
const upcoming = Object.keys(games).filter((id) => !games[id].shot);
const shelf = $("#shelf");
const picker = $("#platform-game");
const guide = $("#guide");
const album = $("#album");
const saved = $("#saved");
const nav = $("#nav");
const menu = $("#menu-toggle");
const check = $(".check-platform");
let current = featured[0];
let noteIndex = 0;
let posterIndex = -1;
let lang = 0;
let persistent = true;

function loadPreference(key, fallback) {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}
function savePreference(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}
const favorites = new Set(
  loadPreference("eocean-wishlist", "")
    .split(",")
    .filter((id) => upcoming.includes(id)),
);
const tr = (zh, en) => (lang ? en : zh);
const titleOf = (id) => games[id].title[lang];
const icon = (id) => `<svg aria-hidden="true"><use href="#${id}"/></svg>`;
const art = (id) => `art/${id}.webp`;
const thumbnail = (id) => (featured.includes(id) ? `art/${id}-icon.webp` : art(id));
const roll = (index, total) => (index + total) % total;
const motion = () => (reduced.matches ? "instant" : "smooth");

// Keep the same behavior for mouse users, touch swipes and keyboard controls.
function enableSwipe(area, move) {
  let start;
  area.addEventListener(
    "touchstart",
    (e) => {
      start = e.touches.length === 1 ? e.touches[0] : null;
    },
    { passive: true },
  );
  area.addEventListener("touchcancel", () => {
    start = null;
  });
  area.addEventListener(
    "touchend",
    (e) => {
      if (!start) return;
      const dx = e.changedTouches[0].clientX - start.clientX;
      const dy = e.changedTouches[0].clientY - start.clientY;
      start = null;
      if (Math.abs(dx) > Math.max(42, Math.abs(dy) * 1.45)) move(dx < 0 ? 1 : -1);
    },
    { passive: true },
  );
}

function arrowKeys(area, move) {
  area.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    move(e.key === "ArrowRight" ? 1 : -1);
  });
}

function burst(container, symbol) {
  if (reduced.matches || !container.animate) return;
  for (let i = 0; i < 8; i++) {
    const piece = document.createElement("i");
    piece.className = "confetti";
    piece.setAttribute("aria-hidden", "true");
    piece.textContent = i % 2 ? symbol : "✦";
    container.append(piece);
    const angle = (i * Math.PI) / 4;
    const dx = Math.cos(angle) * (38 + Math.random() * 42);
    const dy = Math.sin(angle) * (26 + Math.random() * 28);
    const fly = piece.animate(
      [
        { opacity: 0, transform: "translate(-50%, -50%) scale(.3)" },
        { opacity: 1, offset: 0.24 },
        { transform: `translate(${dx}px,${dy - 48}px) rotate(${dx / 2}deg)`, opacity: 1, offset: 0.64 },
        { transform: `translate(${dx * 1.3}px,${dy + 8}px) rotate(${dx}deg) scale(.4)`, opacity: 0 },
      ],
      { duration: 630 + i * 30, easing: "ease-out" },
    );
    fly.onfinish = () => piece.remove();
  }
}

const greeting = $("#greet");
const bubble = $(".speech");
let reaction = 0;
let bubbleTimer;
greeting.addEventListener("click", () => {
  const choices = games[current].reactions;
  bubble.textContent = choices[reaction++ % choices.length][lang];
  greeting.classList.add("talking");
  burst(greeting, current === "rock" ? "◆" : "♥");
  clearTimeout(bubbleTimer);
  bubbleTimer = setTimeout(() => {
    greeting.classList.remove("talking");
    bubble.textContent = "";
  }, 2200);
});

function createPlayLink(id, key, featured = false) {
  const url = playUrl(games[id].releases[key]);
  if (!url) return null;
  const platform = platforms[key][lang];
  const label = featured ? tr(`前往 ${platform}`, `Open ${platform}`) : tr("立即游玩", "Play now");
  const link = document.createElement("a");
  link.className = "play-link";
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.setAttribute(
    "aria-label",
    tr(`${label} · 《${titleOf(id)}》（新标签页打开）`, `${label} · ${titleOf(id)} (opens in a new tab)`),
  );
  link.innerHTML = (featured ? icon(key) : "") + label + icon("external");
  return link;
}

function showFeature(id) {
  current = id;
  const game = games[id];
  hero.dataset.game = id;
  guide.dataset.game = id;
  greeting.classList.remove("talking");
  bubble.textContent = "";
  bubble.dataset.hint = id === "rock" ? tr("一起挖矿？", "Let's dig!") : tr("来一串？", "Hungry?");
  reaction = 0;
  greeting.setAttribute(
    "aria-label",
    id === "rock" ? tr("和矿工打招呼", "Greet the miner") : tr("和小橘打招呼", "Say hi to Ginger"),
  );
  $$(".game").forEach((button, i) => {
    const article = button.getAttribute("aria-controls");
    const selected = id === article;
    button.setAttribute("aria-pressed", String(selected));
    document.getElementById(article).hidden = !selected;
    $$(".painting")[i].classList.toggle("current", selected);
  });
  const [key, release] = Object.entries(game.releases)[0];
  const status = $(".main-status");
  const link = createPlayLink(id, key, true);
  if (link) status.replaceChildren(link);
  else
    status.innerHTML = `${icon(key)}<b>${platforms[key][lang]}</b><span class="stage ${release.stage}">${stages[release.stage][lang]}</span>`;
  const shot = $(".peek img");
  shot.src = game.shot.src;
  $(".peek").setAttribute("aria-label", tr("查看", "See ") + titleOf(id) + tr("实机画面", " in action"));
  renderPlatforms(id);
}
function cycleGame(delta, focus = false) {
  const index = roll(featured.indexOf(current) + delta, featured.length);
  showFeature(featured[index]);
  if (focus) $$(".game")[index].focus({ preventScroll: true });
}
$$(".game").forEach((button) =>
  button.addEventListener("click", () => showFeature(button.getAttribute("aria-controls"))),
);
enableSwipe(hero, (delta) => cycleGame(delta));
arrowKeys($(".chooser"), (delta) => cycleGame(delta, true));

function goTo(name) {
  $("dialog[open]")?.close();
  setMenu(false);
  document.getElementById(name).scrollIntoView({ block: "start", behavior: motion() });
}
function jumpToPlatforms(id) {
  renderPlatforms(id);
  goTo("platforms");
  picker.focus({ preventScroll: true });
}
check.addEventListener("click", () => jumpToPlatforms(current));

function renderPlatforms(id) {
  picker.value = id;
  const game = games[id];
  $(".game-picker img").src = thumbnail(id);
  const pic = $(".board-picture img");
  pic.src = art(id);
  pic.dataset.art = id;
  const list = $(".release-list");
  list.replaceChildren();
  for (const [key, row] of Object.entries(game.releases)) {
    const li = document.createElement("li");
    li.innerHTML = `<div class="platform-icon">${icon(key)}</div><div class="progress-text">
   <h3>${platforms[key][lang]} <span class="stage ${row.stage}">${stages[row.stage][lang]}</span></h3>
   <p>${row.details?.[lang] ?? tr("微信小游戏版正在制作，开放时间待定。", "The WeChat version is in development. No release date yet.")}</p>
   </div>`;
    const link = createPlayLink(id, key);
    if (link) li.append(link);
    list.append(li);
  }
  const unknown = Object.keys(platforms).filter((key) => !(key in game.releases));
  const note = $(".unknown");
  note.hidden = unknown.length === 0;
  if (unknown.length === Object.keys(platforms).length) {
    note.textContent = tr(
      "这款游戏的上架平台和时间暂未公布。",
      "Platforms and release dates have not been announced for this game yet.",
    );
  } else {
    const names = unknown.map((key) => platforms[key][lang]).join(tr("、", ", "));
    note.textContent = tr(names + " 暂无上架消息。", "No release announced for " + names + ".");
  }
}
picker.addEventListener("change", () => renderPlatforms(picker.value));
$(".board-prev").addEventListener("click", () => cyclePlatform(-1));
$(".board-next").addEventListener("click", () => cyclePlatform(1));
function cyclePlatform(delta) {
  const ids = Object.keys(games);
  renderPlatforms(ids[roll(ids.indexOf(picker.value) + delta, ids.length)]);
}
enableSwipe($(".board-picture"), cyclePlatform);

// Real screenshots are annotated without running or embedding the game.
function showPins(show) {
  $(".pins").hidden = !show;
  $("#toggle-pins").textContent = show ? tr("隐藏标注", "Hide pins") : tr("显示标注", "Show pins");
}
$("#toggle-pins").addEventListener("click", () => showPins($(".pins").hidden));
function setNote(index, focus = false) {
  showPins(true);
  const notes = games[current].shot.notes;
  noteIndex = roll(index, notes.length);
  const item = notes[noteIndex];
  $(".tip h3").textContent = item.label[lang];
  $(".tip p").textContent = item.tip[lang];
  $(".tip-index").textContent = `${noteIndex + 1} / ${notes.length}`;
  $$(".pins button").forEach((pin, i) => pin.setAttribute("aria-pressed", String(i === noteIndex)));
  if (focus) $$(".pins button")[noteIndex].focus({ preventScroll: true });
}
function renderGuide() {
  const shot = games[current].shot;
  $(".capture").src = shot.src;
  $(".capture").alt = titleOf(current) + " · " + shot.caption[lang];
  $(".phone").style.setProperty("--ratio", String(shot.width / shot.height));
  $(".caption").textContent = shot.caption[lang];
  const pins = $(".pins");
  pins.replaceChildren();
  shot.notes.forEach((item, i) => {
    const pin = document.createElement("button");
    pin.textContent = String(i + 1);
    pin.style.left = item.x + "%";
    pin.style.top = item.y + "%";
    pin.setAttribute("aria-label", item.label[lang]);
    pin.addEventListener("click", () => setNote(i));
    pins.append(pin);
  });
  $$(".note-games button").forEach((button) =>
    button.setAttribute("aria-pressed", String(button.dataset.id === current)),
  );
  setNote(0);
}
$(".peek").addEventListener("click", () => {
  renderGuide();
  guide.showModal();
});
$(".tip-turn .back").addEventListener("click", () => setNote(noteIndex - 1));
$(".next-note").addEventListener("click", () => setNote(noteIndex + 1));
arrowKeys(guide, (delta) => setNote(noteIndex + delta, document.activeElement.closest(".pins") !== null));
enableSwipe(guide, (delta) => setNote(noteIndex + delta));

// Create each preview from a single local illustration, reused for the postcard and wishlist.
function renderShelf() {
  shelf.replaceChildren();
  for (const id of upcoming) {
    const item = document.createElement("li");
    item.className = "preview";
    item.innerHTML = `<button class="preview-open" data-id="${id}" aria-haspopup="dialog">
     <span class="cover"><img loading="lazy" src="${art(id)}" alt="" draggable="false" width="720" height="480">
     <span class="soon">${icon("watch")}${tr("即将推出", "Coming soon")}</span></span>
     <span class="preview-name">${titleOf(id)}</span>
   </button><button class="mini-heart" aria-label="${titleOf(id)}" data-save="${id}">${icon("heart")}</button>`;
    item.querySelector(".preview-open").addEventListener("click", () => openPoster(id));
    shelf.append(item);
  }
  updatePages();
}
function pageMetrics() {
  const gap = parseFloat(getComputedStyle(shelf).columnGap);
  const step = shelf.children[0].getBoundingClientRect().width + gap;
  const visible = Math.max(1, Math.floor((shelf.clientWidth + gap + 1) / step));
  const pages = Math.ceil(upcoming.length / visible);
  const last = shelf.scrollWidth - shelf.clientWidth;
  const page = shelf.scrollLeft >= last - 2 ? pages - 1 : Math.round(shelf.scrollLeft / (step * visible));
  return { page, pages, advance: step * visible };
}
function movePage(page) {
  const { advance, pages } = pageMetrics();
  shelf.scrollTo({ left: Math.min(pages - 1, Math.max(0, page)) * advance, behavior: motion() });
}
function updatePages() {
  const { page, pages } = pageMetrics();
  $(".arrows .back").disabled = page <= 0;
  $(".arrows .forward").disabled = page >= pages - 1;
  const dots = $(".pages");
  if (dots.children.length !== pages) {
    dots.replaceChildren();
    for (let i = 0; i < pages; i++) {
      const dot = document.createElement("button");
      dot.addEventListener("click", () => movePage(i));
      dots.append(dot);
    }
  }
  [...dots.children].forEach((dot, i) => {
    dot.setAttribute("aria-label", tr("第" + (i + 1) + "组预告", "Preview group " + (i + 1)));
    dot.setAttribute("aria-pressed", String(page === i));
  });
}
$(".arrows .back").addEventListener("click", () => movePage(pageMetrics().page - 1));
$(".arrows .forward").addEventListener("click", () => movePage(pageMetrics().page + 1));
shelf.addEventListener("scroll", updatePages, { passive: true });

function choosePoster(index) {
  posterIndex = roll(index, upcoming.length);
  const id = upcoming[posterIndex];
  const cover = $(".poster");
  cover.src = art(id);
  cover.alt = titleOf(id);
  $("#poster-title").textContent = titleOf(id);
  $(".position").textContent = `${posterIndex + 1} / ${upcoming.length}`;
  const [key] = Object.keys(games[id].releases);
  $(".show-platform span").textContent = key
    ? platforms[key][lang] + " · " + stages[games[id].releases[key].stage][lang]
    : tr("平台待公布", "Platforms to be announced");
  $(".save").dataset.save = id;
  renderHearts();
  if (!reduced.matches && cover.animate)
    cover.animate(
      [
        { opacity: 0.45, transform: "scale(1.04)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 230 },
    );
}
function openPoster(id) {
  choosePoster(upcoming.indexOf(id));
  album.showModal();
}
$(".show-platform").addEventListener("click", () => {
  const id = upcoming[posterIndex];
  album.close();
  jumpToPlatforms(id);
});
$("#surprise").addEventListener("click", () => {
  const choices = upcoming.filter((_, i) => i !== posterIndex);
  openPoster(choices[Math.floor(Math.random() * choices.length)] ?? upcoming[0]);
});
$(".turn .back").addEventListener("click", () => choosePoster(posterIndex - 1));
$(".turn .forward").addEventListener("click", () => choosePoster(posterIndex + 1));
arrowKeys(album, (delta) => choosePoster(posterIndex + delta));
enableSwipe(album, (delta) => choosePoster(posterIndex + delta));

function renderHearts() {
  const counter = $("#saved-count");
  counter.textContent = String(favorites.size);
  counter.hidden = !favorites.size;
  $("#wishlist").setAttribute("aria-label", tr("想玩清单", "Wishlist") + " (" + favorites.size + ")");
  $$("[data-save]").forEach((button) => {
    const id = button.dataset.save;
    const liked = favorites.has(id);
    button.setAttribute("aria-pressed", String(liked));
    button.setAttribute(
      "aria-label",
      (liked ? tr("取消想玩", "Remove from wishlist") : tr("加入想玩", "Add to wishlist")) +
        " · " +
        titleOf(id),
    );
    const caption = button.querySelector("span");
    if (caption) caption.textContent = liked ? tr("已想玩", "Saved") : tr("想玩", "Save");
  });
}
function renderWishlist() {
  const list = $(".saved-list");
  list.replaceChildren();
  $(".empty").hidden = !!favorites.size;
  $(".storage-note").textContent = persistent
    ? tr("清单只保存在当前浏览器。", "Saved in this browser only.")
    : tr(
        "浏览器未允许存储，本次浏览结束后清单会清空。",
        "Browser storage is unavailable. This list lasts until the page closes.",
      );
  for (const id of favorites) {
    const li = document.createElement("li");
    li.innerHTML = `<button class="saved-item" aria-haspopup="dialog"><img alt="" src="${art(id)}" width="86" height="56"/><b>${titleOf(id)}</b></button>
    <button class="mini-heart" data-save="${id}">${icon("heart")}</button>`;
    li.querySelector(".saved-item").addEventListener("click", () => openPoster(id));
    list.append(li);
  }
  renderHearts();
}
document.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;
  const button = event.target.closest("[data-save]");
  if (!(button instanceof HTMLButtonElement)) return;
  const id = button.dataset.save;
  if (favorites.has(id)) favorites.delete(id);
  else {
    favorites.add(id);
    burst(button, "♥");
  }
  persistent = savePreference("eocean-wishlist", [...favorites].join(","));
  if (saved.open) {
    const wasInside = saved.contains(button);
    const index = $$(".saved-list [data-save]").indexOf(button);
    renderWishlist();
    if (wasInside)
      ($$(".saved-list [data-save]")[Math.min(index, favorites.size - 1)] ?? $(".empty button")).focus();
  } else renderHearts();
});
$("#wishlist").addEventListener("click", () => {
  setMenu(false);
  renderWishlist();
  saved.showModal();
});

function setMenu(open) {
  menu.setAttribute("aria-expanded", String(open));
  nav.classList.toggle("open", open);
}
menu.addEventListener("click", () => {
  const opening = menu.getAttribute("aria-expanded") !== "true";
  setMenu(opening);
  if (opening) nav.querySelector("button").focus({ preventScroll: true });
});
document.addEventListener("click", (e) => {
  if (!nav.contains(e.target) && !menu.contains(e.target)) setMenu(false);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && nav.classList.contains("open")) {
    setMenu(false);
    menu.focus();
  }
});
document.addEventListener("focusin", (e) => {
  if (!nav.contains(e.target) && !menu.contains(e.target)) setMenu(false);
});
const sections = $$("nav [data-go]");
function updateLocation() {
  let active = 0;
  const atEnd = window.scrollY > 0 && window.scrollY + innerHeight >= root.scrollHeight - 3;
  sections.forEach((button, i) => {
    if (
      document.getElementById(button.dataset.go).getBoundingClientRect().top <=
      Math.min(innerHeight * 0.36, 230)
    )
      active = i;
  });
  if (atEnd) active = sections.length - 1;
  sections.forEach((button, i) => {
    if (i === active) button.setAttribute("aria-current", "location");
    else button.removeAttribute("aria-current");
  });
}
window.addEventListener("scroll", updateLocation, { passive: true });
window.addEventListener("resize", updateLocation);
$$("[data-go]").forEach((button) => button.addEventListener("click", () => goTo(button.dataset.go)));
$("#about").addEventListener("click", () => {
  setMenu(false);
  $("#intro").showModal();
});
$$("dialog").forEach((dialog) => {
  dialog.querySelector(".close")?.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target !== dialog) return;
    const b = dialog.getBoundingClientRect();
    if (
      event.clientX < b.left ||
      event.clientX > b.right ||
      event.clientY < b.top ||
      event.clientY > b.bottom
    )
      dialog.close();
  });
});

const timers = new WeakMap();
async function copyEmail(button) {
  const value = button.textContent.trim();
  const feedback = button.nextElementSibling;
  clearTimeout(timers.get(button));
  feedback.classList.remove("manual");
  try {
    await navigator.clipboard.writeText(value);
    feedback.textContent = tr("邮箱已复制", "Email copied");
  } catch {
    feedback.classList.add("manual");
    feedback.textContent = tr("可手动复制 ", "Copy manually ");
    const text = document.createElement("span");
    text.textContent = value;
    feedback.append(text);
    const range = document.createRange();
    range.selectNodeContents(text);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    return;
  }
  timers.set(
    button,
    setTimeout(() => {
      feedback.textContent = "";
    }, 2300),
  );
}
$$(".email").forEach((button) => button.addEventListener("click", () => copyEmail(button)));

const words = $$("[data-en]").map((el) => [el, el.textContent.trim()]);
const labels = $$("[data-en-label]").map((el) => [el, el.getAttribute("aria-label")]);
function changeLanguage(en) {
  lang = en ? 1 : 0;
  const selected = picker.value || current;
  root.lang = tr("zh-CN", "en");
  document.title = tr("EOCEAN · Anson 的小游戏", "EOCEAN · Games by Anson");
  for (const [el, zh] of words) el.textContent = tr(zh, el.dataset.en);
  for (const [el, zh] of labels) el.setAttribute("aria-label", tr(zh, el.dataset.enLabel));
  $$(".feedback").forEach((el) => {
    el.textContent = "";
  });
  picker.replaceChildren(...Object.keys(games).map((id) => new Option(titleOf(id), id)));
  $(".note-games").replaceChildren(
    ...featured.map((id, i) => {
      const b = document.createElement("button");
      b.dataset.id = id;
      b.textContent = $$(".game span")[i].textContent;
      b.addEventListener("click", () => {
        showFeature(id);
        renderGuide();
      });
      return b;
    }),
  );
  renderShelf();
  renderHearts();
  showFeature(current);
  if (selected !== current) renderPlatforms(selected);
  updateLocation();
}
$(".language").addEventListener("click", () => {
  changeLanguage(!lang);
  savePreference("eocean-language", root.lang);
});
changeLanguage(loadPreference("eocean-language", "zh-CN") === "en");
new ResizeObserver(updatePages).observe(shelf);

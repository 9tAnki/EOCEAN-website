const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const hero = $("#featured");
const games = $$(".game");
const paintings = $$(".painting");
const shelf = $("#shelf");
const [previous, next] = $$(".arrows button");
const modal = $("dialog");
const where = $$("nav [data-go]");
const root = document.documentElement;

function selectGame(index, focus = false) {
  const current = games[(index + games.length) % games.length];
  hero.dataset.game = current.getAttribute("aria-controls");
  games.forEach((button, i) => {
    const selected = button === current;
    button.setAttribute("aria-pressed", String(selected));
    document.getElementById(button.getAttribute("aria-controls")).hidden = !selected;
    paintings[i].classList.toggle("current", selected);
  });
  if (focus) current.focus({ preventScroll: true });
}
games.forEach((game, i) => {
  game.addEventListener("click", () => selectGame(i));
  game.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    selectGame(i + (event.key === "ArrowRight" ? 1 : -1), true);
  });
});

let start;
hero.addEventListener(
  "touchstart",
  (event) => {
    start = event.touches.length === 1 ? event.touches[0] : null;
  },
  { passive: true },
);
hero.addEventListener("touchcancel", () => {
  start = null;
});
hero.addEventListener("touchend", (event) => {
  if (!start) return;
  const dx = event.changedTouches[0].clientX - start.clientX;
  const dy = event.changedTouches[0].clientY - start.clientY;
  start = null;
  if (Math.abs(dx) > Math.max(48, Math.abs(dy) * 1.45)) {
    selectGame(games.findIndex((game) => game.matches('[aria-pressed="true"]')) + (dx < 0 ? 1 : -1));
  }
});

function updateArrows() {
  previous.disabled = shelf.scrollLeft <= 2;
  next.disabled = shelf.scrollLeft + shelf.clientWidth >= shelf.scrollWidth - 2;
}
function shiftShelf(direction) {
  const step = shelf.children[1].offsetLeft - shelf.children[0].offsetLeft;
  const gap = parseFloat(getComputedStyle(shelf).columnGap);
  const visible = Math.max(1, Math.floor((shelf.clientWidth + gap + 2) / step));
  shelf.scrollBy({ left: step * direction * visible, behavior: reduced.matches ? "instant" : "smooth" });
}
previous.addEventListener("click", () => shiftShelf(-1));
next.addEventListener("click", () => shiftShelf(1));
shelf.addEventListener("scroll", updateArrows, { passive: true });
new ResizeObserver(updateArrows).observe(shelf);
updateArrows();

function updateLocation() {
  const nearBottom = window.scrollY > 0 && window.innerHeight + window.scrollY >= root.scrollHeight - 5;
  const inGallery = nearBottom || $("#upcoming").getBoundingClientRect().top < window.innerHeight * 0.45;
  where.forEach((button, i) => {
    if (i === Number(inGallery)) button.setAttribute("aria-current", "location");
    else button.removeAttribute("aria-current");
  });
}
window.addEventListener("scroll", updateLocation, { passive: true });
window.addEventListener("resize", updateLocation);
$$("[data-go]").forEach((control) => {
  control.addEventListener("click", () => {
    document.getElementById(control.dataset.go).scrollIntoView({ block: "start" });
  });
});

$("#about").addEventListener("click", () => modal.showModal());
modal.addEventListener("click", (event) => {
  if (event.target !== modal) return;
  const box = modal.getBoundingClientRect();
  if (
    event.clientX < box.left ||
    event.clientX > box.right ||
    event.clientY < box.top ||
    event.clientY > box.bottom
  )
    modal.close();
});

const pageTitle = document.title;
const words = $$("[data-en]").map((node) => [node, node.textContent]);
const labels = $$("[data-en-label]").map((node) => [node, node.getAttribute("aria-label")]);
function changeLanguage(en) {
  root.lang = en ? "en" : "zh-CN";
  document.title = en ? "EOCEAN · Games by Anson" : pageTitle;
  for (const [node, zh] of words) node.textContent = en ? node.dataset.en : zh;
  for (const [node, zh] of labels) node.setAttribute("aria-label", en ? node.dataset.enLabel : zh);
  $$(".feedback").forEach((node) => {
    node.textContent = "";
  });
  updateArrows();
  updateLocation();
}
$(".language").addEventListener("click", () => {
  changeLanguage(root.lang !== "en");
  try {
    localStorage.setItem("eocean-language", root.lang);
  } catch {
    /* private browsing */
  }
});
try {
  if (localStorage.getItem("eocean-language") === "en") changeLanguage(true);
} catch {
  /* default to Chinese */
}

for (const button of $$(".email")) {
  const feedback = button.nextElementSibling;
  let timer;
  button.addEventListener("click", async () => {
    const en = root.lang === "en";
    clearTimeout(timer);
    try {
      await navigator.clipboard.writeText(button.textContent.trim());
      feedback.textContent = en ? "Email copied" : "已复制邮箱";
    } catch {
      const range = document.createRange();
      range.selectNodeContents(button.firstChild);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      feedback.textContent = en ? "Select and copy the address" : "请手动复制选中的邮箱";
    }
    timer = setTimeout(() => {
      feedback.textContent = "";
    }, 2400);
  });
}

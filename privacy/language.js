(() => {
  const picker = document.getElementById("lang");
  const pages = Array.from(document.querySelectorAll("article[lang]"));
  const known = new Set(pages.map((page) => page.id));
  function localLanguage() {
    const raw = (navigator.language || "en").toLowerCase();
    if (raw.startsWith("zh")) return /tw|hk|mo|hant/.test(raw) ? "zh-TW" : "zh-CN";
    return known.has(raw.split("-")[0]) ? raw.split("-")[0] : "en";
  }
  function render() {
    const id = location.hash.slice(1);
    const anchor = document.getElementById(id);
    const page = anchor?.closest("article[lang]")?.id;
    const requested = new URLSearchParams(location.search).get("lang");
    const lang = page || (known.has(requested) ? requested : localLanguage());
    for (const node of pages) node.hidden = node.id !== lang;
    picker.hidden = false;
    picker.value = lang;
    document.documentElement.lang = lang;
    const active = document.getElementById(lang);
    document.title =
      active.querySelector(".app").firstChild.textContent.trim() +
      " · " +
      active.querySelector("h1").textContent +
      " | OrangePaw Studio";
    if (anchor && page && id !== page) anchor.scrollIntoView();
  }
  picker.onchange = () => {
    const url = new URL(location.href);
    url.searchParams.set("lang", picker.value);
    url.hash = "";
    history.replaceState(null, "", url);
    render();
    window.scrollTo(0, 0);
  };
  window.addEventListener("hashchange", render);
  render();
})();

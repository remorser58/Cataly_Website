// A documentation page: the map of its sections, and commands to take along.
//
// The map is the homepage's thread at reading size (guide.js, base.css): a node
// for each section and the jewel hanging where the page is being read. Where
// the margin has room it stands there; elsewhere the section under way stays
// at the top of the screen, and the whole thread opens from it. Like the board
// it only follows the scroll position: it never moves the page itself.
import { mountCopy } from "../components/copyKey.js";

const label = { en: "On this page", ko: "목차" };
const jewel = `<svg class="doc-jewel" viewBox="0 0 12 28" aria-hidden="true"><path d="M6 0 1 11l5 16z"/><path d="M6 0l5 11-5 16z"/></svg>`;

/**
 * @param {{ id: string, title: string }[]} sections the page's own section headings; titles are HTML
 * @param {"en" | "ko"} lang
 */
export const mapHtml = (sections, lang) => `<nav class="doc-map" aria-label="${label[lang]}">
  <button class="doc-here" type="button" popovertarget="doc-sections">${jewel}<span>${label[lang]}</span><b></b><svg class="doc-more" viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6.5 4 4 4-4"/></svg></button>
  <div class="doc-sections" id="doc-sections" popover><div class="doc-thread"><i class="doc-drawn"></i>${jewel}<ol>${sections.map(({ id, title }) => `<li><a href="#${id}">${title}</a></li>`).join("")}</ol></div></div>
</nav>`;

/**
 * Wire a documentation page (DocLayout.astro); returns cleanup.
 * @param {HTMLElement} page
 */
export function mountDocs(page) {
  const controller = new AbortController(), { signal } = controller;
  const status = page.querySelector(".doc-status"), here = { title: document.title, url: location.origin + location.pathname };
  page.querySelectorAll("[data-copy]").forEach(key => mountCopy(key, status, signal, here));
  const map = page.querySelector(".doc-map");
  if (map) mountMap(map, signal);
  // iOS shows a pressed state (:active) only on a page that listens for touches.
  page.addEventListener("touchstart", () => {}, { passive: true, signal });
  return () => controller.abort();
}

function mountMap(map, signal) {
  const list = map.querySelector(".doc-sections"), drawn = list.querySelector(".doc-drawn"), gem = list.querySelector(".doc-jewel"), bar = map.querySelector(".doc-here"), title = bar.querySelector("b");
  const links = [...list.querySelectorAll("a")], headings = links.map(link => document.getElementById(decodeURIComponent(link.hash.slice(1))));
  // It may have been opened before this script came. A browser that cannot open it does not know the selector either.
  const open = () => "popover" in list && list.matches(":popover-open");
  let nodes = [], tops = [], end = 0, waist = 0, at;

  function measure() {
    // On a screen turned to one with a margin the thread stands there.
    if (!bar.offsetWidth && open()) list.hidePopover();
    // The jewel is widest, and on a node, 11 of its 28 parts down.
    waist = gem.getBoundingClientRect().height * 11 / 28;
    end = document.documentElement.scrollHeight - innerHeight;
    // Where the page stands once a section has come up to the top.
    tops = headings.map(h => h.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(h).scrollMarginTop));
    // The last ones may be too short to get there. They share what is left of
    // the page, so the end of the page is the end of the thread. A page that
    // is on screen whole has no place in it to tell.
    const short = tops.findIndex(top => top > end), from = tops[short - 1] ?? 0, span = tops.at(-1) - from;
    if (short >= 0 && end > 1) tops = tops.map((top, i) => i < short ? top : from + (top - from) / span * (end - from));
    const { paddingTop, lineHeight } = getComputedStyle(links[0]);
    nodes = links.map(link => link.parentElement.offsetTop + parseFloat(paddingTop) + parseFloat(lineHeight) / 2);
    read();
  }

  function read() {
    const y = scrollY + 1;
    // At the foot of the page several sections share the screen: there the one asked for counts.
    const asked = y < end ? -1 : headings.findIndex(h => h.matches(":target") && h.getBoundingClientRect().top > 0);
    const now = asked < 0 ? tops.findLastIndex(top => y >= top) : asked;
    const from = tops[now] ?? 0, to = asked < 0 ? tops[now + 1] ?? Infinity : Infinity, last = nodes.at(-1);
    const depth = (nodes[now] ?? 0) + ((nodes[now + 1] ?? last) - (nodes[now] ?? 0)) * Math.max(0, scrollY - from) / (to - from);
    gem.style.translate = `0 ${Math.max(0, depth - waist).toFixed(1)}px`;
    drawn.style.scale = `1 ${(depth / last || 0).toFixed(4)}`;
    drawn.style.height = `${last}px`;
    map.style.setProperty("--read", (end > 0 ? Math.min(1, scrollY / end) : 1).toFixed(4));
    if (open()) hang();
    if (now === at) return;
    at = now;
    links.forEach((link, i) => {
      if (i === now) link.setAttribute("aria-current", "location"); else link.removeAttribute("aria-current");
      link.parentElement.toggleAttribute("data-read", i <= now);
    });
    title.textContent = links[now]?.textContent ?? "";
    map.toggleAttribute("data-in", now >= 0);
  }

  // The thread opens from the foot of the bar, wherever that is on screen.
  const hang = () => list.style.setProperty("--foot", `${map.getBoundingClientRect().bottom}px`);
  list.addEventListener("beforetoggle", hang, { signal });
  list.addEventListener("toggle", measure, { signal });
  list.addEventListener("click", ev => { if (ev.target.closest("a")) list.hidePopover?.(); }, { signal });

  addEventListener("scroll", read, { passive: true, signal });
  addEventListener("hashchange", read, { signal });
  addEventListener("resize", measure, { signal });
  // The text, and with the footer under it all that decides where the page ends.
  const resize = new ResizeObserver(measure);
  resize.observe(map.parentElement); resize.observe(document.body);
  signal.addEventListener("abort", () => resize.disconnect(), { once: true });
}

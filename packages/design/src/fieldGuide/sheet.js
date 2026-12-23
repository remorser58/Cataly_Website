// One chapter sheet: markup, beat state, and the instruments inside it.
import * as setup from "./instruments/setup.js";
import * as signal from "./instruments/signal.js";
import * as objects from "./instruments/objects.js";
import * as operations from "./instruments/operations.js";
import * as control from "./instruments/control.js";
import { clamp01, tell, release } from "./instruments/stage.js";
import { sceneSource } from "./art.js";

const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Lazy until the board asks for it (board.js), so the opening art goes first;
// the picture's width follows the screen (art.js).
const portrait = c => `<img class="fg-portrait" ${sceneSource(c.art)} alt="" width="1536" height="1024" loading="lazy" decoding="async">`;
// A lane is four strips of one picture: moving them opens real gaps in the
// picture, not in a diagram laid over it (scenography.css).
const exposure = c => c.id === "lanes" ? `<div class="exposure">${[0, 1, 2, 3].map(n => `<div class="negative" style="--n:${n}">${portrait(c)}</div>`).join("")}</div>` : "";

/** @param {import("./content.js").Chapter} c */
export const sheetHtml = c => `<section class="fg-chapter" id="${c.id}" data-theme="${c.theme}" data-col="${c.col}" aria-labelledby="${c.id}-title" style="--count:${c.states.length}">
  <div class="fg-screen">
    <div class="fg-bg" aria-hidden="true">${portrait(c)}${exposure(c)}</div>
    ${c.scene ? `<div class="fg-scene">${c.scene}</div>` : ""}
    <div class="fg-column">
      <header class="fg-head"><h2 id="${c.id}-title">${esc(c.title)}</h2></header>
      <div class="fg-states">${c.states.map((s, k) => `<div class="fg-state" data-k="${k}" data-beats="${s.beats ?? 1}" data-pos="${k ? "before" : "on"}" role="group" aria-label="${esc(s.h)}">
        <div class="fg-art">${s.art}</div>
        <div class="fg-cap"><h3>${s.h}</h3><p>${s.p}</p></div></div>`).join("")}</div>
      ${c.states.length > 1 ? `<ol class="fg-ticks" aria-hidden="true">${c.states.map((_, k) => `<li${k ? "" : ' class="is-on"'}></li>`).join("")}</ol>` : ""}
    </div>
  </div>
</section>`;

// A rest starts and ends a little before the camera moves: a story keeps clear
// of both, so it begins with the sheet still and is whole before it goes.
const STORY = { from: .06, to: .9 };

/** Beat control for the sheets inside `root`. */
export function beats(root) {
  return [...root.querySelectorAll(".fg-chapter")].map(el => {
    const panels = [...el.querySelectorAll(".fg-state")];
    const ticks = [...el.querySelectorAll(".fg-ticks li")];
    // A panel lasts one beat of scroll, or as many as its story takes.
    const lengths = panels.map(p => Number(p.dataset.beats));
    const count = lengths.reduce((sum, n) => sum + n, 0);
    const instruments = panels.map(p => [...p.querySelectorAll("[data-instrument]")]);
    let state = -1;
    const set = k => {
      k = Math.max(0, Math.min(panels.length - 1, k));
      if (k === state) return;
      state = k;
      el.style.setProperty("--page-beat", String(k));
      panels.forEach((p, i) => {
        p.dataset.pos = i === k ? "on" : i > k ? "before" : "after";
        p.inert = i !== k;
      });
      ticks.forEach((t, i) => t.classList.toggle("is-on", i === k));
    };
    set(0);
    return {
      el, panels, count, set,
      get state() { return state; },
      /** How far through the sheet's rest (0 to 1) panel `k` is told in full. */
      told: k => (lengths.slice(0, k).reduce((sum, n) => sum + n, 0) + lengths[k] * (STORY.to + .04)) / count,
      /** The reader is `f` through the sheet's rest: bring up its beat and tell the story there. */
      rest(f) {
        let at = f * count, k = 0;
        while (k < panels.length - 1 && at >= lengths[k]) at -= lengths[k++];
        set(k);
        const t = clamp01((at / lengths[k] - STORY.from) / (STORY.to - STORY.from));
        instruments[k].forEach(instrument => tell(instrument, t));
      },
      /** The camera rests elsewhere: scroll tells this sheet's stories again. */
      release() { instruments.flat().forEach(release); },
    };
  });
}

/**
 * Keep every beat inside its sheet. Where a column's tallest beat needs more
 * height than the sheet gives it (the shortest phones, after sheet.css has
 * already tightened them), the column is zoomed down just enough, never below
 * 85%. Where the instrument stands beside the words (`--beside`, sheet.css)
 * each side has the full height, and the title keeps its place under the
 * picture (`--fit`). Refits when the page or an instrument changes size;
 * returns cleanup.
 */
export function fitSheets(root) {
  const columns = [...root.querySelectorAll(".fg-chapter .fg-column")];
  const fit = () => columns.forEach(col => {
    col.style.zoom = ""; col.style.removeProperty("--fit");
    const states = col.querySelector(".fg-states");
    const rows = [...col.children];
    const style = getComputedStyle(col), gap = parseFloat(style.rowGap) || 0, beside = style.getPropertyValue("--beside");
    const tallest = part => Math.max(...[...states.children].map(s => part ? s.querySelector(part).offsetHeight : s.scrollHeight));
    const stacked = middle => rows.reduce((h, row) => h + (row === states ? middle : row.offsetHeight), 0) + gap * (rows.length - 1);
    const has = col.clientHeight, above = beside ? parseFloat(getComputedStyle(col.querySelector(".fg-head")).paddingTop) : 0;
    const zoom = beside ? Math.min(has / tallest(".fg-art"), (has - above) / (stacked(tallest(".fg-cap")) - above)) : has / stacked(tallest());
    if (zoom * (has + 1) >= has) return;
    const fitted = String(Math.max(.85, Math.floor(zoom * 1000) / 1000));
    col.style.zoom = fitted; col.style.setProperty("--fit", fitted);
  });
  fit();
  const resize = new ResizeObserver(fit);
  for (const node of [root, ...root.querySelectorAll(".fg-chapter .fg-art")]) resize.observe(node);
  let on = true;
  document.fonts.ready.then(() => { if (on) fit(); });
  return () => { on = false; resize.disconnect(); columns.forEach(col => { col.style.zoom = ""; col.style.removeProperty("--fit"); }); };
}

/** Wire every instrument inside `root`; returns one cleanup. */
export function mountInstruments(root) {
  const stops = [signal, objects, operations, setup, control].map(module => module.mount(root));
  return () => stops.forEach(stop => stop());
}

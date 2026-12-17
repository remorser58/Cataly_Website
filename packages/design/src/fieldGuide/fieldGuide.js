// The homepage: a fixed bar, an empty scroll track, and a stage looking at the
// board. The opening and the eight chapters are sheets on the board; the last
// stop shows the whole board beside one invitation to install.
import { openingHtml, defineOpening } from "./opening.ts";
import { chapters, install, docs } from "./content.js";
import { sheetHtml, beats, mountInstruments, fitSheets } from "./sheet.js";
import { mountBoard } from "./board.js";
import { verdictHtml, mountVerdict } from "./verdict.js";

const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Board layouts in sheet units (top-left corner of each sheet, opening first).
// The sheets lie along the stroke of a C, Cataly's initial: from the top
// right leftwards, down the left side, then rightwards along the foot. The
// camera writes the letter as the page is read, and the closing overview
// shows it whole. The sheets sit edge to edge, so every move goes to the
// neighbour already in view at the edge of the last one.
// Two strokes of the same letter: a tall one for landscape sheets and a wide
// one for the portrait sheets of a phone. board.js takes whichever comes out
// closer to a round C at the screen's own proportion. Every move between
// chapters melts along the stroke, so the next sheet seeps in from the side
// the letter goes on to.
const paths = [
  [[3, 0], [2, 0], [1, 0], [0, 1], [0, 2], [0, 3], [1, 4], [2, 4], [3, 4]],
  [[4, 0], [3, 0], [2, 0], [1, 0], [0, 1], [1, 2], [2, 2], [3, 2], [4, 2]],
];
// Width over height of a round C.
const roundC = .85;

const closingHtml = `<section class="fg-closing" id="start" aria-labelledby="start-title" inert>
  <h2 id="start-title">Give Cataly its first goal.</h2>
  <p class="fg-closing-lede">Install it on the machine where your code lives, run <code>cataly setup</code>, then write a goal in #cataly.</p>
  <div class="fg-closing-command"><code>${esc(install.command)}</code><button class="st-copy" type="button" data-copy="${esc(install.command)}" aria-label="Copy command: npm">Copy</button></div>
  <ul class="fg-links"><li><a href="${install.guide}">Read the quickstart guide</a></li><li><a href="${install.source}">Source on GitHub</a></li><li><a href="${docs.korean}" hreflang="ko" lang="ko">한국어</a></li></ul>
  <p class="fg-closing-legal">Cataly is open source under the MIT License. It runs on oh-my-pi (OMP).</p>
</section>`;

/** Static markup for the whole page. */
export const pageHtml = () => `<header class="cv-bar">
  <a class="cv-brand" href="#opening">Cataly</a>
  <nav aria-label="Main">
    <a href="${install.guide}" data-install>Install</a>
    <a href="/faq/">FAQ</a>
    <a href="${install.source}">GitHub</a>
    <a href="${docs.korean}" hreflang="ko" lang="ko">한국어</a>
  </nav>
</header>
<div class="cv-track" aria-hidden="true"></div>
<main class="cv-stage">
  <div class="cv-night" aria-hidden="true"></div>
  <div class="cv-paper" aria-hidden="true"></div>
  <div class="cv-world">
    ${openingHtml}
    <article id="field-guide" aria-label="Cataly field guide"><h2 class="fg-sr">Cataly field guide</h2>${chapters.map(sheetHtml).join("")}</article>
  </div>
  ${verdictHtml()}
  ${closingHtml}
</main>`;

export { introGate } from "../components/openingIntro.ts";

/**
 * Wire the page rendered from `pageHtml()` inside `page` (by a server or in
 * the browser); returns cleanup.
 */
export function mountFieldGuide(page) {
  defineOpening();
  const opening = page.querySelector("opening-progress");
  const stage = page.querySelector(".cv-stage");
  const guide = page.querySelector("#field-guide");
  guide.querySelectorAll(".fg-chapter").forEach(el => el.classList.add("cv-spread"));
  const stopInstruments = mountInstruments(page);
  const sheets = beats(guide);
  const layers = (el, head, states, bg) => ({ head: el.querySelector(head), states: states && el.querySelector(states), bg: el.querySelector(bg) });
  // How much scroll each stop takes comes from the board (`boardRest*`): a
  // chapter rests a little, and a little more for each beat. The opening
  // plays over `play` screens (each half of it the original 160svh) and then
  // holds the lane and its install action for a beat's rest.
  const play = 2.56;
  // Where each sheet lies and how it arrives come from the path the board picks.
  const spreads = [
    { el: opening, dwell: play, beats: 1, ground: "dark", layers: layers(opening, ".lane", ".request", ".portrait") },
    ...sheets.map(s => ({
      el: s.el, beats: s.count,
      ground: s.el.dataset.theme === "rose" ? "rose" : "dark",
      // Whole-scene sheets lift their title and art only (see board.css).
      layers: layers(s.el, ".fg-head", s.el.hasAttribute("data-whole") ? null : ".fg-states", ".fg-bg"),
    })),
    { el: page.querySelector(".fg-closing"), overview: true, dwell: .5, beats: 0, ground: "paper", move: "overview" },
  ];
  const board = mountBoard({
    page, stage,
    world: page.querySelector(".cv-world"),
    night: page.querySelector(".cv-night"),
    paper: page.querySelector(".cv-paper"),
    track: page.querySelector(".cv-track"),
    spreads, paths, roundC,
    reduce: matchMedia("(prefers-reduced-motion: reduce)"),
    touch: matchMedia("(pointer: coarse)"),
    onDwell(i, f, screens) {
      // The opening plays through its dwell, then holds the lane and its
      // install action before the camera moves on.
      if (i === 0) { opening.progress = Math.min(1, f * screens / play); return; }
      const sheet = sheets[i - 1];
      if (sheet) sheet.set(Math.floor(f * sheet.count));
    },
    onTravel: mountVerdict(stage),
  });
  // Without the board, Install goes straight to the static guide.
  const installLink = page.querySelector(".cv-bar [data-install]");
  installLink.href = "#get-started";
  // Sheets have their size once the board is placed.
  const stopFit = fitSheets(guide);
  // iOS shows a control's pressed state (:active) only on a page that listens
  // for touches. This listener does nothing else and never holds a scroll.
  const touch = new AbortController();
  page.addEventListener("touchstart", () => {}, { passive: true, signal: touch.signal });
  return () => { installLink.href = install.guide; touch.abort(); stopFit(); board.destroy(); stopInstruments(); };
}

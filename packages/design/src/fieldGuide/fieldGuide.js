// The homepage: a fixed bar, an empty scroll track, and a stage looking at the
// board. The opening and the eight chapters are sheets on the board; the last
// stop shows the whole board beside one invitation to install.
import { openingHtml, defineOpening } from "./opening.ts";
import { chapters, install, docs } from "./content.js";
import { sheetHtml, beats, mountInstruments, fitSheets } from "./sheet.js";
import { mountBoard } from "./board.js";
import { commandHtml, copyKey } from "../components/copyKey.js";
import { guideHtml, atlasHtml, mountGuide } from "./guide.js";
import { slipHtml, mountSlip } from "./slip.js";
import { verdictHtml, mountVerdict } from "./verdict.js";
import { walkByTab } from "./walk.js";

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
export const paths = [
  [[3, 0], [2, 0], [1, 0], [0, 1], [0, 2], [0, 3], [1, 4], [2, 4], [3, 4]],
  [[4, 0], [3, 0], [2, 0], [1, 0], [0, 1], [1, 2], [2, 2], [3, 2], [4, 2]],
];
// Width over height of a round C.
const roundC = .85;

// Every sheet on the board, in reading order.
const sheetsInOrder = [{ id: "opening", title: "Cataly" }, ...chapters.map(({ id, title }) => ({ id, title }))];

const closingHtml = `<section class="fg-closing" id="start" aria-labelledby="start-title" inert>
  <h2 id="start-title">Give Cataly its first goal.</h2>
  <p class="fg-closing-lede">Install it on the machine where your code lives, run <code>cataly setup</code>, then write a goal in #cataly.</p>
  <div class="fg-closing-command">${commandHtml(install.command)}${copyKey(install.command, "npm")}</div>
  <ul class="fg-links"><li><a href="${install.guide}">Quickstart</a></li><li><a href="${install.source}">GitHub</a></li><li><a href="${docs.korean}" hreflang="ko" lang="ko">카탈리 한국어 안내</a></li></ul>
  <span class="fg-sr" role="status"></span>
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
${guideHtml}
<div class="cv-track" aria-hidden="true"></div>
<div class="cv-screen" aria-hidden="true"></div>
<main class="cv-stage">
  <div class="cv-night" aria-hidden="true"></div>
  <div class="cv-paper" aria-hidden="true"></div>
  <div class="cv-world">
    ${openingHtml}
    <article id="field-guide" aria-label="Cataly field guide"><h2 class="fg-sr">Cataly field guide</h2>${chapters.map(sheetHtml).join("")}</article>
  </div>
  ${verdictHtml()}
  ${slipHtml}
  ${closingHtml}
  ${atlasHtml(sheetsInOrder)}
</main>`;

export { introGate } from "../components/openingIntro.ts";

// The least a sheet can be composed on: `tall` for its words under its picture,
// or `beside` for the two side by side. A page zoomed to 400%, a window hardly
// larger than a card or one with the browser's own tools docked under it has
// less. The screen is asked for its size (.cv-screen), not the window: that one
// changes with a phone's toolbars.
const LEAST = { tall: 540, beside: { width: 640, height: 264 } };
// How long a size has to stand on a phone, which passes through some it does not
// keep while it is turned; and how long a hand that leaves the writing has for
// what it reaches for next, a keyboard to give back the height it took.
const STOOD = 300, AFTERWARDS = 1000;

/**
 * Wire the page rendered from `pageHtml()` inside `page` (by a server or in
 * the browser): as sheets on the board or, on a screen below `LEAST`, as a plain
 * document. A page that is zoomed changes over in place: the reader stays at
 * the same sheet, and the instruments keep all that was done with them.
 * Returns cleanup. The opening is an element of its own (opening.ts): it lives
 * for as long as it is in the page, and the next mount finds it as it stands.
 */
export function mountFieldGuide(page) {
  defineOpening();
  const screen = page.querySelector(".cv-screen"), touch = matchMedia("(pointer: coarse)"), controller = new AbortController(), { signal } = controller;
  const cramped = () => {
    const { clientWidth: width, clientHeight: height } = screen;
    return height < LEAST.tall && (width < LEAST.beside.width || height < LEAST.beside.height);
  };
  const stopInstruments = mountInstruments(page);
  let plain = cramped(), stop = (plain ? mountPlain : mountOnBoard)(page);
  let timer = 0, before = "";
  const change = at => {
    // Never under the reader's hands: some keyboards make the page itself smaller.
    if (cramped() === plain || document.activeElement?.matches("textarea")) return;
    stop();
    plain = !plain;
    stop = (plain ? mountPlain : mountOnBoard)(page, at);
  };
  const changeIn = ms => {
    clearTimeout(timer);
    timer = setTimeout(() => { change(before || page.dataset.at); before = ""; }, ms);
  };
  // A window answers a zoom before it is painted again.
  addEventListener("resize", () => { if (!touch.matches) change(page.dataset.at); }, { signal });
  // On a phone the page lies in the new size for a moment as it is: the
  // reader's place is the one they had before.
  const sizes = new ResizeObserver(() => {
    if (!touch.matches) return;
    if (cramped() === plain) { clearTimeout(timer); before = ""; return; }
    before ||= page.dataset.at;
    changeIn(STOOD);
  });
  sizes.observe(screen);
  // A zoom made while writing is answered once the writing is done.
  page.addEventListener("focusout", ev => { if (ev.target.matches("textarea")) changeIn(AFTERWARDS); }, { signal });
  return () => { controller.abort(); clearTimeout(timer); sizes.disconnect(); stop(); stopInstruments(); };
}

/** The sheets one after another (plain.css). Nothing follows the scroll: links, history and Tab are the browser's own. */
function mountPlain(page, begin = location.hash.slice(1)) {
  const opening = page.querySelector("opening-progress"), sheets = page.querySelectorAll(".fg-opening, .fg-chapter, .fg-closing");
  page.toggleAttribute("data-plain", true);
  Object.assign(page.dataset, { ground: "dark", at: opening.id });
  // Whatever a board keeps away for its moves is there, and in reach.
  opening.lieStill();
  for (const part of page.querySelectorAll("main [inert]:not(.cv-atlas)")) part.inert = false;
  for (const { dataset } of sheets) for (const mark of ["far", "thumb", "lies", "window"]) delete dataset[mark];
  const installLink = page.querySelector(".cv-bar [data-install]");
  installLink.href = "#get-started";
  // The sheet across the middle of the screen is where the reader is.
  const watch = new IntersectionObserver(seen => { for (const { target, isIntersecting } of seen) if (isIntersecting) page.dataset.at = target.id; }, { root: document, rootMargin: "-50% 0px" });
  sheets.forEach(sheet => watch.observe(sheet));
  [...sheets].find(sheet => sheet.id === begin)?.scrollIntoView();
  return () => { watch.disconnect(); opening.takeStage(); installLink.href = install.guide; page.removeAttribute("data-plain"); };
}

/** The sheets on the board; `begin` is the one the reader is at already, where they come from the plain document. */
function mountOnBoard(page, begin) {
  const controller = new AbortController();
  const opening = page.querySelector("opening-progress");
  const stage = page.querySelector(".cv-stage");
  const guide = page.querySelector("#field-guide");
  guide.querySelectorAll(".fg-chapter").forEach(el => el.classList.add("cv-spread"));
  const sheets = beats(guide);
  const closing = page.querySelector(".fg-closing");
  const layers = (el, head, states, bg) => ({ head: el.querySelector(head), states: el.querySelector(states), bg: el.querySelector(bg) });
  // How much scroll each stop takes comes from the board (`boardRest*`): a
  // chapter rests a little, and a little more for each beat. The opening
  // plays over `play` screens (each half of it the original 160svh) and then
  // holds the lane and its install action for a beat's rest.
  const play = 2.56;
  // Where the opening's two actions stand still: the goal halfway, the lane at the end.
  const openingPoints = screens => [play / 2 / screens, (play + screens) / 2 / screens];
  // Where each sheet lies and how it arrives come from the path the board picks.
  const heading = el => el.querySelector("h2").textContent;
  const spreads = [
    { el: opening, dwell: play, beats: 1, points: openingPoints, names: [".request", ".lane"].map(part => heading(opening.querySelector(part))), ground: "dark", colour: "ink", layers: layers(opening, ".lane", ".request", ".portrait") },
    ...sheets.map(s => ({
      el: s.el, beats: s.count, points: () => s.panels.map((_, k) => s.told(k)),
      names: s.panels.map((panel, k) => k ? panel.getAttribute("aria-label") : heading(s.el)),
      ground: s.el.dataset.theme === "rose" ? "rose" : "dark", colour: s.el.dataset.theme,
      layers: { ...layers(s.el, ".fg-head", ".fg-states", ".fg-bg"), scene: s.el.querySelector(".fg-scene") },
    })),
    { el: closing, overview: true, dwell: .5, beats: 0, points: () => [1], names: [heading(closing)], ground: "paper", colour: "paper", move: "overview" },
  ];
  const verdict = mountVerdict(stage), slip = mountSlip(stage, spreads);
  const map = mountGuide(page, { sheets: sheetsInOrder, advance: () => board.advance(), ahead: () => board.ahead });
  const board = mountBoard({
    page, stage,
    world: page.querySelector(".cv-world"),
    night: page.querySelector(".cv-night"),
    paper: page.querySelector(".cv-paper"),
    track: page.querySelector(".cv-track"),
    spreads, begin, paths, roundC,
    reduce: matchMedia("(prefers-reduced-motion: reduce)"),
    touch: matchMedia("(pointer: coarse)"),
    onDwell(i, f, screens) {
      // The opening plays through its dwell, then holds the lane and its
      // install action before the camera moves on.
      if (i === 0) { opening.progress = Math.min(1, f * screens / play); return; }
      sheets[i - 1]?.rest(f);
    },
    onRest: i => sheets.forEach((s, k) => { if (k !== i - 1) s.release(); }),
    onSettle: () => map.settled(),
    onLayout: map.layout,
    onCamera: map.camera,
    onSetOff: slip.measure,
    onTravel(i, u, still) { verdict(i, u, still); slip.paint(u, still); },
  });
  map.settled();
  // Without the board, Install goes straight to the static guide.
  const installLink = page.querySelector(".cv-bar [data-install]");
  installLink.href = "#get-started";
  // Every part with something to press, in reading order.
  const at = id => stage.dataset.at === id;
  const lane = opening.querySelector(".lane");
  const stopWalk = walkByTab([page.querySelector(".cv-bar"), page.querySelector(".cv-guide")], [
    ...[opening.querySelector(".request"), lane].map((el, k) => ({
      el, go: () => board.land("opening", openingPoints(board.rest("opening"))[k]), shown: () => at("opening") && (el === lane) === !lane.inert,
    })),
    // A sheet of one beat is one part, with what is handled in its picture.
    ...sheets.flatMap(s => s.panels.map((panel, k) => ({
      el: s.panels.length > 1 ? panel : s.el, go: () => board.land(s.el.id, s.told(k)), shown: () => at(s.el.id) && s.state === k,
    }))),
    ...[closing, page.querySelector(".cv-atlas")].map(el => ({ el, go: () => board.land("start", 1), shown: () => at("start") })),
  ]);
  // The beat marks look like a pager, so to a pointer they are one.
  guide.addEventListener("click", ev => {
    const mark = ev.target.closest(".fg-ticks li");
    if (!mark) return;
    const sheet = sheets.find(s => s.el.contains(mark));
    board.glide(sheet.el.id, sheet.told([...mark.parentElement.children].indexOf(mark)));
  }, { signal: controller.signal });
  // Sheets have their size once the board is placed.
  const stopFit = fitSheets(guide);
  // iOS shows a control's pressed state (:active) only on a page that listens
  // for touches. This listener does nothing else and never holds a scroll.
  page.addEventListener("touchstart", () => {}, { passive: true, signal: controller.signal });
  return () => { installLink.href = install.guide; controller.abort(); stopWalk(); stopFit(); board.destroy(); map.destroy(); };
}

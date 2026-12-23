// The guide: the board in miniature at the edge of the screen and a jewel
// hanging under it, the two marks of the paper (openingIntro.ts) put to work.
// The miniature shows the sheets where they lie, along the C; a ruby frame
// moves over them exactly as the camera moves over the board, and the sheets
// already read stay lit, so the letter is written as the page is read. The
// miniature opens the whole board; the jewel takes the reader to the next
// part. At the closing overview the board itself is on screen: the guide has
// gone and the sheets themselves are the way back into the page (the atlas).

const ns = "http://www.w3.org/2000/svg";
const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const percent = share => `${(share * 100).toFixed(2)}%`;

export const guideHtml = `<nav class="cv-guide" aria-label="Board">
  <a class="cv-crescent" href="#start" aria-label="See the whole board"><span class="cv-map"><svg aria-hidden="true"></svg><i class="cv-view"></i></span></a>
  <button class="cv-jewel" type="button" data-advance aria-label="Go on"><svg viewBox="0 0 12 44" aria-hidden="true"><path class="cv-thread" d="M6 0v18"/><g class="cv-gem"><path d="M6 16 1 27l5 16z"/><path d="M6 16l5 11-5 16z"/></g></svg></button>
</nav>`;

/** @param {{ id: string, title: string }[]} sheets in reading order */
export const atlasHtml = sheets => `<nav class="cv-atlas" aria-label="Sheets on the board" inert>${sheets.map(s =>
  `<a href="#${s.id}"><span class="fg-sr">${esc(s.title)}</span></a>`).join("")}</nav>`;

// How long the first screen is left alone before the jewel tugs at its
// thread, and again if nothing has moved since. Each tug ends by itself
// (guide.css); the jewel itself stays in sight all along.
const TUGS = [1400, 9000];

/**
 * @param {HTMLElement} page
 * @param {{ sheets: { id: string, title: string }[], advance: () => void, ahead: () => string | undefined }} options
 */
export function mountGuide(page, { sheets, advance, ahead }) {
  const controller = new AbortController(), { signal } = controller;
  const nav = page.querySelector(".cv-guide"), atlas = page.querySelector(".cv-atlas"), stage = page.querySelector(".cv-stage");
  const map = nav.querySelector(".cv-map"), cells = map.querySelector("svg"), view = map.querySelector(".cv-view");
  const jewel = nav.querySelector(".cv-jewel"), links = [...atlas.children];
  const faces = sheets.map(s => page.querySelector(`#${s.id}`));
  let W = 1, H = 1, corner = { x: 0, y: 0 }, at = -1, away = null, toured = false;

  function layout({ box, sheets: placed }) {
    ({ w: W, h: H } = placed[0]);
    // Room for the frame around the outermost sheets; the sheets themselves
    // are drawn a little smaller than they are, or they would touch here.
    const air = Math.max(W, H) * .1, inset = Math.min(W, H) * .1, w = W - inset * 2, h = H - inset * 2;
    const width = box.w + air * 2, height = box.h + air * 2;
    corner = { x: box.x - air, y: box.y - air };
    map.style.setProperty("--shape", (width / height).toFixed(4));
    cells.setAttribute("viewBox", `${corner.x} ${corner.y} ${width} ${height}`);
    cells.replaceChildren(...placed.map((s, i) => {
      const cell = document.createElementNS(ns, "rect");
      for (const [name, value] of Object.entries({ x: s.x + inset, y: s.y + inset, width: w, height: h, rx: Math.min(w, h) * .12 })) cell.setAttribute(name, value.toFixed(1));
      cell.toggleAttribute("data-read", i <= at);
      return cell;
    }));
    const round = Math.min(W, H) * .12;
    Object.assign(view.style, { width: percent(W / width), height: percent(H / height), borderRadius: `${percent(round / W)} / ${percent(round / H)}` });
    placed.forEach((s, i) => Object.assign(links[i].style, { left: `${s.left}px`, top: `${s.top}px`, width: `${s.width}px`, height: `${s.height}px` }));
  }

  function camera({ cx, cy, scale, at: stop, closing }) {
    // In shares of its own size, which is a sheet's on the board.
    view.style.transform = `translate(${percent((cx - corner.x) / W - .5 / scale)}, ${percent((cy - corner.y) / H - .5 / scale)}) scale(${(1 / scale).toFixed(3)})`;
    if (stop !== at) {
      at = stop;
      [...cells.children].forEach((cell, i) => cell.toggleAttribute("data-read", i <= at));
    }
    // Once the camera pulls back the board says it all itself.
    const gone = scale < .9;
    if (gone !== away) { away = gone; nav.toggleAttribute("data-away", gone); nav.inert = gone; }
    const whole = closing === 1;
    if (atlas.inert === whole) atlas.inert = !whole;
    if (whole && !toured) { toured = true; stage.toggleAttribute("data-tour", true); }
  }

  // The jewel is called after the part it leads to from where the camera stands.
  const settled = () => { const next = ahead(); if (next) jewel.setAttribute("aria-label", `Next: ${next}`); };
  jewel.addEventListener("click", advance, { signal });

  // A sheet on the board answers the pointer or the focus on its link.
  links.forEach((link, i) => {
    const raise = up => () => faces[i].toggleAttribute("data-raised", up);
    for (const type of ["pointerenter", "focus"]) link.addEventListener(type, raise(true), { signal });
    for (const type of ["pointerleave", "blur", "click"]) link.addEventListener(type, raise(false), { signal });
  });

  const tug = () => { if (!nav.inert) nav.toggleAttribute("data-tug", true); };
  nav.addEventListener("animationend", ev => { if (ev.animationName === "cv-tug") nav.removeAttribute("data-tug"); }, { signal });
  // A reader who has just finished something is shown where it goes on, once for each thing.
  const finished = new Set();
  page.addEventListener("onward", ev => { if (!finished.has(ev.target)) { finished.add(ev.target); tug(); } }, { signal });
  // Only the first screen asks unprompted, and only until the first scroll.
  let timers = [];
  const quiet = () => { timers.forEach(clearTimeout); timers = []; };
  const invite = () => { quiet(); if (scrollY < 2) timers = TUGS.map(ms => setTimeout(tug, ms)); };
  if (page.querySelector("[data-cataly-intro]")) page.addEventListener("introdone", invite, { signal, once: true });
  else invite();
  addEventListener("scroll", quiet, { signal, once: true, passive: true });

  faces.forEach((face, i) => face.style.setProperty("--sheet", i));
  return {
    layout, camera, settled,
    destroy() {
      controller.abort(); quiet();
      stage.removeAttribute("data-tour");
      faces.forEach(face => { face.removeAttribute("data-raised"); face.style.removeProperty("--sheet"); });
    },
  };
}

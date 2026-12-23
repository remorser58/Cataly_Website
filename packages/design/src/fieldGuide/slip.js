// The sealed brief goes with the reader. On every move from the brief on, a
// folded slip leaves the place where the request was last seen on the sheet
// being left and arrives where the next sheet takes it up, so the melts read
// as one errand. Like the verdict it plays beside, it is a function of the
// move's progress: it carries no words, keeps off the verdict's column, and
// travels back on the way back.
import { wax } from "./instruments/seal.js";
import { placeIn, share, smooth } from "./instruments/stage.js";

export const slipHtml = `<svg class="cv-slip" viewBox="0 0 88 58" aria-hidden="true"><path class="slip-paper" d="M2 0h84a2 2 0 0 1 2 2v54a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V2a2 2 0 0 1 2-2Z"/><path class="slip-fold" d="M0 57l34-27M88 57 54 30M0 1l40 32q4 3 8 0L88 1"/><g transform="translate(29 17) scale(.42)">${wax}</g></svg>`;

/**
 * @param {HTMLElement} stage
 * @param {{ el: HTMLElement }[]} spreads the board's stops
 * @returns {{ measure: (index: number) => void, paint: (u: number, still: boolean) => void }}
 *   `measure` looks up the way of the move from stop `index`, `paint` puts
 *   the slip on it at progress `u`; 0 at rest.
 */
export function mountSlip(stage, spreads) {
  const slip = stage.querySelector(".cv-slip");
  const docks = spreads.map(s => s.el.querySelector("[data-dock]"));
  let from = null, to = null, W = 0, H = 0;
  // The head of a dock on its own sheet.
  const place = i => {
    const { x, w, h, cy } = placeIn(spreads[i].el.querySelector(":scope > .fg-screen"), docks[i]);
    return { x: x + Math.min(w, h * 2) / 2, y: cy };
  };
  function measure(index) {
    [from, to] = docks[index] && docks[index + 1] ? [place(index), place(index + 1)] : [null, null];
    W = stage.clientWidth; H = stage.clientHeight;
  }
  function paint(u, still) {
    const live = Boolean(from) && !still && u > 0 && u < 1;
    slip.toggleAttribute("data-live", live);
    if (!live) return;
    const e = smooth(u), swing = Math.sin(Math.PI * u);
    // Out over the melt's side of the screen; on a phone, up over its picture.
    const [dx, dy] = W > H ? [W * .72 - (from.x + (to.x - from.x) * e), H * .46 - (from.y + (to.y - from.y) * e)] : [W * .5 - (from.x + (to.x - from.x) * e), H * .2 - (from.y + (to.y - from.y) * e)];
    const out = swing ** .6;
    const x = from.x + (to.x - from.x) * e + dx * out, y = from.y + (to.y - from.y) * e + dy * out;
    slip.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${(Math.sin(2 * Math.PI * u) * -7).toFixed(2)}deg) scale(${(.72 + .5 * swing).toFixed(3)})`;
    slip.style.opacity = String(Math.min(share(u, .03, .1), 1 - share(u, .9, .97)));
  }
  return { measure, paint };
}

// One large board of paper. The opening and every chapter are sheets laid out
// on it; native scroll moves a camera across the board. Between chapters one
// sheet melts into the next; the last move pulls back, tilts and lifts each
// sheet's title, instrument and art to different depths until the whole board
// sits beside the closing invitation. At rest the camera sits exactly on one
// sheet, flat and unscaled, so controls are crisp and hit-test normally.
//
// Scroll stays native (keyboard, wheel, touch, trackpads, history, find); only
// the camera is smoothed toward the scroll position. Every value is a function
// of the scroll position, so moves reverse exactly. All tuning values come
// from DESIGN.md through generated custom properties (--component-board-*).

import { markPath } from "../components/openingIntro";

// A move between two chapters melts one sheet into the next: both stay on
// screen and drift a little along the move while the next one seeps in
// through a soft, uneven front (meltFront), under the verdict that plays in the
// middle (verdict.js). The last move pulls back to the whole board. Each kind
// is a pure function of the move's progress, so it plays backwards exactly.
// `drift` is the momentum the layers share (see dress).
const MOVES = {
  rest:     { pull: 0, tilt: 0, lift: 0, drift: 0 },
  melt:     { pull: .05, tilt: 0, lift: 0, drift: 1 },
  overview: { pull: 1, tilt: 1, lift: 1, drift: 1 },
};
// How far each layer trails along a move, in sheet widths or heights: the
// title leads, the instrument follows, the art lags behind the sheet.
const DRIFT = { head: .1, states: .06, bg: -.025 };
const clamp01 = n => Math.min(1, Math.max(0, n));

const ease = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
const round2 = n => Math.round(n * 100) / 100;

/**
 * @param {{
 *   page: HTMLElement, stage: HTMLElement, world: HTMLElement, night: HTMLElement, paper: HTMLElement, track: HTMLElement,
 *   spreads: { el: HTMLElement, dwell?: number, beats: number, overview?: boolean, move?: string, points: (screens: number) => number[], names: string[],
 *              ground: "dark" | "rose" | "paper", colour: string, layers?: Record<string, HTMLElement | null> }[],
 *   begin?: string,
 *   paths: [number, number][][],
 *   roundC: number,
 *   onDwell: (index: number, fraction: number, screens: number) => void,
 *   onSetOff: (index: number) => void,
 *   onTravel: (index: number, u: number, still: boolean) => void,
 *   onRest: (index: number) => void,
 *   onSettle: () => void,
 *   onLayout: (board: { box: DOMRectReadOnly | object, sheets: object[] }) => void,
 *   onCamera: (camera: { cx: number, cy: number, scale: number, at: number, ahead: number, closing: number }) => void,
 *   reduce: MediaQueryList,
 *   touch: MediaQueryList,
 * }} options `paths` lays the sheets (every spread but the overview, in
 *   order); the board takes the path whose whole shape, at this screen's
 *   sheet size, comes closest to `roundC` (width over height). `begin` is the
 *   stop to stand at first; without it the visit's own history and the address
 *   say. `onSetOff` gets a move (the index of the stop it leaves) before
 *   anything is written for it, when measuring costs nothing, and again on
 *   another screen; `onTravel` gets the move under way and its progress,
 *   or -1 at rest; `onRest` gets the stop the camera has come to rest on and
 *   `onSettle` is called whenever it has come to a standstill anywhere.
 *   `onLayout` gets every sheet's place on the board and on screen at the
 *   closing overview, `onCamera` the camera over them (guide.js). A stop's
 *   `points` are the fractions of its rest where a part of it is told in
 *   full, where `advance` takes the reader, and `names` what the parts are called. A stop takes `dwell` screens of scroll (the board's rest
 *   when left out) and a beat's rest for each of its `beats`; `onDwell` gets
 *   how far through that the camera is and how many screens it is. The rests
 *   and the moves are longer where `touch` matches: a finger's flick carries
 *   further than a pull of a wheel.
 */
export function mountBoard({ page, stage, world, night: nightLayer, paper, track, spreads, begin, paths, roundC, onDwell, onSetOff, onTravel, onRest, onSettle, onLayout, onCamera, reduce, touch }) {
  const abort = new AbortController();
  const { signal } = abort;
  const sheets = spreads.filter(s => !s.overview);
  sheets.forEach(s => { s.i = spreads.indexOf(s); });
  const last = spreads.length - 1;
  let W = 0, H = 0, Hs = 1, pos = [], segments = [], total = 0, overview = null;
  let tune = {}, paperFloor = .5, ground = "", reveal = -1, boardNight = -1;
  let current = 0, target = 0, stamp = 0, frame = 0, lastKey = "", restingOn = "", near = 0, rested = -1, setOff = -1;

  // A sheet's art is fetched by the board: the browser's own lazy loading
  // never fires behind the stage's clip. A picture that is not in memory yet
  // waits unseen and comes in once it is decoded (sheet.css), never as a pop
  // in the middle of a move.
  function requestArt(s) {
    s.artRequested = true;
    return Promise.all([...s.el.querySelectorAll('img[loading="lazy"]')].map(img => {
      if (!img.complete) img.dataset.pending = "";
      img.fetchPriority = "low"; img.loading = "eager";
      const arrived = () => { delete img.dataset.pending; };
      return img.decode().then(arrived, arrived);
    }));
  }
  // Once the page itself has loaded (the opening art first), the rest follows
  // in reading order, one picture at a time, so a sheet's art is there before
  // the camera is and the closing overview finds every sheet whole. A visitor
  // who asked to save data only gets the art of the sheets nearby.
  function warmArt() {
    if (signal.aborted || navigator.connection?.saveData) return;
    const next = sheets.find(s => !s.artRequested);
    if (next) requestArt(next).then(warmArt);
  }
  let artReady = document.readyState === "complete";
  if (!artReady) addEventListener("load", () => { artReady = true; render(true); warmArt(); }, { signal, once: true });
  const probe = document.createElement("i");
  probe.style.cssText = "position:absolute;top:0;left:0;width:1px;height:100svh;visibility:hidden;pointer-events:none";
  track.append(probe);

  function readTune() {
    const css = getComputedStyle(stage);
    const n = name => parseFloat(css.getPropertyValue(`--component-board-${name}`));
    const input = touch.matches ? "-touch" : "";
    const [tx, ty] = css.getPropertyValue("--component-board-tile").trim().split(/\s+/).map(parseFloat);
    tune = {
      gap: n("gap"), travel: n(`travel${input}`), rest: n(`rest${input}`), restBeat: n(`rest-beat${input}`), scrollScreen: n("scroll-screen"),
      pull: n("pull"), pullNarrow: n("pull-narrow"),
      tilt: n("tilt"), tiltNarrow: n("tilt-narrow"), smoothing: n("smoothing"),
      lift: { head: n("lift-head"), states: n("lift-states"), bg: n("lift-art") },
      meltFeather: n("melt-feather"), meltDrift: n("melt-drift"), film: n("film"),
      tile: [tx, ty],
    };
    for (const s of spreads) s.tint = css.getPropertyValue(`--color-${s.colour}`).trim();
  }

  // The paper marks: the loader's crescent and jewel, painted once as a
  // background in the token colour (a mask would be composited every frame).
  function paintPaper() {
    const mark = getComputedStyle(stage).getPropertyValue("--color-paper-mark").trim();
    const [w, h] = tune.tile;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 96 92"><g fill="none" stroke="${mark}" stroke-width="1.4" transform="rotate(-12 48 46)"><path d="${markPath}"/></g></svg>`;
    paper.style.backgroundImage = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  }

  // The melt front: a mask three sheets long along the move, clear for the
  // first sheet, opaque for the last, with a soft uneven front between them
  // (smooth noise, finer across the move so it runs in tongues). Sliding it
  // across the arriving sheet lets that sheet seep in from the side it comes
  // from. One small image per direction and layout, scaled up by the mask;
  // the directions this layout's path takes are drawn ahead of the first move.
  let melts = {};
  function meltFront(axis, sign) {
    const key = axis + sign;
    if (melts[key]) return melts[key];
    const along = 3 * 120, across = Math.max(48, Math.round(120 * (axis === "x" ? H / W : W / H)));
    const lattice = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
    const smooth = t => t * t * (3 - 2 * t);
    const noise = (x, y) => {
      const xi = Math.floor(x), yi = Math.floor(y), xf = smooth(x - xi), yf = smooth(y - yi);
      const top = lattice(xi, yi) + (lattice(xi + 1, yi) - lattice(xi, yi)) * xf;
      const bottom = lattice(xi, yi + 1) + (lattice(xi + 1, yi + 1) - lattice(xi, yi + 1)) * xf;
      return top + (bottom - top) * yf;
    };
    const canvas = document.createElement("canvas");
    canvas.width = axis === "x" ? along : across; canvas.height = axis === "x" ? across : along;
    const ctx = canvas.getContext("2d"), img = ctx.createImageData(canvas.width, canvas.height);
    const F = tune.meltFeather;
    for (let i = 0; i < along; i++) for (let j = 0; j < across; j++) {
      const t = i / (along / 3), c = j / across * (axis === "x" ? H / W : W / H);
      const n = .65 * noise(t * 1.6, c * 5) + .35 * noise(t * 3.4 + 9, c * 11 + 4) - .5;
      const d = clamp01((t - 1.5 + .55 * n + F) / (2 * F));
      const a = Math.round(255 * d * d * (3 - 2 * d));
      const p = sign > 0 ? i : along - 1 - i;
      const o = 4 * (axis === "x" ? j * canvas.width + p : p * canvas.width + j);
      img.data[o + 3] = a;
    }
    ctx.putImageData(img, 0, 0);
    return (melts[key] = `url("${canvas.toDataURL()}")`);
  }

  let frontsTimer = 0, laidOut = false;
  function warmFronts() {
    // A stage with no size yet (a hidden frame) has no front to draw; the
    // layout that follows its first real size draws them.
    if (!W || !H) return;
    for (let k = 1; k < sheets.length; k++) {
      const from = pos[sheets[k - 1].i], to = pos[sheets[k].i], step = [to[0] - from[0], to[1] - from[1]];
      const axis = Math.abs(step[0]) >= Math.abs(step[1]) ? "x" : "y";
      meltFront(axis, Math.sign(axis === "x" ? step[0] : step[1]) || 1);
    }
  }

  // A sheet's own pose during a move: its role ("from", "to" or none), the
  // move's kind and progress. Rest leaves every inline style empty. Only
  // transforms and opacities change from one frame to the next, so a move is
  // composited: nothing on a sheet is laid out or painted again while it runs.
  function dress(s, role, kind, u, e, bump, dx, dy, step) {
    const el = s.el, L = s.layers ?? {};
    let sheet = "", face = "", front = "", layer = { head: "", states: "", bg: "" }, fade = "";
    const lift = MOVES[kind]?.lift ?? 0, drift = MOVES[kind]?.drift ?? 0;
    // Momentum: the leaving sheet's layers run ahead out of view and the
    // arriving sheet's come in from the same side, each at its own speed, so
    // the two sheets read as one motion whatever the kind of move.
    if (role && (lift || drift)) {
      const away = role === "from" ? e : e - 1;
      for (const [name, depth] of Object.entries(tune.lift)) {
        const k = DRIFT[name] * drift * away;
        layer[name] = `translate3d(${round2(-dx * W * k)}px, ${round2(-dy * H * k)}px, ${round2(depth * lift * bump)}px)`;
      }
    }
    if (kind === "melt" && role) {
      // Both sheets ride with the camera, so neither slides away: the leaving
      // one drifts a little on along the move, the arriving one drifts in
      // from the same side and seeps through the front over it.
      const k = tune.meltDrift, rest = role === "from" ? e : e - 1;
      sheet = `translate3d(${round2(step[0] * rest - dx * W * k * rest)}px, ${round2(step[1] * rest - dy * H * k * rest)}px, 0)`;
      if (role === "to") {
        const axis = Math.abs(step[0]) >= Math.abs(step[1]) ? "x" : "y", sign = (axis === "x" ? dx : dy) || 1, len = axis === "x" ? W : H;
        const r = ease(clamp01((u - .12) / .76));
        if (r < 1) {
          // The front is the sheet's own mask, painted once for the move.
          // The sheet becomes a window a third of its size shown three times
          // as large, so its mask spans three sheets; the window slides along
          // the move and the sheet's face slides back inside it by as much,
          // staying where it lies.
          const at = round2(-2 * len * (sign > 0 ? r : 1 - r));
          front = axis + sign;
          sheet += axis === "x" ? ` translate3d(${at}px, 0, 0) scale(3)` : ` translate3d(0, ${at}px, 0) scale(3)`;
          face = axis === "x" ? `scale(${1 / 3}) translate3d(${-at}px, 0, 0)` : `scale(${1 / 3}) translate3d(0, ${-at}px, 0)`;
        }
      }
      // The front never runs through words: the leaving sheet's text has gone
      // before the verdict plays, the arriving sheet's comes once it is whole.
      fade = String(round2(role === "from" ? 1 - clamp01(u * 5) : clamp01((u - .84) * 6.25)));
    }
    // The window and its mask are set up once per move; each frame only slides them.
    if (s.front !== front) {
      s.front = front;
      Object.assign(el.style, {
        width: `${front[0] === "y" ? W / 3 : W}px`, height: `${front[0] === "x" ? H / 3 : H}px`,
        maskImage: front && meltFront(front[0], Number(front.slice(1))),
      });
      el.toggleAttribute("data-window", Boolean(front));
    }
    s.face ??= el.querySelector(":scope > :is(.fg-screen, .screen)");
    s.texts ??= [...el.querySelectorAll(".fg-head, .fg-states, .fg-ticks, .fg-scene, .lane, .request")];
    s.pose ??= {};
    const put = (key, node, property, value) => {
      if (!node || s.pose[key] === value) return;
      s.pose[key] = value; node.style[property] = value;
    };
    put("sheet", el, "transform", sheet);
    put("face", s.face, "transform", face);
    for (const name of ["head", "states", "bg"]) put(name, L[name], "transform", layer[name]);
    // What is handled in the picture lies on it, so it moves with it.
    put("scene", L.scene, "transform", layer.bg);
    // Text layers fade by opacity alone, which (unlike a transform) never
    // becomes the containing block of a whole-scene instrument.
    s.texts.forEach((node, n) => put(`text${n}`, node, "opacity", fade));
  }

  // Everything the layout is made for: the stage, the part of it that is read
  // (a phone tells that one at another moment) and the closing invitation.
  const measured = [stage, page.querySelector(".cv-screen"), spreads[last].el];
  const sizes = () => measured.flatMap(el => [el.clientWidth, el.clientHeight]).join();
  let laidFor = "";

  function layout() {
    readTune();
    paintPaper();
    laidFor = sizes();
    W = stage.clientWidth; H = stage.clientHeight;
    // A screen of the scroll budget, in pixels. Scroll is felt in wheel
    // notches and finger travel, which do not grow with the screen: on a
    // tall screen the budget is no longer than on one `scrollScreen` px high.
    Hs = Math.min(probe.offsetHeight || H, tune.scrollScreen);
    const gap = Math.round(Math.min(W, H) * tune.gap);
    // The same letter keeps its round shape whether the sheets are landscape
    // or a phone's portrait: take the path closest to roundC at this size.
    const span = (at, i) => (Math.max(...at.map(p => p[i])) - Math.min(...at.map(p => p[i])) + 1);
    const offRound = at => Math.abs(Math.log((span(at, 0) * (W + gap) - gap) / (span(at, 1) * (H + gap) - gap) / roundC));
    const path = paths.reduce((best, at) => offRound(at) < offRound(best) ? at : best);
    sheets.forEach((s, k) => { s.at = path[k]; });
    melts = {};
    pos = spreads.map(s => s.at ? [Math.round(s.at[0] * (W + gap)), Math.round(s.at[1] * (H + gap))] : null);
    // A sheet's face keeps the sheet's size while the sheet itself is a melt's window (dress).
    world.style.setProperty("--cv-w", `${W}px`);
    world.style.setProperty("--cv-h", `${H}px`);
    sheets.forEach(s => {
      const [x, y] = pos[s.i];
      Object.assign(s.el.style, { left: `${x}px`, top: `${y}px`, width: `${W}px`, height: `${H}px`, maskImage: "" });
      s.front = "";
      s.el.removeAttribute("data-window");
    });
    // The closing overview fits the whole board beside the invitation:
    // to the right on wide screens, above it on narrow ones.
    const xs = sheets.map(s => pos[spreads.indexOf(s)][0]), ys = sheets.map(s => pos[spreads.indexOf(s)][1]);
    const box = { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) + W - Math.min(...xs), h: Math.max(...ys) + H - Math.min(...ys) };
    // The board takes whatever the invitation leaves (board.css): beside it
    // where it is a column, above it where it spans the screen, below the bar
    // either way.
    const copy = spreads[last].el.getBoundingClientRect(), bar = page.querySelector(".cv-bar")?.offsetHeight ?? 0;
    const air = Math.round(Math.min(W, H) * .05), seen = measured[1].clientHeight;
    const region = copy.right < W * .66
      ? { x: copy.right + air * 2, y: bar + air, w: W - copy.right - air * 3, h: seen - bar - air * 2 }
      : { x: air, y: bar + air, w: W - air * 2, h: copy.top - bar - air * 2 };
    const s = Math.min(region.w / box.w, region.h / box.h);
    overview = {
      scale: s,
      cx: box.x + box.w / 2 - (region.x + region.w / 2 - W / 2) / s,
      cy: box.y + box.h / 2 - (region.y + region.h / 2 - H / 2) / s,
    };
    onLayout({
      box,
      sheets: sheets.map(s => {
        const [x, y] = pos[s.i];
        return { id: s.el.id, x, y, w: W, h: H, left: W / 2 + (x - overview.cx) * overview.scale, top: H / 2 + (y - overview.cy) * overview.scale, width: W * overview.scale, height: H * overview.scale };
      }),
    });
    // The paper layer only covers the view at the deepest travel pull-back;
    // further out (the overview) its marks stop shrinking. A layer sized for
    // the overview scale would be tens of millions of pixels.
    paperFloor = 1 - Math.max(tune.pull, tune.pullNarrow);
    paper.style.width = `${Math.ceil(W / paperFloor) + tune.tile[0] * 2}px`;
    paper.style.height = `${Math.ceil(H / paperFloor) + tune.tile[1] * 2}px`;
    // The camera's place before this layout: which stretch of the budget it
    // is in and how far through it. The stretches may change length here.
    const found = segments.findIndex(s => current < s.start + s.len), stretch = found < 0 ? segments.length - 1 : found;
    const through = laidOut ? Math.min(1, (current - segments[stretch].start) / segments[stretch].len) : 0;
    // Scroll budget in screens: a dwell per stop, a move between.
    segments = []; total = 0;
    spreads.forEach((sp, i) => {
      const len = +((sp.dwell ?? tune.rest) + sp.beats * tune.restBeat).toFixed(3);
      segments.push({ kind: "dwell", i, start: total, len }); total += len;
      if (i < last) { segments.push({ kind: "travel", i, start: total, len: tune.travel }); total += tune.travel; }
    });
    const budget = track.dataset.unit + track.dataset.segments;
    track.style.height = `calc(${(total * Hs).toFixed(1)}px + 100svh)`;
    // The scroll budget for tools and tests: [kind, stop id, start, length] in screens of `unit` px.
    track.dataset.unit = String(Hs);
    track.dataset.segments = JSON.stringify(segments.map(g => [g.kind, spreads[g.i].el.id, +g.start.toFixed(3), g.len, g.kind === "travel" ? spreads[g.i + 1].move ?? "melt" : null]));
    lastKey = ""; setOff = -1;
    // A resized window or a turned phone changes how long a screen of scroll
    // is. The page keeps the camera's place on the board (the same stop, the
    // same beat), not its offset in pixels, which would now be elsewhere.
    // Where the budget is what it was (only the width changed) the offset is
    // still right, and so is a scroll the page has not been told of yet.
    if (laidOut && track.dataset.unit + track.dataset.segments !== budget) {
      current = target = segments[stretch].start + through * segments[stretch].len;
      if (Math.abs(scrollY - current * Hs) > 1) scrollTo({ top: current * Hs, behavior: "instant" });
    }
    render(true);
    laidOut = true;
    // Off the frame that laid the board out: the fronts are small, but a
    // phone should not draw one in the first frame of its first move.
    clearTimeout(frontsTimer);
    frontsTimer = setTimeout(warmFronts, 200);
  }

  const dwellOf = i => segments.find(g => g.kind === "dwell" && g.i === i);
  const at = p => {
    const g = segments.find(s => p < s.start + s.len) ?? segments[segments.length - 1];
    const f = Math.min(1, Math.max(0, (p - g.start) / g.len));
    return g.kind === "dwell" ? { a: g.i, b: g.i, u: 0, f, dwell: true } : { a: g.i, b: g.i + 1, u: f, f: 0, dwell: false };
  };
  // Camera pose (centre, scale) at a stop.
  const pose = i => spreads[i].overview
    ? { cx: overview.cx, cy: overview.cy, scale: overview.scale }
    : { cx: pos[i][0] + W / 2, cy: pos[i][1] + H / 2, scale: 1 };

  function render(force = false) {
    const { a, b, u, f, dwell } = at(current);
    if (dwell) setOff = -1; else if (setOff !== a) { setOff = a; onSetOff(a); }
    // The sheets kept ready are the stop the camera last rested on and its
    // neighbours. The set changes on arrival, while nothing moves, never in
    // the first frame of a move.
    if (dwell || near < a || near > b) near = dwell || u < .5 ? a : b;
    const still = reduce.matches;
    const e = still ? (u < .5 ? 0 : 1) : ease(u);
    const bump = still ? 0 : Math.sin(Math.PI * u);
    const A = pose(a), B = pose(b);
    const narrow = W <= 700;
    const kind = still || u === 0 ? "rest" : spreads[b].move ?? "melt";
    const style = MOVES[kind];
    const cx = A.cx + (B.cx - A.cx) * e, cy = A.cy + (B.cy - A.cy) * e;
    const dx = Math.sign(B.cx - A.cx), dy = Math.sign(B.cy - A.cy);
    // Scale travels on a log curve; each kind of move dips below it by its own amount.
    const base = Math.exp(Math.log(A.scale) + (Math.log(B.scale) - Math.log(A.scale)) * e);
    const dip = Math.min(.8, (narrow ? tune.pullNarrow : tune.pull) * style.pull * bump);
    const scale = base * (1 - dip);
    const tilt = (narrow ? tune.tiltNarrow : tune.tilt) * style.tilt;
    const ry = dx * tilt * bump, rx = -dy * tilt * .8 * bump;
    const resting = u === 0 && !spreads[a].overview;
    const key = `${kind}|${round2(cx)}|${round2(cy)}|${round2(scale * 100)}|${round2(rx)}|${round2(ry)}|${round2(u * 100)}`;
    if (force || key !== lastKey) {
      lastKey = key;
      // At rest on a sheet this is a whole-pixel translate: no scale, no rotation.
      world.style.transform = resting
        ? `translate3d(${Math.round(W / 2 - cx)}px, ${Math.round(H / 2 - cy)}px, 0)`
        : `translate3d(${round2(W / 2)}px, ${round2(H / 2)}px, 0) rotateX(${round2(rx)}deg) rotateY(${round2(ry)}deg) scale(${round2(scale * 1000) / 1000}) translate3d(${round2(-cx)}px, ${round2(-cy)}px, 0)`;
      // The paper moves and scales with the camera as one composited layer,
      // shifted by whole tiles: it is never repainted.
      const [tw, th] = tune.tile, ps = Math.max(scale, paperFloor);
      const sx = tw * ps, sy = th * ps, tx = W / 2 - cx * scale, ty = H / 2 - cy * scale;
      paper.style.transform = `translate3d(${round2(((tx % sx) + sx) % sx - sx)}px, ${round2(((ty % sy) + sy) % sy - sy)}px, 0) scale(${round2(ps * 1000) / 1000})`;
      const wide = Boolean(spreads[a].overview || spreads[b].overview);
      // From the leaving sheet to the arriving one, in board pixels.
      const step = wide ? [0, 0] : [pos[b][0] - pos[a][0], pos[b][1] - pos[a][1]];
      sheets.forEach(s => {
        const i = s.i;
        const far = !wide && Math.abs(i - near) > 1;
        s.el.toggleAttribute("data-far", far);
        // Only the sheet under a resting camera takes input, and from there Tab
        // may go on to the next one. Said of each sheet and not of the board:
        // that would restyle all of it in the first frame of every move.
        const reach = resting && !far;
        if (s.el.inert === reach) s.el.inert = !reach;
        // A sheet's art loads once the sheet can come into view and the page
        // has loaded (the opening art first).
        if (!far && artReady && !s.artRequested) requestArt(s);
        // Far out (the overview) a bystander sheet is a thumbnail: art and title only.
        s.el.toggleAttribute("data-thumb", wide && i !== a);
        const role = kind === "rest" ? "" : i === a ? "from" : i === b ? "to" : "";
        // Only a sheet the board shows around reads as a sheet (board.css):
        // the two of a move, or every one at the overview.
        const lies = wide ? "board" : role;
        if (s.lies !== lies) { s.lies = lies; if (lies) s.el.dataset.lies = lies; else delete s.el.dataset.lies; }
        dress(s, role, kind, u, e, bump, dx, dy, step);
      });
      const travelling = kind !== "rest";
      stage.toggleAttribute("data-travelling", travelling);
      stage.dataset.move = kind;
      // Between chapters the board is at night, so no move flashes paper
      // between two dark sheets; it turns to paper only on the way out to the
      // closing overview (board.css reads --board-night).
      const night = a === last ? 0 : b === last ? round2(1 - clamp01((e - .4) / .45)) : 1;
      // Set on the two elements that read it, never on the stage, where it
      // would restyle every sheet on the board.
      if (night !== boardNight) { boardNight = night; for (const el of [nightLayer, paper]) el.style.setProperty("--board-night", String(night)); }
      // The bar reads on the board while it shows, on the sheet at rest.
      const showsBoard = (travelling && dip > .08) || (spreads[u < .5 ? a : b].overview);
      const g = showsBoard ? (night > .5 ? "dark" : "paper") : spreads[u < .5 ? a : b].ground;
      if (g !== ground) { ground = g; page.dataset.ground = g; }
      // The closing invitation arrives with the overview, once the sheets
      // have nearly settled into it: never over sheets still in flight.
      const closing = spreads[last].el;
      const shown = round2(a === last ? 1 : b === last ? Math.max(0, (e - .8) / .2) : 0);
      if (shown !== reveal) {
        reveal = shown;
        closing.style.opacity = String(shown);
        closing.inert = shown < 1;
      }
      onCamera({ cx, cy, scale, at: u < .5 ? a : b, closing: shown });
    }
    // The first layout only measures: the camera stands at the top until it is told where the reader is.
    if (dwell && laidOut && rested !== a) {
      rested = a; onRest(a);
      // What a phone shows past the sheet, under its toolbar and beyond the
      // ends of the scroll. By its value: a variable here restyles the whole page.
      document.documentElement.style.backgroundColor = spreads[a].tint;
    }
    const now = u < .5 ? a : b;
    const id = spreads[now].el.id;
    if (id !== restingOn) { restingOn = id; stage.dataset.at = id; page.dataset.at = id; }
    // A move holds the departing stop at its end and the arriving one at its
    // start, including the instant the move begins (u = 0).
    if (dwell) onDwell(a, f, dwellOf(a).len);
    else { onDwell(a, 1, dwellOf(a).len); onDwell(b, 0, dwellOf(b).len); }
    onTravel(dwell ? -1 : a, u, still);
  }

  function tick(now) {
    const dt = Math.min(64, now - (stamp || now)); stamp = now;
    const gap = target - current;
    // Far jumps (a link, Home, End) cut; nearby motion glides.
    if (Math.abs(gap) > 2.5 || reduce.matches) current = target;
    else current += gap * (1 - Math.exp(-dt / tune.smoothing));
    if (Math.abs(target - current) < .0005) current = target;
    render();
    stage.toggleAttribute("data-settled", current === target);
    frame = current === target ? 0 : requestAnimationFrame(tick);
    if (!frame) { stamp = 0; keepPlace(); onSettle(); }
  }
  function onScroll() {
    target = Math.min(total, scrollY / Hs);
    stage.toggleAttribute("data-settled", current === target);
    if (!frame) frame = requestAnimationFrame(tick);
  }

  // The camera is there at once: the scroll, the frame and the kept place agree.
  function place(p) {
    film?.stop();
    target = current = Math.min(total, p);
    render(true);
    scrollTo({ top: current * Hs, behavior: "instant" });
    keepPlace();
  }
  /** Bring the camera to a stop by id: the start of its dwell, or `fraction` of it. */
  function land(id, fraction) {
    const i = spreads.findIndex(s => s.el.id === id);
    if (i < 0) return false;
    const { start, len } = dwellOf(i);
    place(start + (fraction === undefined ? (i === 0 ? 0 : .02) : len * fraction));
    return true;
  }

  // The reader's place belongs to the history entry: which stretch of the
  // budget the camera is in and how far through it (the same in every layout).
  // A reload, Back and Forward come back to it instead of to the top.
  function keepPlace() {
    const k = segments.findIndex(s => current < s.start + s.len), stretch = k < 0 ? segments.length - 1 : k;
    const kept = [stretch, +Math.min(1, (current - segments[stretch].start) / segments[stretch].len).toFixed(4)];
    if (String(history.state?.place) !== String(kept)) history.replaceState({ ...history.state, place: kept }, "");
  }
  // An entry outlives a release of the site: what it holds may be another
  // version's, and then the address says where to go.
  function returnTo(state) {
    const [stretch, through] = [state?.place].flat(), segment = segments[stretch];
    if (segment && through >= 0 && through <= 1) place(segment.start + through * segment.len);
    else land(location.hash.slice(1)) || land(spreads[0].el.id);
  }

  // A link to another stop is a cut: the camera is simply there, a function
  // of the scroll like everywhere else. The browser carries the eye across
  // the cut (a view transition): the sheet arrived at grows out of its place
  // on the board, or the one left shrinks back into its own. The names it goes
  // by are taken back when it is over. Whatever overtakes a cut (another link,
  // a step in the history, the end of the board) finishes it first, so the
  // camera has always been where the address says.
  let finishCut = null;
  function jump(id) {
    const to = spreads.find(s => s.el.id === id);
    if (!to) return false;
    finishCut?.();
    const from = spreads.find(s => s.el.id === stage.dataset.at);
    let there = false;
    const arrive = () => {
      if (there) return;
      there = true;
      land(id);
      // Reading continues at the stop's heading, as an in-page link would.
      const heading = to.el.querySelector("h1, h2");
      if (heading) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
    };
    keepPlace();
    history.pushState(null, "", `#${id}`);
    if (from === to || reduce.matches || !document.startViewTransition) { arrive(); return true; }
    const name = (s, value) => { s.el.style.viewTransitionName = value; };
    const before = from.overview ? to : from, after = to.overview ? from : to;
    const finish = finishCut = () => {
      if (finishCut !== finish) return;
      finishCut = null;
      cut.skipTransition(); arrive();
      name(before, ""); name(after, ""); delete document.documentElement.dataset.jump;
    };
    name(before, "cv-sheet");
    document.documentElement.dataset.jump = "";
    const cut = document.startViewTransition(() => {
      if (finishCut !== finish) return;
      name(before, ""); name(after, "cv-sheet");
      arrive();
    });
    // Overtaken, a cut is not shown.
    cut.ready.catch(error => { if (error.name !== "AbortError") throw error; });
    cut.finished.finally(finish);
    return true;
  }
  page.addEventListener("click", ev => {
    const link = ev.target.closest('a[href^="#"]');
    if (!link || ev.defaultPrevented || ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
    if (jump(link.hash.slice(1))) ev.preventDefault();
  }, { signal });

  // The next part, for a reader who steps instead of scrolling: the page
  // scrolls for them, at a pace the verdict can be read at. The camera only
  // follows that scroll, as it would follow theirs, and the first wheel,
  // touch or key of theirs takes the scroll back, as does a step in the
  // history. The jewel pressed again does not wait: the camera is there at once.
  // A part that is as good as told already is passed over: a step that hardly
  // moves reads as one that did not work.
  const points = () => spreads.flatMap((s, i) => {
    const { start, len } = dwellOf(i);
    return s.points(len).map((f, k, all) => ({ name: s.names[k], p: start + len * f, enough: start + len * (f - (f - (all[k - 1] ?? 0)) * .2) }));
  });
  const ahead = () => points().find(({ enough }) => enough > Math.min(total, scrollY / Hs) + .001);
  let film = null;
  function advance() {
    if (film) { place(film.to); return; }
    const next = ahead();
    if (!next) return;
    if (reduce.matches) { place(next.p); return; }
    const stop = new AbortController(), from = scrollY / Hs, ms = Math.max(500, tune.film * (next.p - from) / tune.travel);
    const listen = { passive: true, capture: true, signal: stop.signal };
    const again = ev => ev.target.closest?.("[data-advance]") && (ev.type === "pointerdown" || ev.key === "Enter" || ev.key === " ");
    for (const type of ["wheel", "pointerdown", "pointercancel", "keydown"]) addEventListener(type, ev => { if (!again(ev)) film?.stop(); }, listen);
    film = { to: next.p, stop() { stop.abort(); film = null; } };
    // Even pace with soft ends.
    const soft = .12, pace = k => k < soft ? k * k / (2 * soft) : k < 1 - soft ? k - soft / 2 : 1 - soft - (1 - k) ** 2 / (2 * soft);
    let began = 0;
    const roll = now => {
      if (stop.signal.aborted) return;
      began ||= now;
      const k = Math.min(1, (now - began) / ms);
      scrollTo({ top: (from + (next.p - from) * pace(k) / (1 - soft)) * Hs, behavior: "instant" });
      if (k < 1) requestAnimationFrame(roll); else film?.stop();
    };
    requestAnimationFrame(roll);
  }
  // The camera owns the scroll position for history steps; the browser's own
  // restoration would put it back where the link was clicked.
  const restoration = history.scrollRestoration;
  history.scrollRestoration = "manual";
  signal.addEventListener("abort", () => { history.scrollRestoration = restoration; });
  // popstate covers Back, Forward and a typed fragment in every engine. A
  // hashchange listener would land the same step twice, and in WebKit it
  // arrives a task later, pulling the camera back after focus has moved it.
  addEventListener("popstate", ev => { finishCut?.(); returnTo(ev.state); }, { signal });
  // Focus that reaches another sheet brings the camera there, to the beat
  // that holds the focused control, so that beat stays live.
  page.addEventListener("focusin", ev => {
    const i = spreads.findIndex(s => s.el.contains(ev.target));
    if (i < 0 || stage.dataset.at === spreads[i].el.id) return;
    const beat = ev.target.closest?.(".fg-state");
    land(spreads[i].el.id, beat ? spreads[i].points(dwellOf(i).len)[Number(beat.dataset.k)] : undefined);
  }, { signal });
  addEventListener("scroll", onScroll, { passive: true, signal });
  // The observer also reports the size the board was just laid out for. The
  // window's own resize comes first, ahead of the scroll event of a page
  // that became shorter than the reader's offset: the camera must not take
  // that clamped offset for a place to go to.
  const fit = () => { if (sizes() !== laidFor) layout(); };
  addEventListener("resize", fit, { signal });
  const resize = new ResizeObserver(fit);
  measured.forEach(el => resize.observe(el));
  reduce.addEventListener("change", () => render(true), { signal });
  touch.addEventListener("change", layout, { signal });

  layout();
  if (begin) land(begin);
  else if (history.state?.place || location.hash) returnTo(history.state);
  else { target = current = Math.min(total, scrollY / Hs); render(true); }
  stage.toggleAttribute("data-settled", true);
  // The camera is placed: a server-rendered first frame hands over (board.css).
  stage.toggleAttribute("data-board", true);
  if (artReady) warmArt();

  return {
    land, advance,
    /** How many screens of scroll a stop rests for. */
    rest: id => dwellOf(spreads.findIndex(s => s.el.id === id)).len,
    /** Scroll to a place within a stop, at the browser's own pace. */
    glide(id, fraction) {
      const { start, len } = dwellOf(spreads.findIndex(s => s.el.id === id));
      scrollTo({ top: (start + len * fraction) * Hs, behavior: reduce.matches ? "instant" : "smooth" });
    },
    /** What the next part is called, or undefined at the end. */
    get ahead() { return ahead()?.name; },
    destroy() {
      film?.stop(); finishCut?.();
      abort.abort(); resize.disconnect(); cancelAnimationFrame(frame); clearTimeout(frontsTimer);
      probe.remove(); sheets.forEach(s => { s.el.inert = false; }); stage.removeAttribute("data-board");
      document.documentElement.style.backgroundColor = "";
    },
  };
}

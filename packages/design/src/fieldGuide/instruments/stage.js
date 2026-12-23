// The instrument owns the decision; the stage owns its framing. Never infer
// an outcome from a click: a rejected input must not change the exposure.
export function frame(instrument, position) {
  instrument.closest('.fg-chapter').style.setProperty('--shot', position);
}

export const clamp01 = n => Math.min(1, Math.max(0, n));
export const mix = (a, b, k) => a + (b - a) * k;
/** A step's share of a story: 0 before `from`, 1 after `to`. */
export const share = (t, from, to) => clamp01((t - from) / (to - from));
export const smooth = t => t * t * (3 - 2 * t);
/** A thing let go: past its place once, then on it (`settleCurve` in DESIGN.md, for what a script moves). */
export const settle = k => 1 - Math.exp(-5.78 * k) * (Math.cos(5.56 * k) + 1.04 * Math.sin(5.56 * k));
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Where a node lies in a box around it, in that box's own pixels, whatever
 * the camera is doing with them. During a move the board also shifts a
 * sheet's layers against each other (board.js): the place is where the node
 * lies once they are still.
 */
export function placeIn(box, node) {
  const outer = box.getBoundingClientRect(), inner = node.getBoundingClientRect(), scale = outer.width / box.offsetWidth;
  const w = inner.width / scale, h = inner.height / scale;
  let x = (inner.left - outer.left) / scale, y = (inner.top - outer.top) / scale;
  for (let layer = node; layer !== box; layer = layer.parentElement) {
    if (!layer.style.transform) continue;
    const {m41, m42} = new DOMMatrix(layer.style.transform);
    x -= m41; y -= m42;
  }
  return {x, y, w, h, cx: x + w / 2, cy: y + h / 2};
}

/**
 * A module's `mount(root)`: `wire` sets its instruments up inside a root for
 * as long as the signal holds. Mounting a root again starts it afresh.
 * @param {(root: HTMLElement, signal: AbortSignal) => void} wire
 */
export function mounting(wire) {
  const mounts = new WeakMap();
  return root => {
    mounts.get(root)?.();
    const controller = new AbortController();
    wire(root, controller.signal);
    const stop = () => {
      controller.abort();
      if (mounts.get(root) === stop) mounts.delete(root);
    };
    mounts.set(root, stop);
    return stop;
  };
}

// Scroll tells an instrument's story; a hand takes it over. While its sheet
// rests, an instrument is told how far through that rest the reader is (0 to
// 1) and shows that point of its story, so scrolling alone plays every
// instrument, forwards and back. The first drag, tap or key on one takes it
// over: from then on it does only what the reader does, until the camera has
// rested on another sheet. A sheet on its own (Storybook) is told nothing.
const stories = new WeakMap();

/**
 * @param {Element} instrument shows the beginning of its story as it is mounted
 * @param {AbortSignal} signal
 * @param {(t: number) => void} show paints the story at `t`
 * @returns {() => void} takes the story over
 */
export function story(instrument, signal, show) {
  let told = 0, held = false;
  // What was read out of the reader's own doing is not true of the story.
  const hush = () => instrument.querySelector('output')?.replaceChildren();
  hush();
  stories.set(instrument, {
    tell(t) {
      if (t === told) return;
      told = t;
      if (!held) show(t);
    },
    release() {
      if (!held) return;
      held = false;
      hush();
      show(told);
    },
  });
  signal.addEventListener('abort', () => stories.delete(instrument), {once: true});
  return () => { held = true; };
}
export const tell = (instrument, t) => stories.get(instrument)?.tell(t);
export const release = instrument => stories.get(instrument)?.release();

/**
 * Run something by itself, once, for a reader who has just asked for it;
 * under reduced motion it is simply there. `then` follows its end, not a stop.
 * @returns {() => void} stops it where it is
 */
export function play(show, ms, signal, then) {
  if (calm()) { show(1); then?.(); return () => {}; }
  let next = 0, began = 0;
  const step = now => {
    if (signal.aborted) return;
    began ||= now;
    const t = Math.min(1, (now - began) / ms);
    show(t);
    if (t < 1) next = requestAnimationFrame(step);
    else then?.();
  };
  next = requestAnimationFrame(step);
  return () => cancelAnimationFrame(next);
}

/** The reader finished what this sheet offers: the guide's jewel points on (guide.js). */
export const onward = instrument => instrument.dispatchEvent(new CustomEvent('onward', {bubbles: true}));

/**
 * Follow one pointer from press to release. `start` may refuse by returning
 * false; `move` gets the travel since the press; `end` gets whether it went
 * anywhere, and whether it was taken away: by the browser for a scroll, or
 * with the instrument itself. What only goes `sideways` leaves a swipe up or
 * down to the page. A node with controls of its own takes the pointer `late`,
 * once it is a drag: until then a press is still a click on them.
 */
export function drag(node, signal, {start, move, end, late = false, sideways = false}) {
  let from = null;
  node.addEventListener('pointerdown', e => {
    // Not taken yet (`late`), the last one may have been let go out of sight.
    if ((from && (!late || from.went)) || !e.isPrimary || e.button !== 0 || start?.(e) === false) return;
    from = {id: e.pointerId, x: e.clientX, y: e.clientY, went: false};
    if (!late) node.setPointerCapture(e.pointerId);
  }, {signal});
  node.addEventListener('pointermove', e => {
    if (from?.id !== e.pointerId) return;
    if (late && !from.went && !e.buttons) { from = null; return; }
    const dx = e.clientX - from.x, dy = e.clientY - from.y;
    if (!from.went && Math.hypot(dx, dy) > 6 && !(sideways && Math.abs(dy) > Math.abs(dx))) {
      from.went = true;
      if (late) node.setPointerCapture(e.pointerId);
    }
    if (from.went) move?.(dx, dy, e);
  }, {signal});
  const finish = e => {
    // A finger starts out captured by what it pressed: taking it over from
    // there (`late`) is not the end of the drag.
    if (from?.id !== e.pointerId || (e.type === 'lostpointercapture' && e.target !== node)) return;
    const {went} = from;
    from = null;
    end?.(went, e.type !== 'pointerup', e);
  };
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) node.addEventListener(type, finish, {signal});
  signal.addEventListener('abort', () => { if (from) finish({pointerId: from.id}); }, {once: true});
}

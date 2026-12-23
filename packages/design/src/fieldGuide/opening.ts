import { introHtml, mountOpeningIntro } from '../components/openingIntro';
import { scenes, sceneSource } from './art.js';
import portrait from '../assets/cataly-opening.webp?url';
import portrait768 from '../assets/cataly-opening-768.webp?url';
import portrait1152 from '../assets/cataly-opening-1152.webp?url';

/** The opening sheet's markup: the first-visit loader, portrait and wordmark, the goal, the lane. */
export const openingHtml = `<opening-progress class="fg-opening cv-spread" id="opening">
  <div class="screen">${introHtml}
    <div class="portrait"><div class="plate"><img src="${portrait}" srcset="${portrait768} 768w, ${portrait1152} 1152w, ${portrait} 1536w" sizes="100vw" alt="Cataly with crimson eyes, overlooking a city at dusk" width="1536" height="1024" fetchpriority="high"></div></div>
    <section class="intro" aria-labelledby="name">
      <p class="verbs">Read.<br>Build.<br>Verify.</p>
      <h1 id="name">Cataly</h1>
      <p class="description">An open-source AI coding teammate.</p>
    </section>
    <section class="request" aria-labelledby="goal">
      <h2 id="goal">Give it a goal.</h2>
      <p>Ask in Discord, Telegram or Slack. Cataly runs OMP on your computer.</p>
      <a href="#example" class="guide-entry">Draft an example brief</a>
    </section>
    <div class="world" aria-hidden="true"><img ${sceneSource(scenes.lanes, true)} alt="" width="1536" height="1024"></div>
    <svg class="clip-definitions" width="0" height="0" aria-hidden="true"><defs><clipPath id="world-tiles" clipPathUnits="objectBoundingBox"><path></path></clipPath></defs></svg>
    <p class="follow" aria-hidden="true">Follow the work.</p>
    <section class="lane" aria-labelledby="lane-title">
      <h2 id="lane-title">A lane opens.</h2>
      <p>Ask for a separate thread and Cataly opens a work session with its own goal and checks.</p>
      <a class="guide-entry" href="#get-started">Install Cataly</a>
    </section>
  </div>
</opening-progress>`;

// A diagonal front, broken into deterministic clusters. Reverse scroll uncovers
// exactly the same cells; no timers or second animation loop drive the reveal.
function cutFrames(columns: number, rows: number) {
  const bands = Array.from({ length: 20 }, () => '');
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      const grain = ((x * 31 + y * 47 + x * y * 7) % 19) / 19;
      const rank = .48 * (1 - x / columns) + .24 * (y / rows) + .28 * grain;
      bands[Math.floor(rank * bands.length)] += `M${x / columns},${y / rows}H${(x + 1) / columns}V${(y + 1) / rows}H${x / columns}Z`;
    }
  }
  const frames = [''];
  for (const band of bands) frames.push(frames[frames.length - 1] + band);
  return frames;
}

/**
 * Define <opening-progress> (browser only; the markup above also renders on a
 * server). Defining upgrades the opening already in the page.
 */
export function defineOpening() {
  if (customElements.get('opening-progress')) return;
  customElements.define('opening-progress', OpeningProgress());
}

// The opening is the first spread on the board. The board's camera owns the
// scroll; it hands this element its dwell progress (0..1) through `progress`.
// Built on call: HTMLElement does not exist where the markup is rendered.
const OpeningProgress = () => class extends HTMLElement {
  private release?: () => void;
  private paintAt?: (value: number) => void;
  set progress(value: number) { this.paintAt?.(value); }
  /** Give the choreography up: its parts lie as the markup has them, all in reach. */
  lieStill() { this.release?.(); }
  /** Take it up again after `lieStill`. */
  takeStage() { this.connectedCallback(); }

  connectedCallback() {
    const screen = this.querySelector<HTMLElement>('.screen')!;
    const intro = this.querySelector<HTMLElement>('.intro')!;
    const request = this.querySelector<HTMLElement>('.request')!;
    const follow = this.querySelector<HTMLElement>('.follow')!;
    const lane = this.querySelector<HTMLElement>('.lane')!;
    const clip = this.querySelector<SVGPathElement>('#world-tiles path')!;
    // A picture that is not in memory yet waits unseen and comes in once it
    // is decoded (opening.css), never as a pop.
    const arrive = (img: HTMLImageElement) => {
      img.dataset.pending = '';
      const arrived = () => { delete img.dataset.pending; };
      img.decode().then(arrived, arrived);
    };
    // The lane's world only shows at the end of the opening: fetch it once the
    // page has loaded (the portrait first), or as soon as the lane starts.
    const world = this.querySelector<HTMLImageElement>('.world img')!;
    const fetchWorld = () => {
      if (world.getAttribute('src')) return;
      world.srcset = world.dataset.srcset!;
      world.src = world.dataset.src!;
      arrive(world);
    };
    if (document.readyState === 'complete') fetchWorld(); else window.addEventListener('load', fetchWorld, { once: true });
    const frames = cutFrames(22, 14);
    let lastFrame = -1;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let progress = 0;

    // The portrait's way from where it starts to the settled plate. The plate
    // and its picture are laid out at one point of that way (`base`) and
    // posed from there by transform alone, so travelling lays out and paints
    // nothing. They are laid out again only when the travel rests (the
    // resting frame is drawn at its own size, sharp) or when the picture
    // would be shown larger than it was drawn, or much smaller.
    const plate = this.querySelector<HTMLElement>('.plate')!;
    const picture = plate.querySelector<HTMLImageElement>('img')!;
    if (!picture.complete && !picture.naturalWidth) arrive(picture);
    const gauge = screen.appendChild(Object.assign(document.createElement('i'), { className: 'gauge' }));
    // The fades lie on a frame that takes the plate's box and pose but, unlike
    // the plate, cuts nothing off: each fade runs on past the plate's edge,
    // so no line of picture shows where the plate cuts it mid-pixel.
    const frame = plate.parentElement!.appendChild(Object.assign(document.createElement('div'), { className: 'fades' }));
    const fades = ['left', 'right', 'top', 'bottom'].map(edge => {
      const fade = frame.appendChild(document.createElement('i'));
      fade.dataset.edge = edge;
      return fade;
    });
    type Frame = { x: number, y: number, w: number, h: number, left: number, top: number, width: number };
    let start: { W: number, h0: number, top0: number, wide: number, plateTop: number, zoom: number, edge: number, at: [number, number], push: [number, number] } | null = null;
    let base: Frame | null = null;
    let rest = 0;
    const boxes = ['left', 'top', 'width', 'height'] as const;
    // Lengths keep the precision layout does: rounded coarser, a box could land a pixel off where it lay.
    const px = (n: number) => `${n.toFixed(4)}px`;
    // Read where the stylesheet starts the plate and where it settles.
    const measure = () => {
      for (const node of [plate, frame, picture]) for (const p of [...boxes, 'transform'] as const) node.style[p] = '';
      const at = getComputedStyle(plate), to = getComputedStyle(gauge), set = getComputedStyle(screen);
      const n = (name: string) => parseFloat(set.getPropertyValue(name));
      const W = parseFloat(at.width), h0 = parseFloat(at.height);
      start = W > 0 && h0 > 0 ? {
        W, h0, top0: parseFloat(at.top), wide: parseFloat(to.width), plateTop: parseFloat(to.height),
        zoom: n('--start-zoom'), edge: n('--start-edge') / n('--plate-fade'),
        at: [n('--picture-x'), n('--picture-y')], push: [n('--push-x'), n('--push-y')],
      } : null;
      base = null;
    };
    // The plate's box on the sheet at travel t and, inside it, the picture's:
    // it covers the plate from `at`, pushed in about `push` by what is left of the zoom.
    const frameAt = (t: number): Frame => {
      const { W, h0, top0, wide, plateTop, zoom, at, push } = start!;
      const w = W + (wide - W) * t, h = h0 + (wide * 2 / 3 - h0) * t;
      const z = zoom - (zoom - 1) * t, cover = Math.max(w, h * 3 / 2);
      return {
        x: (W - w) / 2, y: top0 + (plateTop - top0) * t, w, h, width: z * cover,
        left: push[0] * w + z * ((w - cover) * at[0] - push[0] * w),
        top: push[1] * h + z * ((h - cover * 2 / 3) * at[1] - push[1] * h),
      };
    };
    const layOut = (t: number) => {
      base = frameAt(t);
      for (const node of [plate, frame]) Object.assign(node.style, { left: px(base.x), top: px(base.y), width: px(base.w), height: px(base.h) });
      Object.assign(picture.style, { left: px(base.left), top: px(base.top), width: px(base.width), height: px(base.width * 2 / 3) });
    };
    const pose = (t: number) => {
      clearTimeout(rest);
      if (!start) return;
      const now = frameAt(t);
      const drawn = base ? now.width / base.width : 0;
      // Shown larger than drawn: lay it out a little further back along the
      // way, where it is larger still, so the next frames only reduce it.
      if (drawn > 1.0005) layOut(Math.max(0, t - .25));
      else if (drawn < .7) layOut(t);
      const b = base!;
      const sx = now.w / b.w, sy = now.h / b.h, k = now.width / b.width;
      const still = Math.abs(k - 1) < 1e-6 && Math.abs(sx - 1) < 1e-6 && Math.abs(now.x - b.x) + Math.abs(now.y - b.y) < .005;
      plate.style.transform = frame.style.transform = still ? '' : `translate3d(${px(now.x - b.x)}, ${px(now.y - b.y)}, 0) scale(${sx}, ${sy})`;
      picture.style.transform = still ? '' : `translate3d(${px(now.left / sx - b.left)}, ${px(now.top / sy - b.top)}, 0) scale(${k / sx}, ${k / sy})`;
      // The fades grow from the plate's edges; a phone's plate starts with its top and bottom already fading.
      fades.forEach((fade, i) => { fade.style.transform = i < 2 ? `scaleX(${t})` : `scaleY(${Math.max(t, start!.edge)})`; });
      if (!still) rest = window.setTimeout(() => { layOut(t); pose(t); }, 120);
    };
    const paint = () => {
      // Each half of the track keeps the original 160svh scroll distance.
      const opening = Math.min(progress * 2, 1);
      const next = Math.max(progress * 2 - 1, 0);
      if (next > 0) fetchWorld();
      const phase = motion.matches ? Number(opening >= .5) : opening;
      const advance = motion.matches ? (next < .2 ? 0 : next < .6 ? .38 : 1) : next;
      this.style.setProperty('--opening-phase', String(phase));
      this.style.setProperty('--lane-phase', String(advance));
      // The same travel the stylesheet derives (--travel).
      pose(Math.min(1, Math.max(0, phase * 1.3)));
      const reveal = Math.min(1, Math.max(0, (advance - .62) / .35));
      const frame = Math.floor(reveal * (frames.length - 1));
      if (frame !== lastFrame) {
        clip.setAttribute('d', frames[frame]);
        this.toggleAttribute('data-world-open', frame === frames.length - 1);
        lastFrame = frame;
      }
      intro.inert = phase >= .65;
      request.inert = phase < .65 || advance >= .2;
      follow.setAttribute('aria-hidden', String(advance < .2 || advance >= .54));
      lane.inert = advance < .56;
      intro.setAttribute('aria-hidden', String(intro.inert));
      request.setAttribute('aria-hidden', String(request.inert));
      lane.setAttribute('aria-hidden', String(lane.inert));
    };
    this.classList.add('js');
    const finishIntro = mountOpeningIntro(screen, new URLSearchParams(location.search).get('intro') === 'replay');
    // The sheet takes its size when the board lays it out, and again on every resize.
    const resize = new ResizeObserver(() => { measure(); paint(); });
    resize.observe(this);
    measure();
    paint();
    this.paintAt = value => {
      if (value === progress) return;
      progress = value;
      paint();
    };
    motion.addEventListener('change', paint);
    this.release = () => {
      finishIntro();
      motion.removeEventListener('change', paint);
      resize.disconnect();
      clearTimeout(rest);
      this.paintAt = undefined;
      this.classList.remove('js');
      for (const node of [plate, picture]) for (const p of [...boxes, 'transform'] as const) node.style[p] = '';
      for (const node of [gauge, frame]) node.remove();
      for (const img of [picture, world]) delete img.dataset.pending;
      this.style.removeProperty('--opening-phase');
      this.style.removeProperty('--lane-phase');
      this.removeAttribute('data-world-open');
      clip.removeAttribute('d');
      intro.inert = request.inert = lane.inert = false;
      intro.removeAttribute('aria-hidden');
      request.removeAttribute('aria-hidden');
      lane.removeAttribute('aria-hidden');
      follow.setAttribute('aria-hidden', 'true');
    };
  }

  disconnectedCallback() {
    this.release?.();
  }
};

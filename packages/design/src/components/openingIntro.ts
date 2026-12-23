import css from './intro.css?raw';
import tokens from '../../generated/tokens.css?raw';

const sessionKey = 'cataly:opening-intro:1';
const nothing = () => {};
// Abstract the two shapes on the original character: the C pin and hanging ruby.
/** The crescent pin and hanging jewel, one 96×92 tile; the board paper reuses it. */
export const markPath = 'M26 16a15 15 0 1 0 9 22A13 13 0 0 1 26 16ZM72 59l5 11-5 16-5-16zM72 45v9M12 67h7';
const engraving = (id: string) => `<svg aria-hidden="true" class="field"><defs><pattern id="${id}" width="96" height="92" patternUnits="userSpaceOnUse" patternTransform="rotate(-12)"><g fill="none" stroke="currentColor" stroke-width="1.4"><path d="${markPath}"/></g></pattern></defs><rect width="100%" height="100%" fill="url(#${id})"/></svg>`;
const strips = Array.from({ length: 5 }, (_, i) =>
  `<div class="strip" aria-hidden="true" style="--top:${i * 20 - .1}%;--bottom:${80 - i * 20 - .1}%;--exit:${i % 2 ? 102 : -102}%">${engraving(`jewels-${i}`)}<span class="signature">Cataly</span></div>`).join('');

/**
 * The first-visit loader as markup: a declarative shadow root, so a server
 * render paints it in the first frame and its animation starts before any
 * script runs. Set through innerHTML (Storybook), the template stays inert and
 * mountOpeningIntro attaches it.
 */
export const introHtml = `<div data-cataly-intro><template shadowrootmode="open"><style>${tokens.replace(':root', ':host')}${css}</style>${strips}<button type="button" class="skip">Skip intro</button></template></div>`;

// Decides once per page what the first frame shows and records it on <html>:
// whether the loader plays (CSS hides one that must not), and whether the
// visit lands deep (#a-chapter, or a place kept with the history entry), when the board stays out of view until the
// camera is there. Self-contained: it is also serialised into an inline
// <head> script that runs before the first paint.
function gate(): string {
  const root = document.documentElement;
  if (!root.dataset.intro) {
    // A reload or a step back returns to the kept place (board.js), which goes before the address.
    const kept = history.state?.place;
    const deep = Array.isArray(kept) ? kept[0] > 0 || kept[1] > .02 : Boolean(location.hash) && location.hash !== '#opening';
    if (deep) root.dataset.landing = 'deep';
    let play = !matchMedia('(prefers-reduced-motion: reduce)').matches && !document.hidden && !deep;
    const replay = new URLSearchParams(location.search).get('intro') === 'replay';
    try { if (play && !replay && sessionStorage.getItem('cataly:opening-intro:1')) play = false; } catch { /* Storage is optional. */ }
    root.dataset.intro = play ? 'play' : 'skip';
  }
  return root.dataset.intro;
}
/** The inline script for <head>: decides before the first paint, so a loader that will not play never shows. */
export const introGate = `(${gate})()`;

/** Run the loader on `root`, which holds introHtml; returns an early finish. */
export function mountOpeningIntro(root: HTMLElement, review = false): () => void {
  const host = root.querySelector<HTMLElement>(':scope > [data-cataly-intro]');
  if (!host) return nothing;
  // The decision belongs to this page load; a later mount (a remounted story) decides again.
  const play = gate() === 'play';
  delete document.documentElement.dataset.intro;
  const preference = root.closest('[data-reduced-motion]');
  if (!play || preference?.getAttribute('data-reduced-motion') === 'reduce' || scrollY > 2) { host.remove(); return nothing; }
  if (!host.shadowRoot) {
    const template = host.querySelector('template')!;
    host.attachShadow({ mode: 'open' }).append(template.content);
    template.remove();
  }
  const shadow = host.shadowRoot!;
  const skip = shadow.querySelector<HTMLButtonElement>('.skip')!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const controller = new AbortController();
  const options = { signal: controller.signal };
  const observer = new MutationObserver(() => { if (preference?.getAttribute('data-reduced-motion') === 'reduce') finish(); });
  if (preference) observer.observe(preference, { attributes: true, attributeFilter: ['data-reduced-motion'] });
  function finish() {
    if (controller.signal.aborted) return;
    controller.abort(); observer.disconnect(); clearTimeout(timer);
    const hadFocus = shadow.activeElement === skip;
    host!.remove();
    root.dispatchEvent(new Event('introdone', { bubbles: true }));
    if (hadFocus) root.closest('.fg-page')?.querySelector<HTMLAnchorElement>('header a')?.focus({ preventScroll: true });
  }
  // The animation may have started (or ended) before this script ran: follow
  // the animation itself, with a safety cutoff at its computed remaining time.
  const unfold = shadow.querySelector('.strip')?.getAnimations().find(a => (a as CSSAnimation).animationName === 'unfold');
  unfold?.finished.then(finish, nothing);
  const runtime = getComputedStyle(host).getPropertyValue('--component-intro-runtime').trim();
  const total = Number.parseFloat(runtime) * (runtime.endsWith('ms') ? 1 : 1000);
  const timer = window.setTimeout(finish, Math.max(0, total - Number(unfold?.currentTime ?? 0)) + 100);
  skip.addEventListener('click', finish, options);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' || e.key === 'Tab') finish(); }, options);
  window.addEventListener('scroll', finish, { ...options, passive: true });
  document.addEventListener('pointerdown', e => { if (!e.composedPath().includes(skip)) finish(); }, { ...options, capture: true });
  reduced.addEventListener('change', e => { if (e.matches) finish(); }, options);
  document.addEventListener('visibilitychange', () => { if (document.hidden) finish(); }, options);
  window.addEventListener('pagehide', finish, options);
  try { if (!review) sessionStorage.setItem(sessionKey, 'seen'); } catch { /* The visit still works. */ }
  return finish;
}

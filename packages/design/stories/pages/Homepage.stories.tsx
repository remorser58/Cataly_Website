import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import Homepage from '../../src/components/Homepage';

const meta = {
  title: 'Pages/Homepage',
  component: Homepage,
  parameters: { layout: 'fullscreen' },
  // Each story is a visit of its own: the place the last one left in the history entry (board.js) is not where the next begins.
  beforeEach: () => { history.replaceState(null, ''); },
} satisfies Meta<typeof Homepage>;
export default meta;
type Story = StoryObj<typeof meta>;

/** The board, once its camera stands and the first visit's loader has gone. */
const ready = (canvasElement: HTMLElement) => waitFor(() => {
  const stage = canvasElement.querySelector<HTMLElement>('.cv-stage[data-settled]');
  if (!stage || canvasElement.querySelector('[data-cataly-intro]')) throw new Error('board not ready');
  return stage;
}, { timeout: 8000 });

/** On the closing board a thumb can meet every sheet, and the invitation lies whole between the bar and the foot. */
const closes = async (canvasElement: HTMLElement, stage: HTMLElement) => {
  window.scrollTo(0, document.documentElement.scrollHeight);
  await waitFor(() => expect(stage.dataset.at).toBe('start'), { timeout: 5000 });
  for (const sheet of canvasElement.querySelectorAll('.cv-atlas a')) {
    const { width, height } = sheet.getBoundingClientRect();
    await expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
  }
  const { top, bottom } = canvasElement.querySelector('.fg-closing')!.getBoundingClientRect();
  await expect(top).toBeGreaterThanOrEqual(canvasElement.querySelector('.cv-bar')!.getBoundingClientRect().bottom);
  await expect(bottom).toBeLessThanOrEqual(window.innerHeight);
};

/** The full page at full length. Scroll the canvas to move the camera across the board. */
export const Full: Story = {
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    await expect(page.getByRole('heading', { name: 'Cataly', level: 1 })).toBeInTheDocument();
    await expect(page.getByRole('link', { name: 'Install' })).toBeVisible();
  },
};

/** The guide: the jewel goes on to the part it names, the map opens the whole board, a sheet on it is the way back in. */
export const Guide: Story = {
  play: async ({ canvasElement }) => {
    const page = within(canvasElement), stage = await ready(canvasElement);
    window.scrollTo(0, 0);
    await waitFor(() => expect(stage.dataset.at).toBe('opening'));
    const jewel = await page.findByRole('button', { name: /^Next: / });
    const first = jewel.getAttribute('aria-label');
    await userEvent.click(jewel);
    // The first press plays the way there; pressed again it is simply there.
    await userEvent.click(jewel);
    await waitFor(() => expect(jewel.getAttribute('aria-label')).not.toBe(first), { timeout: 5000 });
    await expect(window.scrollY).toBeGreaterThan(0);

    await userEvent.click(page.getByRole('link', { name: 'See the whole board' }));
    await waitFor(() => expect(stage.dataset.at).toBe('start'), { timeout: 5000 });
    const board = await page.findByRole('navigation', { name: 'Sheets on the board' });
    await waitFor(() => expect(board.inert).toBe(false), { timeout: 5000 });
    const sheets = within(board).getAllByRole('link');
    await expect(sheets).toHaveLength(9);
    await userEvent.click(sheets[4]);
    await waitFor(() => expect(`#${stage.dataset.at}`).toBe(sheets[4].getAttribute('href')), { timeout: 5000 });
  },
};

/** The page scrolls for the reader only until they do something themselves: a step back in the history, or a key. */
export const TakenBack: Story = {
  play: async ({ canvasElement }) => {
    await ready(canvasElement);
    window.scrollTo(0, 0);
    const jewel = await within(canvasElement).findByRole('button', { name: /^Next: / });
    const stands = async () => {
      const y = window.scrollY;
      for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
      await expect(window.scrollY).toBe(y);
    };
    await userEvent.click(jewel);
    await waitFor(() => expect(window.scrollY).toBeGreaterThan(0));
    window.dispatchEvent(new PopStateEvent('popstate', { state: { place: [0, 0] } }));
    await expect(window.scrollY).toBe(0);
    await stands();
    await userEvent.click(jewel);
    await waitFor(() => expect(window.scrollY).toBeGreaterThan(0));
    await userEvent.keyboard('{ArrowUp}');
    await stands();
  },
};

/** An entry of the history may hold what another version of the page left there: the address says where to go then. */
export const NoPlace: Story = {
  play: async ({ canvasElement }) => {
    const stage = await ready(canvasElement), address = location.pathname + location.search;
    try {
      for (const [hash, there] of [['', 'opening'], ['#lanes', 'lanes']]) {
        history.replaceState(null, '', address + hash);
        for (const place of [42, {}, 'x', [0], [99, .5], [0, 450], [0, NaN]]) {
          window.scrollTo(0, document.documentElement.scrollHeight);
          await waitFor(() => expect(stage.dataset.at).toBe('start'), { timeout: 5000 });
          window.dispatchEvent(new PopStateEvent('popstate', { state: { place } }));
          await expect(stage.dataset.at).toBe(there);
        }
      }
    } finally {
      history.replaceState(null, '', address);
    }
  },
};

/** A window that only grows narrower takes no scroll back from the reader, not even one the camera is still on its way to. */
export const Narrowed: Story = {
  play: async ({ canvasElement }) => {
    const stage = await ready(canvasElement), unit = Number(canvasElement.querySelector<HTMLElement>('.cv-track')!.dataset.unit);
    window.scrollTo(0, 0);
    await waitFor(() => expect(stage.dataset.at).toBe('opening'));
    await waitFor(() => expect(stage).toHaveAttribute('data-settled'));
    try {
      window.scrollTo(0, unit);
      stage.style.right = '40px';
      await waitFor(() => expect(stage).not.toHaveAttribute('data-settled'));
      await waitFor(() => expect(stage).toHaveAttribute('data-settled'), { timeout: 5000 });
      await expect(window.scrollY).toBeCloseTo(unit, 0);
    } finally {
      stage.style.right = '';
    }
  },
};

/** While a move runs only transforms and opacities change, on boxes of their own: nothing has the page laid out or restyled as a whole. */
export const Moving: Story = {
  play: async ({ canvasElement }) => {
    const stage = await ready(canvasElement), track = canvasElement.querySelector<HTMLElement>('.cv-track')!;
    const [, , start, length] = (JSON.parse(track.dataset.segments!) as [string, string, number, number][]).find(([kind, id]) => kind === 'travel' && id === 'lanes')!;
    const to = async (u: number) => {
      window.scrollTo(0, (start + length * u) * Number(track.dataset.unit));
      await waitFor(() => expect(stage).not.toHaveAttribute('data-settled'));
      await waitFor(() => expect(stage).toHaveAttribute('data-settled'), { timeout: 5000 });
    };
    const styles = (text: string | null) => Object.assign(document.createElement('i').style, { cssText: text ?? '' });
    const moved = new Set<Element>(), others = new Set<string>();
    const watch = new MutationObserver(records => {
      for (const { target, attributeName, oldValue } of records) {
        const el = target as HTMLElement, name = el.getAttribute('class') ?? el.localName;
        if (attributeName === 'inert') { others.add(`${name}: inert`); continue; }
        const was = styles(oldValue), is = styles(el.getAttribute('style'));
        for (const property of new Set([...was, ...is])) {
          if (was.getPropertyValue(property) === is.getPropertyValue(property)) continue;
          // The verdict's own steps are shares of the move that its opacities are made of (verdict.css).
          if (property.startsWith('--vd-')) continue;
          // A shape inside a drawing is laid out again whenever it moves.
          if (['transform', 'opacity'].includes(property) && !(target as SVGElement).ownerSVGElement) moved.add(el); else others.add(`${name}: ${property}`);
        }
      }
    });
    await to(.3);
    watch.observe(document.documentElement, { subtree: true, attributes: true, attributeOldValue: true, attributeFilter: ['style', 'inert'] });
    try {
      // Past the middle, where the next sheet takes over.
      await to(.6);
      await expect(stage.dataset.at).toBe('proof');
      // And meanwhile no sheet takes input, wherever it lies.
      for (const sheet of canvasElement.querySelectorAll('.cv-spread')) await expect(sheet.closest('[inert]')).not.toBeNull();
    } finally {
      watch.disconnect();
    }
    await expect(moved.size).toBeGreaterThan(5);
    await expect([...others]).toEqual([]);
  },
};

/** Zoomed in and out again, the reader is at the same sheet, and what they did there in between is still done. */
export const Zoomed: Story = {
  play: async ({ canvasElement }) => {
    const page = within(canvasElement), stage = await ready(canvasElement), root = canvasElement.querySelector<HTMLElement>('.fg-page')!;
    const track = canvasElement.querySelector<HTMLElement>('.cv-track')!;
    const [, , start, length] = (JSON.parse(track.dataset.segments!) as [string, string, number, number][]).find(([kind, id]) => kind === 'dwell' && id === 'lanes')!;
    window.scrollTo(0, (start + length * .1) * Number(track.dataset.unit));
    await waitFor(() => expect(stage.dataset.at).toBe('lanes'));
    // What fieldGuide.js asks for the size of the screen, as a zoom to 400% leaves it.
    const screen = root.querySelector<HTMLElement>('.cv-screen')!;
    const turn = (zoomed: boolean) => { screen.style.cssText = zoomed ? 'width: 320px; height: 256px' : ''; window.dispatchEvent(new Event('resize')); };
    turn(true);
    await expect(root).toHaveAttribute('data-plain');
    await waitFor(() => expect(root.dataset.at).toBe('lanes'));
    await userEvent.click(page.getByRole('radio', { name: 'Thread' }));
    turn(false);
    await expect(root).not.toHaveAttribute('data-plain');
    await expect(stage.dataset.at).toBe('lanes');
    await expect(page.getByRole('radio', { name: 'Thread' })).toBeChecked();
    await expect(root.querySelector('.ln-part[data-on]')).toBe(root.querySelector('.ln-part:last-child'));
    // Back on the board at another sheet, if only the opening, the scroll tells the lane again.
    turn(true);
    window.scrollTo(0, 0);
    await waitFor(() => expect(root.dataset.at).toBe('opening'));
    turn(false);
    await expect(stage.dataset.at).toBe('opening');
    await expect(root.querySelector('.ln-part[data-on]')).toBe(root.querySelector('.ln-part'));
    // Nothing changes over under a writing hand: the page answers the zoom once the writing is left.
    turn(true);
    const goal = page.getByRole('textbox', { name: 'Outcome' });
    goal.focus();
    turn(false);
    await expect(root).toHaveAttribute('data-plain');
    goal.blur();
    await waitFor(() => expect(root).not.toHaveAttribute('data-plain'), { timeout: 3000 });
  },
};

/** A finger in place of the mouse. */
const byFinger = () => {
  const real = window.matchMedia;
  window.matchMedia = query => query === '(pointer: coarse)' ? Object.assign(new EventTarget(), { media: query, matches: true, onchange: null, addListener() {}, removeListener() {} }) as MediaQueryList : real.call(window, query);
  return () => { window.matchMedia = real; };
};

/** Some phones make the page itself lower for their keyboard. It comes and goes over a brief being written, and nothing changes over for it. */
export const Keyboard: Story = {
  beforeEach: byFinger,
  play: async ({ canvasElement }) => {
    const stage = await ready(canvasElement), root = canvasElement.querySelector<HTMLElement>('.fg-page')!, screen = root.querySelector<HTMLElement>('.cv-screen')!;
    const height = async (px: string) => { screen.style.height = px; for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame); };
    let changes = 0;
    const watch = new MutationObserver(() => { changes++; });
    try {
      const goal = canvasElement.querySelector<HTMLTextAreaElement>('#cti-goal')!;
      const track = canvasElement.querySelector<HTMLElement>('.cv-track')!;
      const [, , start, length] = (JSON.parse(track.dataset.segments!) as [string, string, number, number][]).find(([kind, id]) => kind === 'dwell' && id === 'example')!;
      window.scrollTo(0, (start + length * .5) * Number(track.dataset.unit));
      await waitFor(() => expect(stage.dataset.at).toBe('example'));
      await waitFor(() => expect(stage).toHaveAttribute('data-settled'));
      watch.observe(root, { attributes: true, attributeFilter: ['data-plain'] });
      goal.focus();
      await expect(document.activeElement).toBe(goal);
      await height('220px');
      // The keyboard stays up for longer than a size has to stand (STOOD, fieldGuide.js).
      await new Promise(resolve => setTimeout(resolve, 450));
      await expect(changes).toBe(0);
      goal.blur();
      // It goes a moment after the writing is left.
      await height('220px');
      await height('');
      await expect(changes).toBe(0);
      // The next size that is really too small is the first change there is.
      await height('220px');
      await waitFor(() => expect(root).toHaveAttribute('data-plain'), { timeout: 3000 });
      await expect(changes).toBe(1);
      await waitFor(() => expect(root.dataset.at).toBe('example'));
    } finally {
      watch.disconnect();
      screen.style.height = '';
    }
  },
};

/** A phone being turned passes through sizes it does not keep. One that stands changes the page over, at the place the reader had before. */
export const Turned: Story = {
  beforeEach: byFinger,
  play: async ({ canvasElement }) => {
    const stage = await ready(canvasElement), root = canvasElement.querySelector<HTMLElement>('.fg-page')!, screen = root.querySelector<HTMLElement>('.cv-screen')!;
    const track = canvasElement.querySelector<HTMLElement>('.cv-track')!;
    const [, , start, length] = (JSON.parse(track.dataset.segments!) as [string, string, number, number][]).find(([kind, id]) => kind === 'dwell' && id === 'lanes')!;
    window.scrollTo(0, (start + length * .1) * Number(track.dataset.unit));
    await waitFor(() => expect(stage.dataset.at).toBe('lanes'));
    const size = async (small: boolean) => { screen.style.cssText = small ? 'width: 402px; height: 292px' : ''; for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame); };
    let changes = 0;
    const watch = new MutationObserver(() => { changes++; });
    watch.observe(root, { attributes: true, attributeFilter: ['data-plain'] });
    try {
      await size(true);
      await size(false);
      await size(true);
      await waitFor(() => expect(root).toHaveAttribute('data-plain'), { timeout: 3000 });
      await expect(changes).toBe(1);
      await waitFor(() => expect(root.dataset.at).toBe('lanes'));
      // What the document shows meanwhile, laid out for another size, is not where the reader was.
      await size(false);
      window.scrollTo(0, 0);
      await waitFor(() => expect(root).not.toHaveAttribute('data-plain'), { timeout: 3000 });
      await expect(stage.dataset.at).toBe('lanes');
    } finally {
      watch.disconnect();
      screen.style.cssText = '';
    }
  },
};

/** On a screen too small for a sheet (a page zoomed to 400%) the same sheets follow one another as a plain document. */
export const Cramped: Story = {
  parameters: { viewport: { options: { cramped: { name: 'Zoomed to 400%', styles: { width: '320px', height: '256px' } } } } },
  globals: { viewport: { value: 'cramped', isRotated: false } },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement), root = canvasElement.querySelector<HTMLElement>('.fg-page')!;
    await expect(root).toHaveAttribute('data-plain');
    // What the board keeps out of reach between its moves is all there: both actions of the opening, every beat, the invitation.
    await expect(root.querySelectorAll('main [inert]:not(.cv-atlas)')).toHaveLength(0);
    for (const name of ['Give it a goal.', 'A lane opens.', 'Check where it runs', 'More machines, one hub.', 'Give Cataly its first goal.']) {
      await expect(page.getByRole('heading', { name })).toBeVisible();
    }
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
    // An instrument works by hand as it does on the board.
    await userEvent.click(page.getByRole('button', { name: 'Hold' }));
    await expect(root.dataset.decision).toBe('held');
  },
};

/** A wide window only a few lines high is that document too: what is read stands right of its picture, and the first window holds the name whole. */
export const Low: Story = {
  parameters: { viewport: { options: { low: { name: 'A few lines high', styles: { width: '1000px', height: '240px' } } } } },
  globals: { viewport: { value: 'low', isRotated: false } },
  play: async ({ canvasElement }) => {
    const root = canvasElement.querySelector<HTMLElement>('.fg-page')!;
    await expect(root).toHaveAttribute('data-plain');
    await document.fonts.ready;
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
    const box = (part: Element, selector: string) => part.querySelector(selector)!.getBoundingClientRect();
    await expect(box(root, '.description').bottom).toBeLessThanOrEqual(window.innerHeight);
    for (const sheet of root.querySelectorAll('.fg-chapter')) {
      await expect(box(sheet, '.fg-head').right).toBeLessThanOrEqual(box(sheet, '.fg-art').left);
    }
  },
};

/** The shortest narrow window that still has the board: the jewel hangs whole from the name. */
export const Shortest: Story = {
  parameters: { viewport: { options: { shortest: { name: 'Shortest board', styles: { width: '400px', height: '540px' } } } } },
  globals: { viewport: { value: 'shortest', isRotated: false } },
  play: async ({ canvasElement }) => {
    const stage = await ready(canvasElement);
    window.scrollTo(0, 0);
    await waitFor(() => expect(stage.dataset.at).toBe('opening'));
    await document.fonts.ready;
    await expect(canvasElement.querySelector('.cv-gem')!.getBoundingClientRect().bottom).toBeLessThanOrEqual(window.innerHeight);
    await closes(canvasElement, stage);
  },
};

/** The lowest window that still has it: a phone on its side, under its browser's bars and tabs. */
export const Lowest: Story = {
  parameters: { viewport: { options: { lowest: { name: 'Lowest board', styles: { width: '640px', height: '264px' } } } } },
  globals: { viewport: { value: 'lowest', isRotated: false } },
  play: async ({ canvasElement }) => {
    const stage = await ready(canvasElement);
    await document.fonts.ready;
    await closes(canvasElement, stage);
  },
};

/** The last stop: the whole board beside the invitation to install. */
export const Closing: Story = {
  play: async ({ canvasElement }) => {
    const stage = await ready(canvasElement);
    window.scrollTo(0, document.documentElement.scrollHeight);
    await waitFor(() => expect(stage.dataset.at).toBe('start'), { timeout: 5000 });
    const closing = canvasElement.querySelector<HTMLElement>('.fg-closing')!;
    await waitFor(() => expect(getComputedStyle(closing).opacity).toBe('1'));
    await expect(within(closing).getByRole('button', { name: 'Copy command: npm' })).toBeVisible();
    // A phone may tell only later how much of the screen its toolbars cover: the board keeps to what is left.
    const root = canvasElement.querySelector<HTMLElement>('.fg-page')!, foot = () => Math.max(...[...canvasElement.querySelectorAll('.cv-atlas a')].map(sheet => sheet.getBoundingClientRect().bottom));
    await expect(foot()).toBeLessThanOrEqual(window.innerHeight);
    try {
      root.style.setProperty('--sheet-hidden', '30vh');
      await waitFor(() => expect(foot()).toBeLessThanOrEqual(window.innerHeight * .7));
    } finally {
      root.style.removeProperty('--sheet-hidden');
    }
  },
};

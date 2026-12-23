import { useLayoutEffect, useRef } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, spyOn, userEvent, waitFor, within } from 'storybook/test';
import '../../src/docs/docs.css';
import { commandHtml, copyKey } from '../../src/components/copyKey.js';
import { mapHtml, mountDocs } from '../../src/docs/docs.js';

const commands = [['npm', 'npm install --global cataly'], ['Bun', 'bun add --global cataly']];
const sections = ['Where does Cataly run?', 'Requirements', 'Install', 'First setup', 'Next'].map((title, i) => ({ id: `section-${i}`, title }));
const prose = 'You send requests from a chat room. The hub and the coding sessions it starts run on your own computer, with your accounts and your permissions. ';
const page = (prose: string) => `<div class="doc-page">${mapHtml(sections, 'en')}<main class="doc" id="content">
  <h1>How to install and set up Cataly</h1><p>${prose}</p>
  ${sections.map(({ id, title }) => `<h2 id="${id}">${title}</h2>${title === 'Install' ? commands.map(([name, command]) => `<div class="doc-command"><pre>${commandHtml(command)}</pre>${copyKey(command, name)}</div>`).join('') : ''}${title === 'Next' || !prose ? '' : `<p>${prose.repeat(5)}</p>`.repeat(3)}`).join('')}
</main></div><span class="doc-status" role="status"></span>`;

/** A documentation page as the site's DocLayout puts it together. */
function Documentation({ text }: { text: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => mountDocs(ref.current!), []);
  return <div ref={ref} className="doc-site" dangerouslySetInnerHTML={{ __html: page(text) }} />;
}

const meta = {
  title: 'Pages/Documentation',
  component: Documentation,
  parameters: { layout: 'fullscreen' },
  args: { text: prose },
} satisfies Meta<typeof Documentation>;
export default meta;
type Story = StoryObj<typeof meta>;

/** The map follows the page to its very end, and a section picked on it is the one that is read. */
export const Map: Story = {
  play: async ({ canvasElement }) => {
    const map = within(canvasElement).getByRole('navigation', { name: 'On this page' }), list = map.querySelector<HTMLElement>('.doc-sections')!;
    const here = () => map.querySelector('[aria-current="location"]')?.textContent;
    window.scrollTo(0, 0);
    await waitFor(() => expect(here()).toBeUndefined());
    // Late type makes the page longer: the end is wherever it is by now.
    await waitFor(() => {
      window.scrollTo(0, document.documentElement.scrollHeight);
      expect(here()).toBe('Next');
    }, { timeout: 5000 });
    // Without a margin to stand in, the thread opens from the bar and closes on a choice.
    const bar = map.querySelector<HTMLElement>('.doc-here')!, opens = bar.checkVisibility();
    if (opens) {
      await expect(bar).toHaveTextContent('Next');
      await userEvent.click(bar);
      await expect(list.matches(':popover-open')).toBe(true);
    }
    // Following the link for real would take the test runner's own page away with it:
    // the reader is brought to the heading by the rule the browser follows for one.
    canvasElement.addEventListener('click', event => {
      event.preventDefault();
      document.getElementById((event.target as HTMLAnchorElement).hash.slice(1))!.scrollIntoView();
    }, { once: true });
    await userEvent.click(within(list).getByRole('link', { name: 'Requirements' }));
    await waitFor(() => expect(here()).toBe('Requirements'));
    await expect(list.matches(':popover-open')).toBe(false);
    const heading = within(canvasElement).getByRole('heading', { name: 'Requirements' }).getBoundingClientRect();
    await expect(heading.top).toBeGreaterThanOrEqual(opens ? bar.getBoundingClientRect().bottom : 0);
    await expect(heading.top).toBeLessThan(window.innerHeight / 4);
  },
};

/** A page that is on screen whole has no place in it to tell. */
export const Whole: Story = {
  args: { text: '' },
  parameters: { viewport: { options: { tall: { name: 'Tall', styles: { width: '1440px', height: '1400px' } } } } },
  globals: { viewport: { value: 'tall', isRotated: false } },
  play: async ({ canvasElement }) => {
    const map = within(canvasElement).getByRole('navigation', { name: 'On this page' });
    await waitFor(() => expect(map.querySelector<HTMLElement>('.doc-drawn')!.style.height).not.toBe(''));
    await expect(document.documentElement.scrollHeight).toBeLessThanOrEqual(window.innerHeight);
    await expect(map.querySelector('[aria-current]')).toBeNull();
    await expect(map.querySelector('[data-read]')).toBeNull();
  },
};

/** Two commands taken one after the other: the first key coming to rest does not talk over the second, not even where both were refused in the same words. */
export const TwoCommands: Story = {
  play: async ({ canvasElement }) => {
    const [first, second] = within(canvasElement).getAllByRole('button', { name: /^Copy command/ }), status = within(canvasElement).getByRole('status');
    const write = spyOn(navigator.clipboard, 'writeText');
    try {
      for (const answer of ['copied', 'selected']) {
        if (answer === 'copied') write.mockResolvedValue(undefined); else write.mockRejectedValue(new DOMException('refused', 'NotAllowedError'));
        await userEvent.click(first);
        await waitFor(() => expect(first).toHaveAttribute('data-answer', answer));
        const saidThen = new Promise(done => new MutationObserver((_, seen) => { if (!first.hasAttribute('data-answer')) { seen.disconnect(); done(status.textContent); } }).observe(first, { attributes: true, attributeFilter: ['data-answer'] }));
        await userEvent.click(second);
        await waitFor(() => expect(second).toHaveAttribute('data-answer', answer));
        const said = status.textContent;
        await expect(said).not.toBe('');
        await expect(await saidThen).toBe(said);
        await waitFor(() => expect(second).not.toHaveAttribute('data-answer'), { timeout: 4000 });
        await expect(status).toBeEmptyDOMElement();
      }
    } finally {
      write.mockRestore();
    }
  },
};

/** Opened on a slow line, before the script has come, the thread hangs from the foot of the bar as soon as it has. */
export const OpenedEarly: Story = {
  // The page as the server sends it, under the site's bar.
  render: ({ text }) => <div className="doc-site"><header style={{ height: '12rem' }} /><div dangerouslySetInnerHTML={{ __html: page(text) }} /></div>,
  parameters: { viewport: { options: { narrow: { name: 'Narrow', styles: { width: '390px', height: '844px' } } } } },
  globals: { viewport: { value: 'narrow', isRotated: false } },
  play: async ({ canvasElement }) => {
    const root = canvasElement.querySelector<HTMLElement>('.doc-site')!, bar = root.querySelector('.doc-map')!, list = root.querySelector<HTMLElement>('.doc-sections')!;
    window.scrollTo(0, 0);
    await userEvent.click(root.querySelector('.doc-here')!);
    await expect(list.matches(':popover-open')).toBe(true);
    const stop = mountDocs(root);
    try {
      await waitFor(() => expect(Math.round(list.getBoundingClientRect().top)).toBe(Math.round(bar.getBoundingClientRect().bottom)));
      await expect(bar.getBoundingClientRect().bottom).toBeGreaterThan(200);
    } finally {
      stop();
      list.hidePopover();
    }
  },
};

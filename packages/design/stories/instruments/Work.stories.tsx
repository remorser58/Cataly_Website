import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fireEvent, userEvent, waitFor, within } from 'storybook/test';
import Sheet from '../../src/components/Sheet';
import { mountInstruments } from '../../src/fieldGuide/sheet.js';
import { release, tell } from '../../src/fieldGuide/instruments/stage.js';

const meta = { title: 'Instruments/Work', component: Sheet, parameters: { layout: 'fullscreen' } } satisfies Meta<typeof Sheet>;
export default meta;
type Story = StoryObj<typeof meta>;

const one = (root: HTMLElement, selector: string) => root.querySelector<HTMLElement>(selector)!;
const middle = (node: Element) => {
  const { left, top, width, height } = node.getBoundingClientRect();
  return { clientX: left + width / 2, clientY: top + height / 2 };
};
/** A mouse with its button down, as the page hears it. */
const pointer = (at: { clientX: number, clientY: number }) => ({ ...at, pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0, buttons: 1 });
/** Takes hold of a node and carries it by (dx, dy), without letting go. */
async function carry(node: HTMLElement, dx: number, dy: number) {
  const { clientX, clientY } = middle(node), at = (k: number) => pointer({ clientX: clientX + dx * k, clientY: clientY + dy * k });
  await fireEvent.pointerDown(node, at(0));
  for (const k of [.1, .3, .7, 1]) await fireEvent.pointerMove(node, at(k));
  return { ...at(1), buttons: 0 };
}
async function dragTo(node: HTMLElement, target: Element) {
  const from = middle(node), to = middle(target);
  await fireEvent.pointerUp(node, await carry(node, to.clientX - from.clientX, to.clientY - from.clientY));
}

/** A strip of the picture, its key and what is read about it are one choice. */
export const Lanes: Story = {
  args: { id: 'lanes' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const up = () => ['.ln-strip', '.negative', '.ln-part'].map(part =>
      [...canvasElement.querySelectorAll(`#lanes ${part}`)].findIndex(node => node.hasAttribute('data-on')));
    await expect(up()).toEqual([0, 0, 0]);
    await userEvent.click(canvas.getByRole('radio', { name: 'Done checks' }));
    await expect(canvas.getByRole('radio', { name: 'Done checks' })).toBeChecked();
    await expect(up()).toEqual([2, 2, 2]);
    await userEvent.keyboard('{ArrowRight}');
    await expect(canvas.getByRole('radio', { name: 'Thread' })).toBeChecked();
    await expect(up()).toEqual([3, 3, 3]);
  },
};

/** The record keeps what was found on every claim looked at; once all have been, Cataly's word stands. */
export const Evidence: Story = {
  args: { id: 'proof' },
  play: async ({ canvasElement }) => {
    const record = one(canvasElement, '[data-instrument="proof"]');
    const claims = within(record).getAllByRole('radio');
    const found = () => [...record.querySelectorAll<HTMLElement>('.pf-report > .pf-rows b')].map(cell => cell.dataset.tone);
    await expect(claims).toHaveLength(3);
    // The lens itself, dragged onto the last claim.
    await dragTo(one(canvasElement, '.pf-lens'), claims[2].parentElement!.querySelector('b')!);
    await expect(claims[2]).toBeChecked();
    await expect(found()).toEqual([undefined, undefined, 'warn']);
    await expect(record).not.toHaveAttribute('data-called');
    // The other two by their rows.
    await userEvent.click(claims[0]);
    await userEvent.click(claims[1]);
    await expect(found()).toEqual(['ok', 'ok', 'warn']);
    await expect(record).toHaveAttribute('data-called');
  },
};

/** The card's keys: a decision runs its check, pressed again it is taken back. */
export const Approval: Story = {
  args: { id: 'control' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement), card = one(canvasElement, '[data-instrument="approval"]');
    const approve = canvas.getByRole('button', { name: 'Approve' }), hold = canvas.getByRole('button', { name: 'Hold' });
    await userEvent.click(approve);
    await expect(approve).toHaveAttribute('aria-pressed', 'true');
    await waitFor(() => expect(card.dataset.state).toBe('failed'), { timeout: 5000 });
    await userEvent.click(approve);
    await expect(card.dataset.state).toBe('ready');
    await userEvent.click(hold);
    await expect(card.dataset.state).toBe('held');
    await expect(hold).toHaveAttribute('aria-pressed', 'true');
    await expect(approve).toHaveAttribute('aria-pressed', 'false');
  },
};

/** A hand on her palm approves only if it stays, and never over a decision made meanwhile. */
export const ApprovalByHand: Story = {
  args: { id: 'control' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement), card = one(canvasElement, '[data-instrument="approval"]'), palm = one(canvasElement, '.cr-palm');
    const at = pointer(middle(palm));
    await fireEvent.pointerDown(palm, at);
    await expect(palm).toHaveAttribute('data-held');
    await fireEvent.pointerUp(palm, at);
    await expect(palm).not.toHaveAttribute('data-held');
    await expect(card.dataset.state).toBe('ready');

    await fireEvent.pointerDown(palm, at);
    await userEvent.click(canvas.getByRole('button', { name: 'Hold' }));
    await expect(palm).not.toHaveAttribute('data-held');
    await expect(card.dataset.state).toBe('held');
    await fireEvent.pointerUp(palm, at);
    await userEvent.click(canvas.getByRole('button', { name: 'Hold' }));
    await expect(card.dataset.state).toBe('ready');

    await fireEvent.pointerDown(palm, at);
    await waitFor(() => expect(card.dataset.state).not.toBe('ready'), { timeout: 3000 });
    await fireEvent.pointerUp(palm, at);
    await waitFor(() => expect(card.dataset.state).toBe('failed'), { timeout: 5000 });
  },
};

/** Three looks and one post: the room and the tower's lamp stay dark until there is something to say. */
export const Ops: Story = {
  args: { id: 'ops' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement), watch = one(canvasElement, '[data-instrument="ops"]'), lamp = one(canvasElement, '#ops .fg-light');
    const tape = canvas.getByRole<HTMLInputElement>('slider', { name: 'Time on the watch' });
    // Two quick steps are two steps: the dial is where it was sent before the watch has got there.
    for (const minute of ['05', '10']) {
      await fireEvent.input(tape, { target: { value: String(tape.valueAsNumber + 5) } });
      await expect(tape.getAttribute('aria-valuetext')).toMatch(new RegExp(`^09:${minute}`));
    }
    await waitFor(() => expect(one(canvasElement, '.ci-time')).toHaveTextContent('09:10'), { timeout: 3000 });
    await expect(tape).toHaveValue('10');
    await expect(watch).not.toHaveAttribute('data-posted');
    await expect(lamp).not.toHaveAttribute('data-lit');
    // Played from here, the watch runs to its end by itself.
    await userEvent.click(canvas.getByRole('button', { name: 'Play the watch' }));
    await expect(watch).toHaveAttribute('data-playing');
    await waitFor(() => expect(watch).toHaveAttribute('data-posted'), { timeout: 6000 });
    await expect(lamp).toHaveAttribute('data-lit');
    await waitFor(() => expect(watch).not.toHaveAttribute('data-playing'), { timeout: 3000 });
    // What was read out belongs to the reader's own doing, not to the story the scroll tells next.
    const said = one(canvasElement, '#ops output');
    await expect(said).toHaveTextContent('09:15');
    release(watch);
    await expect(said).toBeEmptyDOMElement();
  },
};

/** A lane waits for a machine that is off, runs once it is up, and goes on with the same session when it comes back. */
export const Workers: Story = {
  args: { id: 'workers' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement), bay = one(canvasElement, '[data-instrument="workers"]');
    const remote = canvas.getByRole('radio', { name: /^Remote/ }), power = canvas.getByRole('switch', { name: 'Remote machine online' });
    const session = () => one(canvasElement, '#workers .ci-detail').textContent!.match(/Session \d+/)?.[0];
    await expect(bay.dataset.route).toBe('');
    // The plug, taken to the machine that is off.
    await dragTo(one(canvasElement, '.ci-plug'), remote.nextElementSibling!);
    await expect(remote).toBeChecked();
    await expect(bay.dataset.route).toBe('waiting');
    await expect(session()).toBeUndefined();
    await userEvent.click(power);
    await expect(power).toBeChecked();
    await expect(bay.dataset.route).toBe('running');
    const first = session();
    await userEvent.click(power);
    await expect(bay.dataset.route).toBe('waiting');
    await userEvent.click(power);
    await expect(bay.dataset.route).toBe('running');
    await expect(session()).toBe(first);
    // Another machine is another session.
    await userEvent.click(canvas.getByRole('radio', { name: /^Local/ }));
    await expect(bay.dataset.route).toBe('running');
    await expect(session()).not.toBe(first);
  },
};

/** A thumb that scrolls the page from an instrument leaves its story to the scroll; one that runs along it takes it over. */
export const SwipedPast: Story = {
  args: { id: 'lanes' },
  render: () => <>{['example', 'lanes', 'ops'].map(id => <Sheet key={id} id={id} />)}</>,
  play: async ({ canvasElement }) => {
    const [brief, lane, watch] = ['example', 'lanes', 'ops'].map(id => one(canvasElement, `[data-instrument="${id}"]`));
    const strips = one(canvasElement, '.ln-strips'), tape = one(canvasElement, '.ci-tape');
    const ends = () => [brief.hasAttribute('data-sealed'), lane.lastElementChild!.hasAttribute('data-on'), watch.hasAttribute('data-posted')];
    // The browser takes a swipe up for its scroll.
    for (const node of [brief.children[1] as HTMLElement, strips, tape]) await fireEvent.pointerCancel(node, await carry(node, 12, -90));
    for (const instrument of [brief, lane, watch]) tell(instrument, 1);
    await expect(ends()).toEqual([true, true, true]);
    for (const instrument of [brief, lane, watch]) tell(instrument, 0);
    await expect(ends()).toEqual([false, false, false]);
    for (const node of [strips, tape]) await fireEvent.pointerUp(node, await carry(node, -40, 6));
    for (const instrument of [lane, watch]) tell(instrument, 1);
    await expect(ends()).toEqual([false, false, false]);
  },
};

/** Pressed on a strip and let go beside it, the mouse is only passing when it comes back. */
export const SlippedOff: Story = {
  args: { id: 'lanes' },
  play: async ({ canvasElement }) => {
    const strips = one(canvasElement, '.ln-strips'), { left, right, top } = strips.getBoundingClientRect();
    const up = () => [...canvasElement.querySelectorAll('.ln-part')].findIndex(part => part.hasAttribute('data-on'));
    await fireEvent.pointerDown(strips, pointer({ clientX: left + 2, clientY: top + 40 }));
    await fireEvent.pointerMove(strips, { ...pointer({ clientX: right - 4, clientY: top + 40 }), buttons: 0 });
    await expect(up()).toBe(0);
    // And it can still take hold of them.
    await fireEvent.pointerUp(strips, await carry(strips, (right - left) / 2 - 4, 0));
    await expect(up()).toBe(3);
    // So can a finger, whatever became of the mouse.
    strips.setPointerCapture = () => {}; // A made-up finger cannot be captured.
    const finger = (k: number) => ({ ...pointer({ clientX: left + (right - left) * k, clientY: top + 40 }), pointerId: 2, pointerType: 'touch' });
    await fireEvent.pointerDown(strips, pointer({ clientX: left + 2, clientY: top + 40 }));
    await fireEvent.pointerDown(strips, finger(.9));
    for (const k of [.8, .5, .3]) await fireEvent.pointerMove(strips, finger(k));
    await fireEvent.pointerUp(strips, { ...finger(.3), buttons: 0 });
    await expect(up()).toBe(1);
  },
};

/** Set up again in the middle of everything, every instrument is as new. */
export const MountedAgain: Story = {
  args: { id: 'example' },
  render: () => <>{['example', 'proof', 'control', 'ops', 'workers'].map(id => <Sheet key={id} id={id} />)}</>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement), bay = one(canvasElement, '[data-instrument="workers"]');
    const marks = () => ['sealed', 'hand', 'held', 'playing', 'online'].filter(name => canvasElement.querySelector(`:is(.cti, .pf-lens, .cr-hold, .ci)[data-${name}]`));
    await userEvent.click(canvas.getByRole('button', { name: 'Seal the brief' }));
    await userEvent.click(canvas.getByRole('switch', { name: 'Remote machine online' }));
    await userEvent.click(canvas.getByRole('radio', { name: /^Remote/ }));
    await userEvent.click(canvas.getByRole('button', { name: 'Play the watch' }));
    await carry(one(canvasElement, '.pf-lens'), 20, 30);
    await fireEvent.pointerDown(one(canvasElement, '.cr-palm'), pointer(middle(one(canvasElement, '.cr-palm'))));
    await expect(marks()).toEqual(['sealed', 'hand', 'held', 'playing', 'online']);
    await expect(bay.dataset.route).toBe('running');
    const stops = [...canvasElement.querySelectorAll<HTMLElement>('.fg-solo')].map(mountInstruments);
    try {
      await expect(marks()).toEqual([]);
      await expect(bay.dataset.route).toBe('');
      await expect(canvas.getByRole('switch', { name: 'Remote machine online' })).not.toBeChecked();
      await expect(canvas.getByRole('button', { name: 'Play the watch' })).toBeVisible();
      for (const said of canvasElement.querySelectorAll('output')) await expect(said).toBeEmptyDOMElement();
    } finally {
      stops.forEach(stop => stop());
    }
  },
};

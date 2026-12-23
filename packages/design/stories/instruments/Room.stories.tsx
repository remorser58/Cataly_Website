import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, spyOn, userEvent, waitFor, within } from 'storybook/test';
import Sheet from '../../src/components/Sheet';

const meta = {
  title: 'Instruments/Room',
  component: Sheet,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Sheet>;
export default meta;
type Story = StoryObj<typeof meta>;

/** The command follows the way chosen; once it is taken along, the next step is up. */
export const InstallPick: Story = {
  args: { id: 'get-started', beat: 0 },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const steps = () => [...canvasElement.querySelectorAll<HTMLElement>('.st-path > li')].map(step => step.dataset.node);
    const commands = () => [...canvasElement.querySelectorAll('.st-cmd code')].filter(code => code.checkVisibility()).map(code => code.textContent);
    await userEvent.click(canvas.getByRole('radio', { name: 'Script' }));
    await userEvent.click(canvas.getByRole('radio', { name: 'npm' }));
    await expect(commands()).toEqual(['npm install --global cataly', 'cataly setup']);
    await userEvent.click(canvas.getByRole('radio', { name: 'Bun' }));
    await expect(commands()).toEqual(['bun add --global cataly', 'cataly setup']);
    await expect(steps()).toEqual(['on', '', '']);
    const write = spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined);
    try {
      const copy = canvas.getByRole('button', { name: 'Copy command: Bun' });
      await userEvent.click(copy);
      await expect(write).toHaveBeenCalledWith('bun add --global cataly');
      await waitFor(() => expect(copy).toHaveAttribute('data-answer', 'copied'));
      await waitFor(() => expect(copy.querySelector('.mark-done')).toHaveStyle({ opacity: '1' }));
      await expect(copy).toHaveAccessibleName('Copied: Bun');
      await expect(steps()).toEqual(['done', 'on', '']);
    } finally {
      write.mockRestore();
    }
  },
};

/** Where the clipboard is refused, the command is selected instead and still counts as taken, but the key does not claim a copy. */
export const InstallCopyRefused: Story = {
  args: { id: 'get-started', beat: 0 },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('radio', { name: 'npm' }));
    const write = spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new DOMException('refused', 'NotAllowedError'));
    try {
      const copy = canvas.getByRole('button', { name: 'Copy command: npm' });
      await userEvent.click(copy);
      await waitFor(() => expect(copy).toHaveAttribute('data-answer', 'selected'));
      await expect(getSelection()!.toString()).toBe('npm install --global cataly');
      await Promise.all(copy.getAnimations({ subtree: true }).map(animation => animation.finished));
      await expect(copy.querySelector('.mark-done')).toHaveStyle({ opacity: '0' });
      await expect(copy.querySelector('.mark-copy')).toHaveStyle({ opacity: '1' });
    } finally {
      write.mockRestore();
    }
  },
};

/** The check starts on the visitor's own machine, so the story chooses before it looks. */
export const InstallFit: Story = {
  args: { id: 'get-started', beat: 1 },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement), ticket = canvasElement.querySelector<HTMLElement>('[data-instrument="fit"]')!;
    await userEvent.click(await canvas.findByRole('radio', { name: 'macOS' }));
    await userEvent.click(canvas.getByRole('radio', { name: 'arm64' }));
    await expect(ticket.dataset.verdict).toBe('same');
    await userEvent.click(canvas.getByRole('radio', { name: 'Windows' }));
    await expect(ticket.dataset.verdict).toBe('no');
    await userEvent.click(canvas.getByRole('radio', { name: 'x86_64' }));
    await expect(ticket.dataset.verdict).toBe('supported');
    await userEvent.click(canvas.getByRole('radio', { name: 'Linux' }));
    await expect(ticket.dataset.verdict).toBe('most');
  },
};

/** The reader's own goal is sealed by Enter or by the seal; writing on opens the brief again. */
export const RequestBrief: Story = {
  args: { id: 'example' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement), brief = canvasElement.querySelector<HTMLElement>('[data-instrument="example"]')!;
    const goal = canvas.getByRole('textbox', { name: 'Outcome' });
    await userEvent.clear(goal);
    await userEvent.type(goal, 'Fix the login retry.');
    await expect(brief).not.toHaveAttribute('data-sealed');
    await userEvent.click(canvas.getByRole('button', { name: 'Seal the brief' }));
    await expect(brief).toHaveAttribute('data-sealed');
    await expect(canvas.getByRole('status')).toHaveTextContent('Fix the login retry.');
    await userEvent.type(goal, ' Today.');
    await expect(brief).not.toHaveAttribute('data-sealed');
    await userEvent.keyboard('{Enter}');
    await expect(brief).toHaveAttribute('data-sealed');
    // The hand has left the text, which takes a phone's keyboard off the seal.
    await expect(canvas.getByRole('button', { name: 'Seal the brief' })).toHaveFocus();
    await expect(goal).toHaveValue('Fix the login retry. Today.');
  },
};

/** The request goes from the room chosen to the hub and on to the lead. */
export const Room: Story = {
  args: { id: 'channels' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement), room = canvasElement.querySelector<HTMLElement>('[data-instrument="channels"]')!;
    await userEvent.click(canvas.getByRole('radio', { name: 'Telegram' }));
    await expect(room.dataset.app).toBe('Telegram');
    await waitFor(() => expect([...room.querySelectorAll<HTMLElement>('.cti-route > li')].map(stop => stop.dataset.node)).toEqual(['done', 'done', 'done']), { timeout: 4000 });
  },
};

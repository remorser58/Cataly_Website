import type { Meta, StoryObj } from '@storybook/react-vite';
import Sheet from '../../src/components/Sheet';

const meta = {
  title: 'Sheets/Chapter',
  component: Sheet,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Sheet>;
export default meta;
type Story = StoryObj<typeof meta>;

export const InstallPick: Story = { args: { id: 'get-started', beat: 0 } };
export const InstallFit: Story = { args: { id: 'get-started', beat: 1 } };
export const RequestBrief: Story = { args: { id: 'example' } };
export const Room: Story = { args: { id: 'channels' } };
export const Lanes: Story = { args: { id: 'lanes' } };
export const Evidence: Story = { args: { id: 'proof' } };
export const Approval: Story = { args: { id: 'control' } };
export const Ops: Story = { args: { id: 'ops' } };
export const Workers: Story = { args: { id: 'workers' } };

import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent } from 'storybook/test';
import { expectFocusRing } from './expectFocusRing.ts';

// The proof of the shared focus ring check: a plain button takes the ring from
// the global style.

const meta = {
  title: 'Test support/expectFocusRing',
  render: () => <button type="button">Save</button>,
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const KeyboardFocus: Story = {
  play: async ({ canvas }) => {
    await userEvent.tab();

    await expectFocusRing(canvas.getByRole('button', { name: 'Save' }));
  },
};

export const NoFocus: Story = {
  play: async ({ canvas }) => {
    const button = canvas.getByRole('button', { name: 'Save' });

    await expect(expectFocusRing(button)).rejects.toThrow('focused');
  },
};

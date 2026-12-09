import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { takeElementAt } from './takeElementAt.ts';

// The proof of the shared index probe: it renders a list of buttons, and its
// Play functions take them by index.

const meta = {
  title: 'Test support/takeElementAt',
  render: () => (
    <div>
      <button type="button">First</button>
      <button type="button">Second</button>
    </div>
  ),
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const PresentIndex: Story = {
  play: async ({ canvasElement }) => {
    const buttons = within(canvasElement).getAllByRole('button');
    await expect(takeElementAt(buttons, 1).textContent).toBe('Second');
  },
};

export const MissingIndex: Story = {
  play: async ({ canvasElement }) => {
    const buttons = within(canvasElement).getAllByRole('button');
    await expect(() => takeElementAt(buttons, 2)).toThrow(
      'No element at index 2 of 2',
    );
  },
};

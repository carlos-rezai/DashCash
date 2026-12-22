import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { findReference } from './findReference.ts';

// The proof of the shared reference lookup: one test id holds text and two
// buttons, the other text only.

const meta = {
  title: 'Test support/findReference',
  render: () => (
    <div>
      <div data-testid="buttons">
        Actions
        <button type="button">First</button>
        <button type="button">Second</button>
      </div>
      <div data-testid="text-only">Nothing to compare</div>
    </div>
  ),
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const FirstElement: Story = {
  play: async ({ canvas, canvasElement }) => {
    await expect(findReference(canvasElement, 'buttons')).toBe(
      canvas.getByRole('button', { name: 'First' }),
    );
  },
};

export const NoElement: Story = {
  play: async ({ canvasElement }) => {
    await expect(() => findReference(canvasElement, 'text-only')).toThrow(
      'no reference text-only',
    );
  },
};

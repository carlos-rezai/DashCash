import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { readTextBox } from './readTextBox.ts';

// The proof of the shared text box: it renders one short line at the right of a
// wider element, and its Play function compares the text's box with the
// element's own.

const WIDTH = 300;
const TEXT = 'Short line';

const meta = {
  title: 'Test support/readTextBox',
  render: () => <p style={{ width: WIDTH, textAlign: 'right' }}>{TEXT}</p>,
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const TextNotElement: Story = {
  play: async ({ canvasElement }) => {
    const element = within(canvasElement).getByText(TEXT);
    const own = element.getBoundingClientRect();
    const text = readTextBox(element);
    await expect(own.width, 'the element').toBeCloseTo(WIDTH, 1);
    await expect(text.width, 'narrower than the element').toBeLessThan(WIDTH);
    await expect(text.left, 'starts inside it').toBeGreaterThan(own.left);
    await expect(text.right, 'ends where it ends').toBeCloseTo(own.right, 1);
  },
};

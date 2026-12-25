import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { expectTextAtRight } from './expectTextAtRight.ts';

// The proof of the shared check of text at the right: it renders three cells of
// one width, with their text at the right, at the left and in the middle, and
// its Play functions check one each.

const WIDTH = 300;
const PADDING = 12;
const AT_RIGHT = 'At the right';
const AT_LEFT = 'At the left';
const IN_MIDDLE = 'In the middle';

const cellStyle = { width: WIDTH, padding: `0 ${String(PADDING)}px` };

const meta = {
  title: 'Test support/expectTextAtRight',
  render: () => (
    <div>
      <p style={{ ...cellStyle, textAlign: 'right' }}>{AT_RIGHT}</p>
      <p style={{ ...cellStyle, textAlign: 'left' }}>{AT_LEFT}</p>
      <p style={{ ...cellStyle, textAlign: 'center' }}>{IN_MIDDLE}</p>
    </div>
  ),
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const TextAtTheRight: Story = {
  play: async ({ canvasElement }) => {
    const cell = within(canvasElement).getByText(AT_RIGHT);
    await expect(expectTextAtRight(cell, PADDING)).resolves.toBeUndefined();
  },
};

export const TextAtTheLeft: Story = {
  play: async ({ canvasElement }) => {
    const cell = within(canvasElement).getByText(AT_LEFT);
    await expect(expectTextAtRight(cell, PADDING)).rejects.toThrow(
      `${AT_LEFT}: room beside the text`,
    );
  },
};

// Room on the left alone is not enough: the text must also end at the padding.
export const TextInTheMiddle: Story = {
  play: async ({ canvasElement }) => {
    const cell = within(canvasElement).getByText(IN_MIDDLE);
    await expect(expectTextAtRight(cell, PADDING)).rejects.toThrow(
      `${IN_MIDDLE} at the right`,
    );
  },
};

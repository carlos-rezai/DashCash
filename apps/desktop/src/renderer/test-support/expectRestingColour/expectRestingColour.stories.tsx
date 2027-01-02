import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { expectRestingColour } from './expectRestingColour.ts';

// The proof of the shared resting colour check: it renders one line of text on
// its own background, held out of the pointer's reach, and its Play functions
// check the line's colour.

// Invented colours: the text's, another one, and the background behind them.
const TEXT_COLOUR = '#e9f1fa';
const OTHER_COLOUR = '#9fb4c8';
const BACKGROUND = '#10161d';
const TEXT = 'Resting line';
const AMOUNT = '1,50\u00a0€';

const meta = {
  title: 'Test support/expectRestingColour',
  render: () => (
    <div style={{ pointerEvents: 'none', backgroundColor: BACKGROUND }}>
      <p style={{ color: TEXT_COLOUR }}>{TEXT}</p>
    </div>
  ),
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const RightColour: Story = {
  play: async ({ canvasElement }) => {
    await expect(
      expectRestingColour(canvasElement, TEXT, TEXT_COLOUR),
    ).resolves.toBeUndefined();
  },
};

export const AnotherColour: Story = {
  play: async ({ canvasElement }) => {
    await expect(
      expectRestingColour(canvasElement, TEXT, OTHER_COLOUR),
    ).rejects.toThrow(`${TEXT} colour`);
  },
};

// The text is looked up as written: an amount keeps its no-break space.
export const AmountAsWritten: Story = {
  render: () => (
    <div style={{ pointerEvents: 'none', backgroundColor: BACKGROUND }}>
      <p style={{ color: TEXT_COLOUR }}>{AMOUNT}</p>
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expect(
      expectRestingColour(canvasElement, AMOUNT, TEXT_COLOUR),
    ).resolves.toBeUndefined();
  },
};

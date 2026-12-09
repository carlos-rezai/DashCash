import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { stripIds } from './stripIds.ts';

// The proof of the shared id stripper: it renders the same clipped shape twice
// under different ids, and its Play functions compare the markup.

const meta = {
  title: 'Test support/stripIds',
  render: () => (
    <div>
      <svg data-testid="first" viewBox="0 0 10 10">
        <clipPath id="a-cut">
          <rect width="10" height="10" />
        </clipPath>
        <rect width="10" height="10" clipPath="url(#a-cut)" />
      </svg>
      <svg data-testid="second" viewBox="0 0 10 10">
        <clipPath id="b-cut">
          <rect width="10" height="10" />
        </clipPath>
        <rect width="10" height="10" clipPath="url(#b-cut)" />
      </svg>
      <svg data-testid="other" viewBox="0 0 10 10">
        <clipPath id="c-cut">
          <rect width="5" height="10" />
        </clipPath>
        <rect width="10" height="10" clipPath="url(#c-cut)" />
      </svg>
    </div>
  ),
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const SameMarkupOtherIds: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const first = canvas.getByTestId('first').innerHTML;
    const second = canvas.getByTestId('second').innerHTML;
    await expect(first === second, 'raw markup differs').toBe(false);
    await expect(stripIds(first)).toBe(stripIds(second));
  },
};

export const OtherMarkup: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(stripIds(canvas.getByTestId('first').innerHTML)).not.toBe(
      stripIds(canvas.getByTestId('other').innerHTML),
    );
  },
};

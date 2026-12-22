import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { readTexts } from './readTexts.ts';

// The proof of the shared text reader: texts at three depths, before and after
// the elements beside them.

const meta = {
  title: 'Test support/readTexts',
  render: () => (
    <div data-testid="texts">
      <p>
        First
        <span>
          <em>Second</em>
          Third
        </span>
      </p>
      <p>Fourth</p>
    </div>
  ),
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const DocumentOrder: Story = {
  play: async ({ canvas }) => {
    await expect(readTexts(canvas.getByTestId('texts'))).toEqual([
      'First',
      'Second',
      'Third',
      'Fourth',
    ]);
  },
};

// React may render no node for an empty string, so the Story adds the two.
export const EmptyTextLeftOut: Story = {
  play: async ({ canvas }) => {
    const element = canvas.getByTestId('texts');
    element.prepend('');
    element.append('');

    await expect(readTexts(element)).toEqual([
      'First',
      'Second',
      'Third',
      'Fourth',
    ]);
  },
};

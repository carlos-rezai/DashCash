import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { waitTwoFrames } from './waitTwoFrames.ts';

// The proof of the shared two frame wait: it renders nothing, and its Play
// function counts the animation frames that run before the wait resolves.

const meta = {
  title: 'Test support/waitTwoFrames',
  render: () => <div />,
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const WaitsForTwoFrames: Story = {
  play: async () => {
    let frames = 0;
    let next: number;
    // Asks for each frame before the wait does, so it runs first in that frame.
    const count = () => {
      frames += 1;
      next = requestAnimationFrame(count);
    };
    next = requestAnimationFrame(count);

    await waitTwoFrames();
    cancelAnimationFrame(next);

    await expect(frames, 'the frames run').toBe(2);
  },
};

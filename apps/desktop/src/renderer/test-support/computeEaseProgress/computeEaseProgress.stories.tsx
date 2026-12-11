import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { computeEaseProgress } from './computeEaseProgress.ts';

// The proof of the shared ease curve: it renders nothing, and its Play
// functions call it.

const DURATION_MS = 1000;
const DISTANCE_PX = 1000;

const meta = {
  title: 'Test support/computeEaseProgress',
  render: () => <div />,
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

// The width in pixels of an element whose width transition (ease, 1000 ms, from
// 0 to 1000 px) is paused at a share of the time.
function readWidthAt(share: number): number {
  const element = document.createElement('div');
  element.style.width = '0px';
  element.style.transition = `width ${String(DURATION_MS)}ms ease`;
  document.body.append(element);
  try {
    element.getBoundingClientRect();
    element.style.width = `${String(DISTANCE_PX)}px`;
    const moving = element
      .getAnimations()
      .find(
        (animation) =>
          animation instanceof CSSTransition &&
          animation.transitionProperty === 'width',
      );
    if (moving === undefined) {
      throw new Error('no width transition started');
    }
    moving.pause();
    moving.currentTime = DURATION_MS * share;
    return element.getBoundingClientRect().width;
  } finally {
    element.remove();
  }
}

export const Ends: Story = {
  play: async () => {
    await expect(computeEaseProgress(0)).toBeCloseTo(0, 5);
    await expect(computeEaseProgress(1)).toBeCloseTo(1, 5);
  },
};

export const MatchesChromium: Story = {
  play: async () => {
    for (const share of [0.25, 0.5, 0.75]) {
      const difference = Math.abs(
        computeEaseProgress(share) * DISTANCE_PX - readWidthAt(share),
      );
      await expect(
        difference,
        `at ${String(share)} of the time`,
      ).toBeLessThanOrEqual(1);
    }
  },
};

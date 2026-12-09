import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { setViewport } from './setViewport.ts';

// The proof of the shared viewport helper: it renders nothing, and its Play
// function sizes the story window twice, once on each side of the 1200 px
// breakpoint the AppShell follows.

// Invented sizes, one wider and one narrower than 1200 px.
const WIDE = { width: 1440, height: 900 };
const NARROW = { width: 960, height: 640 };

const meta = {
  title: 'Test support/setViewport',
  render: () => <div />,
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const FollowsTwoSizes: Story = {
  play: async () => {
    await setViewport(WIDE.width, WIDE.height);
    await expect(window.innerWidth).toBe(WIDE.width);
    await expect(window.innerHeight).toBe(WIDE.height);

    await setViewport(NARROW.width, NARROW.height);
    await expect(window.innerWidth).toBe(NARROW.width);
    await expect(window.innerHeight).toBe(NARROW.height);
  },
};

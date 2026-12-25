import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { holdAnswer } from './holdAnswer.ts';

// The proof of the shared held answer: it renders nothing, and its Play function
// watches the promise before and after the release.

const meta = {
  title: 'Test support/holdAnswer',
  render: () => <div />,
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

// Resolves in a later task, when every reaction to a settled promise has run.
function waitForNextTask(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
}

export const WaitsForTheRelease: Story = {
  play: async () => {
    const hold = holdAnswer();
    let settled = false;
    void hold.released.then(() => {
      settled = true;
    });

    await waitForNextTask();
    await expect(settled, 'before the release').toBe(false);

    hold.release();
    await waitForNextTask();
    await expect(settled, 'after the release').toBe(true);
  },
};

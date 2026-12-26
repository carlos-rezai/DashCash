import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { takeElementAt } from '../takeElementAt/takeElementAt.ts';
import { holdTimers } from './holdTimers.ts';

// The proof of the shared held timers: it renders nothing, and its Play
// functions start timers, run them and stop them.

const meta = {
  title: 'Test support/holdTimers',
  render: () => <div />,
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

// Two delays: 0, which a real timer would run in the next task, and one more.
const NO_DELAY = 0;
const DELAY = 4000;

// Resolves in a later task, when a real timer without a delay has run.
function waitForNextTask(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
}

// Each timer is listed with its delay, in the order they started, and runs only
// when the story runs it.
export const RunsWhenTheStoryDoes: Story = {
  play: async () => {
    const { startTimer, timers } = holdTimers();
    const ran: string[] = [];

    startTimer(() => {
      ran.push('first');
    }, NO_DELAY);
    startTimer(() => {
      ran.push('second');
    }, DELAY);
    await waitForNextTask();

    await expect(timers.map((timer) => timer.delay)).toEqual([NO_DELAY, DELAY]);
    await expect(ran, 'before the story runs one').toEqual([]);

    takeElementAt(timers, 1).run();
    await expect(ran, 'after the story ran the second').toEqual(['second']);
  },
};

// The returned function marks its own timer as stopped and no other. The run of
// a stopped timer still calls what it was given, so a story can prove that a
// late run does no harm.
export const TellsWhichIsStopped: Story = {
  play: async () => {
    const { startTimer, timers } = holdTimers();
    const ran: string[] = [];
    const stopFirst = startTimer(() => {
      ran.push('first');
    }, DELAY);
    startTimer(() => {
      ran.push('second');
    }, DELAY);
    await expect(
      timers.map((timer) => timer.stopped),
      'before the stop',
    ).toEqual([false, false]);

    stopFirst();
    await expect(
      timers.map((timer) => timer.stopped),
      'after the stop',
    ).toEqual([true, false]);

    takeElementAt(timers, 0).run();
    await expect(ran, 'the run of a stopped timer').toEqual(['first']);
  },
};

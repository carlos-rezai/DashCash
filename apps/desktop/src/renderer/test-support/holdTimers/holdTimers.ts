export type HeldTimer = { delay: number; run: () => void; stopped: boolean };

export type HeldTimers = {
  startTimer: (run: () => void, delay: number) => () => void;
  // In the order they started.
  timers: HeldTimer[];
};

// Keeps the timers a story's provider starts: none waits for its delay, each
// runs when the story runs it, and each records whether it was stopped.
export function holdTimers(): HeldTimers {
  const timers: HeldTimer[] = [];
  const startTimer = (run: () => void, delay: number): (() => void) => {
    const timer: HeldTimer = { delay, run, stopped: false };
    timers.push(timer);
    return () => {
      timer.stopped = true;
    };
  };
  return { startTimer, timers };
}

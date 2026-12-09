import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { TodayProvider, useToday } from './useToday.ts';

// Today: the day the app treats as now, a Date at local midnight, handed down
// by TodayProvider. useToday reads it; outside a provider it throws, naming
// the provider, and never falls back to the real clock.

// The design's fixed day, 26 Oct 2026 at local midnight.
const TODAY = new Date(2026, 9, 26);

// Renders a component that reads Today, with or without a provider around it,
// and returns what useToday gave it.
function readToday(withProvider: boolean): Date | undefined {
  let seen: Date | undefined;
  function ReadsToday() {
    seen = useToday();
    return null;
  }
  const reader = createElement(ReadsToday);
  renderToString(
    withProvider
      ? createElement(TodayProvider, { today: TODAY, children: reader })
      : reader,
  );
  return seen;
}

describe('useToday', () => {
  it('throws outside a TodayProvider, naming the provider', () => {
    expect(() => readToday(false)).toThrow(/TodayProvider/);
  });

  it("returns the provider's day inside a TodayProvider", () => {
    expect(readToday(true)?.getTime()).toBe(TODAY.getTime());
  });
});

import { describe, expect, it } from 'vitest';
import * as utils from '../index.ts';
import { formatCount } from './formatCount.ts';

// formatCount: a whole number with German grouping, a full stop between
// thousands.

describe('formatCount', () => {
  it.each([
    { count: 0, text: '0' },
    { count: 214, text: '214' },
    { count: 999, text: '999' },
    { count: 1234, text: '1.234' },
    { count: 1234567, text: '1.234.567' },
  ])('writes $count as "$text"', ({ count, text }) => {
    expect(formatCount(count)).toBe(text);
  });

  it('is re-exported by the barrel', () => {
    expect(utils.formatCount).toBe(formatCount);
  });
});

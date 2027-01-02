import { describe, expect, it } from 'vitest';
import { describeDuplicates } from './describeDuplicates.ts';

// describeDuplicates: how many Duplicates the file holds and how many of them
// are Kept duplicates, both with German grouping, without a full stop.

describe('describeDuplicates', () => {
  it.each([
    { found: 0, kept: 0, text: '0 duplicates found · 0 imported anyway' },
    { found: 1, kept: 0, text: '1 duplicate found · 0 imported anyway' },
    { found: 1, kept: 1, text: '1 duplicate found · 1 imported anyway' },
    { found: 5, kept: 0, text: '5 duplicates found · 0 imported anyway' },
    { found: 5, kept: 2, text: '5 duplicates found · 2 imported anyway' },
    { found: 5, kept: 5, text: '5 duplicates found · 5 imported anyway' },
    {
      found: 2345,
      kept: 1234,
      text: '2.345 duplicates found · 1.234 imported anyway',
    },
  ])('writes "$text"', ({ found, kept, text }) => {
    expect(describeDuplicates(found, kept)).toBe(text);
  });
});

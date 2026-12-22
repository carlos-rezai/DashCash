import { describe, expect, it } from 'vitest';
import {
  CATEGORY_COLOURS,
  COLOURS_BY_HUE,
  isCategoryColour,
} from './categoryColours.ts';

// Category colours (design log Q7): numbers only. Their values are Tokens of
// the renderer's Theme, so no colour value and no hue stands here.

const ONE_TO_FORTY = Array.from({ length: 40 }, (_, index) => index + 1);

describe('CATEGORY_COLOURS', () => {
  it('lists the numbers 1 to 40 in order', () => {
    expect(CATEGORY_COLOURS).toEqual(ONE_TO_FORTY);
  });
});

describe('COLOURS_BY_HUE', () => {
  it('lists the colours in the order of the Colour picker, row by row', () => {
    // store.js `CAT_HUES`, sorted by hue, in the picker's four rows of ten.
    const rows = [
      [27, 14, 35, 1, 22, 9, 30, 17, 38, 4],
      [25, 12, 33, 20, 7, 28, 15, 36, 2, 23],
      [10, 31, 18, 39, 5, 26, 13, 34, 21, 8],
      [29, 16, 37, 3, 24, 11, 32, 19, 40, 6],
    ];

    expect(COLOURS_BY_HUE).toEqual(rows.flat());
  });

  it('holds each colour once', () => {
    expect([...COLOURS_BY_HUE].sort((a, b) => a - b)).toEqual(ONE_TO_FORTY);
  });
});

describe('isCategoryColour', () => {
  it.each([1, 40])('accepts %d', (value) => {
    expect(isCategoryColour(value)).toBe(true);
  });

  it.each([
    { case: 'the number below the first colour', value: 0 },
    { case: 'the number above the last colour', value: 41 },
    { case: 'a number between two colours', value: 1.5 },
    { case: 'NaN', value: NaN },
    { case: 'a colour as a string', value: '1' },
    { case: 'undefined', value: undefined },
  ])('rejects $case', ({ value }) => {
    expect(isCategoryColour(value)).toBe(false);
  });
});

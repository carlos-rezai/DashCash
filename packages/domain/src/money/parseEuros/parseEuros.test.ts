import { describe, expect, it } from 'vitest';
import { parseEuros } from './parseEuros.ts';

// Euro input (design log Q8, store.js parseEur): the euro sign, spaces,
// no-break spaces and dots are dropped; U+2212 reads as minus; the comma is
// the decimal separator; more than two decimals round as Math.round does
// (half towards +infinity). It works on the digits, never through a float,
// and empty text or any other character is null.

const NBSP = '\u00a0';
const MINUS = '\u2212';

describe('parseEuros', () => {
  it('reads German notation with a thousands dot and a decimal comma', () => {
    expect(parseEuros('1.529,60')).toBe(152_960);
  });

  describe('drops the euro sign and spaces', () => {
    it.each([
      { text: '1.529,60 €' },
      { text: '€ 1.529,60' },
      { text: ' 1.529,60 € ' },
      { text: '1 529,60' },
      { text: '1.529,60€' },
    ])('reads "$text" as 152960 cents', ({ text }) => {
      expect(parseEuros(text)).toBe(152_960);
    });
  });

  describe('drops a no-break space', () => {
    it.each([
      { case: 'before the euro sign', text: `1.529,60${NBSP}€` },
      { case: 'as a thousands separator', text: `1${NBSP}529,60` },
    ])('$case', ({ text }) => {
      expect(parseEuros(text)).toBe(152_960);
    });
  });

  describe('reads a leading minus as negative', () => {
    it.each([
      { case: 'U+2212', text: `${MINUS}86,40`, expected: -8_640 },
      { case: 'the hyphen', text: '-86,40', expected: -8_640 },
      {
        case: 'U+2212 with the euro sign',
        text: `${MINUS}86,40${NBSP}€`,
        expected: -8_640,
      },
      {
        case: 'the hyphen with grouping',
        text: '-1.529,60',
        expected: -152_960,
      },
    ])('with $case', ({ text, expected }) => {
      expect(parseEuros(text)).toBe(expected);
    });
  });

  describe('reads text without decimals as whole euros', () => {
    it.each([
      { text: '0', expected: 0 },
      { text: '12', expected: 1_200 },
      { text: '1529', expected: 152_900 },
      { text: '90.000', expected: 9_000_000 },
      { text: '-86', expected: -8_600 },
    ])('reads "$text" as $expected cents', ({ text, expected }) => {
      expect(parseEuros(text)).toBe(expected);
    });
  });

  describe('reads one decimal as tenths of a euro', () => {
    it.each([
      { text: '12,5', expected: 1_250 },
      { text: '0,1', expected: 10 },
      { text: '-86,4', expected: -8_640 },
    ])('reads "$text" as $expected cents', ({ text, expected }) => {
      expect(parseEuros(text)).toBe(expected);
    });
  });

  describe('reads decimals without a whole part, and a trailing comma', () => {
    it.each([
      { text: ',5', expected: 50 },
      { text: ',50', expected: 50 },
      { text: '-,5', expected: -50 },
      { text: `${MINUS},5`, expected: -50 },
      { text: '12,', expected: 1_200 },
      { text: '-12,', expected: -1_200 },
    ])('reads "$text" as $expected cents', ({ text, expected }) => {
      expect(parseEuros(text)).toBe(expected);
    });

    it.each([{ text: ',' }, { text: '-,' }, { text: '€ ,' }])(
      'reads "$text" as null',
      ({ text }) => {
        expect(parseEuros(text)).toBeNull();
      },
    );
  });

  describe('reads an amount beyond the safe integer range as null', () => {
    it.each([
      { text: '99999999999999999' },
      { text: '90071992547409,92' },
      { text: '-90071992547409,92' },
      { text: '90071992547409,915' },
    ])('"$text"', ({ text }) => {
      expect(parseEuros(text)).toBeNull();
    });

    it.each([
      { text: '90071992547409,91', expected: Number.MAX_SAFE_INTEGER },
      { text: '-90071992547409,91', expected: -Number.MAX_SAFE_INTEGER },
    ])('reads "$text" as $expected cents', ({ text, expected }) => {
      expect(parseEuros(text)).toBe(expected);
    });
  });

  describe('rounds a third decimal half up, towards +infinity, on both signs', () => {
    it.each([
      { text: '1,235', expected: 124 },
      { text: '1,2350', expected: 124 },
      { text: '1,234', expected: 123 },
      { text: '1,2349', expected: 123 },
      { text: '1,005', expected: 101 },
      { text: '0,005', expected: 1 },
      { text: '0,995', expected: 100 },
      { text: '-1,235', expected: -123 },
      { text: '-1,2350', expected: -123 },
      { text: `${MINUS}1,235`, expected: -123 },
      { text: '-1,2351', expected: -124 },
      { text: '-1,236', expected: -124 },
      { text: '-1,005', expected: -100 },
    ])('reads "$text" as $expected cents', ({ text, expected }) => {
      expect(parseEuros(text)).toBe(expected);
    });
  });

  describe('reads empty and blank text as null', () => {
    it.each([
      { case: 'empty', text: '' },
      { case: 'spaces', text: '   ' },
      { case: 'a no-break space', text: NBSP },
      { case: 'only the euro sign', text: '€' },
    ])('$case', ({ text }) => {
      expect(parseEuros(text)).toBeNull();
    });
  });

  describe('reads text with letters as null', () => {
    it.each([
      { text: 'abc' },
      { text: '12a' },
      { text: '12,50 EUR' },
      { text: 'EUR 12' },
      { text: '1e3' },
    ])('"$text"', ({ text }) => {
      expect(parseEuros(text)).toBeNull();
    });
  });

  describe('reads text with a second comma as null', () => {
    it.each([{ text: '1,2,3' }, { text: '12,50,' }, { text: '1.529,60,00' }])(
      '"$text"',
      ({ text }) => {
        expect(parseEuros(text)).toBeNull();
      },
    );
  });

  describe('reads text with a sign after a digit as null', () => {
    it.each([
      { text: '12-' },
      { text: '1-2' },
      { text: `12${MINUS}` },
      { text: '12,50-' },
      { text: `1.529,60 ${MINUS}` },
    ])('"$text"', ({ text }) => {
      expect(parseEuros(text)).toBeNull();
    });
  });
});

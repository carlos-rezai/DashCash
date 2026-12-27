import { describe, expect, it } from 'vitest';
import { parseBankAmount } from './parseBankAmount.ts';

// The amount a bank writes in its file (design log Q13 and A1): strict German
// notation, with an optional leading sign and "€" or "EUR" on one side. Outer
// spaces are dropped. Any other notation is null, never a guess: a decimal
// point read as grouping would be wrong by a factor of 100.

const NBSP = '\u00a0';
const MINUS = '\u2212';

describe('parseBankAmount', () => {
  describe('reads an amount with two decimals', () => {
    it.each([
      { case: 'without grouping', text: '1234,56', expected: 123_456 },
      { case: 'with grouping', text: '1.234,56', expected: 123_456 },
      {
        case: 'millions with two full stops',
        text: '1.234.567,89',
        expected: 123_456_789,
      },
      {
        case: 'a first group of two digits',
        text: '12.345,67',
        expected: 1_234_567,
      },
      {
        case: 'a first group of three digits',
        text: '123.456,78',
        expected: 12_345_678,
      },
    ])('$case, "$text"', ({ text, expected }) => {
      expect(parseBankAmount(text)).toBe(expected);
    });
  });

  describe('reads one decimal as tenths of a euro', () => {
    it.each([
      { text: '6,8', expected: 680 },
      { text: '-1.234,5', expected: -123_450 },
    ])('reads "$text" as $expected cents', ({ text, expected }) => {
      expect(parseBankAmount(text)).toBe(expected);
    });
  });

  describe('reads an amount without decimals as whole euros', () => {
    it.each([
      { text: '6', expected: 600 },
      { text: '1234', expected: 123_400 },
      { text: '1.234', expected: 123_400 },
      { text: '1.234.567', expected: 123_456_700 },
    ])('reads "$text" as $expected cents', ({ text, expected }) => {
      expect(parseBankAmount(text)).toBe(expected);
    });
  });

  describe('reads zero as 0', () => {
    it.each([{ text: '0' }, { text: '0,00' }, { text: '-0,00' }])(
      '"$text"',
      ({ text }) => {
        expect(parseBankAmount(text)).toBe(0);
      },
    );
  });

  describe('reads a leading sign', () => {
    it.each([
      { case: 'a minus', text: '-6,80', expected: -680 },
      {
        case: 'a minus with grouping',
        text: '-1.234,56',
        expected: -123_456,
      },
      { case: 'a minus as U+2212', text: `${MINUS}6,80`, expected: -680 },
      { case: 'a plus', text: '+20,00', expected: 2_000 },
      { case: 'a plus with grouping', text: '+1.234,56', expected: 123_456 },
    ])('$case, "$text"', ({ text, expected }) => {
      expect(parseBankAmount(text)).toBe(expected);
    });
  });

  describe('reads the currency after or before the amount', () => {
    it.each([
      { case: '"€" after it', text: '6,80 €', expected: 680 },
      { case: '"€" right after it', text: '6,80€', expected: 680 },
      {
        case: '"€" after it and a no-break space',
        text: `6,80${NBSP}€`,
        expected: 680,
      },
      {
        case: '"€" before it and a no-break space',
        text: `€${NBSP}6,80`,
        expected: 680,
      },
      { case: '"EUR" after it', text: '6,80 EUR', expected: 680 },
      { case: '"EUR" right after it', text: '6,80EUR', expected: 680 },
      { case: '"€" before it', text: '€ 6,80', expected: 680 },
      { case: '"€" right before it', text: '€6,80', expected: 680 },
      { case: '"EUR" before it', text: 'EUR 6,80', expected: 680 },
      { case: '"EUR" right before it', text: 'EUR6,80', expected: 680 },
      {
        case: '"EUR" after a signed amount',
        text: '-1.234,56 EUR',
        expected: -123_456,
      },
      {
        case: '"EUR" before a signed amount',
        text: 'EUR -1.234,56',
        expected: -123_456,
      },
      {
        case: '"€" after an amount with a plus',
        text: '+20,00 €',
        expected: 2_000,
      },
    ])('$case, "$text"', ({ text, expected }) => {
      expect(parseBankAmount(text)).toBe(expected);
    });
  });

  describe('drops outer spaces', () => {
    it.each([
      { text: ' -6,80' },
      { text: '-6,80  ' },
      { text: '  -6,80 EUR ' },
      { text: ' € -6,80 ' },
    ])('"$text"', ({ text }) => {
      expect(parseBankAmount(text)).toBe(-680);
    });
  });

  describe('reads an amount up to the safe integer range, and null beyond it', () => {
    it.each([
      { text: '90.071.992.547.409,91', expected: Number.MAX_SAFE_INTEGER },
      { text: '-90071992547409,91', expected: -Number.MAX_SAFE_INTEGER },
      { text: '90.071.992.547.409,92', expected: null },
      { text: '-90071992547409,92', expected: null },
      { text: '+99999999999999999 EUR', expected: null },
    ])('reads "$text" as $expected', ({ text, expected }) => {
      expect(parseBankAmount(text)).toBe(expected);
    });
  });

  describe('reads a decimal point or a comma as grouping as null', () => {
    it.each([
      { text: '6.80' },
      { text: '-6.80 EUR' },
      { text: '6.8' },
      { text: '1234.56' },
      { text: '1,234.56' },
      { text: '1,234' },
      { text: '1,234,567' },
    ])('"$text"', ({ text }) => {
      expect(parseBankAmount(text)).toBeNull();
    });
  });

  describe('reads a full stop that is not between groups of three as null', () => {
    it.each([
      { case: 'a last group of two digits', text: '1.23,00' },
      { case: 'a last group of four digits', text: '1.2345,00' },
      { case: 'a middle group of two digits', text: '1.23.456,00' },
      { case: 'a first group of four digits', text: '1234.567,00' },
      { case: 'grouping left out once', text: '1.234567,00' },
      { case: 'no first group', text: '.234,00' },
      { case: 'two full stops in a row', text: '1..234,00' },
      { case: 'a full stop before the comma', text: '1.234.,00' },
      { case: 'a full stop at the end', text: '1.234.' },
      { case: 'a full stop in the decimals', text: '1.234,5.6' },
    ])('$case, "$text"', ({ text }) => {
      expect(parseBankAmount(text)).toBeNull();
    });
  });

  describe('reads a first group of digits that starts with 0 as null', () => {
    it.each([{ text: '0.123' }, { text: '-0.500' }, { text: '0.123,45' }])(
      '"$text"',
      ({ text }) => {
        expect(parseBankAmount(text)).toBeNull();
      },
    );
  });

  describe('reads other than one or two decimals after a comma as null', () => {
    it.each([
      { case: 'three decimals', text: '6,800' },
      { case: 'three decimals with grouping', text: '1.234,567' },
      { case: 'a comma without decimals', text: '6,' },
      { case: 'decimals without whole euros', text: ',80' },
      { case: 'a second comma', text: '6,80,00' },
    ])('$case, "$text"', ({ text }) => {
      expect(parseBankAmount(text)).toBeNull();
    });
  });

  describe('reads a sign that is not one leading sign as null', () => {
    it.each([
      { case: 'a trailing minus', text: '6,80-' },
      { case: 'a trailing minus after a space', text: '6,80 -' },
      { case: 'a trailing U+2212', text: `6,80${MINUS}` },
      { case: 'a trailing plus', text: '6,80+' },
      { case: 'a trailing minus before the currency', text: '6,80- EUR' },
      { case: 'two minuses', text: '--6,80' },
      { case: 'two pluses', text: '++6,80' },
      { case: 'a plus and a minus', text: '+-6,80' },
      { case: 'a minus and a plus', text: '-+6,80' },
      { case: 'a leading and a trailing minus', text: '-6,80-' },
      { case: 'a sign alone', text: '-' },
    ])('$case, "$text"', ({ text }) => {
      expect(parseBankAmount(text)).toBeNull();
    });
  });

  describe('reads a space inside the number as null', () => {
    it.each([
      { case: 'as grouping', text: '1 234,56' },
      { case: 'a no-break space as grouping', text: `1${NBSP}234,56` },
      { case: 'after the comma', text: '6, 80' },
      { case: 'after the sign', text: '- 6,80' },
    ])('$case', ({ text }) => {
      expect(parseBankAmount(text)).toBeNull();
    });
  });

  describe('reads any other currency text as null', () => {
    it.each([
      { case: 'on both sides', text: '€ 6,80 €' },
      { case: 'on both sides, mixed', text: 'EUR 6,80 €' },
      { case: 'twice after it', text: '6,80 €€' },
      { case: 'inside the number', text: '6€80' },
      { case: 'in small letters', text: '6,80 eur' },
      { case: 'another currency', text: '6,80 USD' },
      { case: 'another currency before it', text: '$ 6,80' },
      { case: '"€" alone', text: '€' },
      { case: '"EUR" alone', text: 'EUR' },
    ])('$case, "$text"', ({ text }) => {
      expect(parseBankAmount(text)).toBeNull();
    });
  });

  describe('reads any other text as null', () => {
    it.each([
      { case: 'an empty text', text: '' },
      { case: 'only spaces', text: '   ' },
      { case: 'a word', text: 'Betrag' },
      { case: 'a word before the amount', text: 'Betrag 6,80' },
      { case: 'a word after the amount', text: '6,80 Euro' },
      { case: 'a second line', text: '6,80\n7,00' },
      { case: 'an exponent', text: '1e3' },
    ])('$case', ({ text }) => {
      expect(parseBankAmount(text)).toBeNull();
    });
  });
});

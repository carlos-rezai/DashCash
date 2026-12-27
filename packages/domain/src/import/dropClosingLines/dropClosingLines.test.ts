import { describe, expect, it } from 'vitest';
import { dropClosingLines } from './dropClosingLines.ts';

// The rows of a CSV without the Closing lines at its end (design log C1, C9,
// C10 and E1). Every row is invented.

const ROW = ['02.10.2026', 'Nordwind Markt', '-86,40'];

const WORDS = [
  'Kontostand',
  'Saldo',
  'Endsaldo',
  'Schlusssaldo',
  'Abschlusssaldo',
  'Anfangssaldo',
  'Summe',
  'Gesamtsumme',
  'SUMME',
  'kontostand',
  'Letzter Kontostand',
  'Neuer Kontostand',
  'Alter Kontostand',
  'Aktueller Kontostand',
  'NEUER SALDO',
];

const FIRST_CELLS = [
  'Kontostand am 25.10.2026: 1.234,56 EUR',
  'Kontostand am 5.7.2026: 1.234,56 EUR',
  'Kontostand 25.10.26',
  'Kontostand 2026-10-25',
  'Saldo vom 25.10.2026',
  'Saldo per 25.10.2026',
  'Saldo zum 25.10.2026',
  'Summe:',
  'Summe: -86,40 €',
];

const OTHER_CELLS = [
  {
    case: 'a day in the next cell and an amount in another',
    line: ['Kontostand', '25.10.2026', '', '', '1.234,56', 'EUR'],
  },
  {
    case: 'a day in the date column and an amount in the amount column',
    line: [
      ...['Kontostand', '', '', '', '25.10.2026', '', '', '', '', '', ''],
      ...['1.234,56', 'EUR', '', '', '', '', ''],
    ],
  },
  {
    case: 'a text in the next cell',
    line: ['Kontostand', 'Nordwind Markt', '1.234,56'],
  },
  {
    case: 'empty cells before the word',
    line: ['', '  ', 'Kontostand', '1.234,56'],
  },
];

const KEPT = [
  { case: 'cut short after its day', line: ['01.10.2026'] },
  {
    case: 'with a broken day and a good amount',
    line: ['01.1', 'Seeblick Verlag', '-9,90'],
  },
  {
    case: 'with neither a day nor an amount',
    line: ['01.1', 'Seeblick Verlag', '-9,'],
  },
  { case: 'without a filled cell', line: ['', '', ''] },
  { case: 'that is a note', line: ['Alle Angaben ohne Gewähr'] },
  {
    case: 'whose first cell goes on after the word',
    line: ['Saldo Cafe', '01.10.2026', '-9,90'],
  },
  {
    case: 'whose first cell only ends in the word',
    line: ['Cafe Saldo', '01.10.2026', '-9,90'],
  },
  {
    case: 'with the word in a later cell only',
    line: ['01.10.2026', 'Kontostand', '-9,90'],
  },
];

describe('dropClosingLines', () => {
  describe('drops a last line', () => {
    it.each(WORDS)('that starts with "%s"', (word) => {
      expect(dropClosingLines([ROW, [word, '1.234,56']])).toStrictEqual([ROW]);
    });

    it.each(FIRST_CELLS)('that is "%s"', (cell) => {
      expect(dropClosingLines([ROW, [cell]])).toStrictEqual([ROW]);
    });

    it.each(OTHER_CELLS)('with $case', ({ line }) => {
      expect(dropClosingLines([ROW, line])).toStrictEqual([ROW]);
    });
  });

  it('drops two Closing lines in a row', () => {
    const rows = [
      ROW,
      ['Alter Kontostand', '1.320,96'],
      ['Neuer Kontostand', '1.234,56'],
    ];

    expect(dropClosingLines(rows)).toStrictEqual([ROW]);
  });

  it('gives no row when every line is a Closing line', () => {
    expect(dropClosingLines([['Kontostand', '1.234,56']])).toStrictEqual([]);
  });

  describe('keeps a last row', () => {
    it.each(KEPT)('$case', ({ line }) => {
      expect(dropClosingLines([ROW, line])).toStrictEqual([ROW, line]);
    });
  });

  it('keeps a Closing line with a row below it', () => {
    const closingLine = ['Kontostand', '1.234,56'];

    expect(
      dropClosingLines([ROW, closingLine, ROW, closingLine]),
    ).toStrictEqual([ROW, closingLine, ROW]);
  });
});

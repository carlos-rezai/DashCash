import { describe, expect, it } from 'vitest';
import { toCents } from '../../money/cents/cents.ts';
import type { ColumnMapping } from '../columnMapping/columnMapping.ts';
import {
  readImportRows,
  type ImportRow,
  type Transaction,
} from './readImportRows.ts';

// The rows of an import (design log Q14, E2 and E7): each is readable or an
// Unreadable row, none is left out, and each carries its place among the rows
// given. One with a filled cell beyond the Header row's last column, or without
// a currency code in its currency column, is unreadable too (C13 and C14). Every
// row is invented and every expected result written out by hand.

const MAPPING: ColumnMapping = {
  date: 0,
  amount: 1,
  merchant: 2,
  purpose: 3,
  balance: 4,
};

// The Header row the mapping belongs to, without a currency column.
const COLUMNS = ['Buchungstag', 'Betrag', 'Empfänger', 'Zweck', 'Saldo'];

const MARKET = [
  '02.10.26',
  '-86,40',
  'Nordwind Markt',
  'Einkauf 4471',
  '1.204,10',
];
const MARKET_READ: Transaction = {
  day: '2026-10-02',
  cents: toCents(-8640),
  merchant: 'Nordwind Markt',
  purpose: 'Einkauf 4471',
};
const MARKET_BALANCE = '1.204,10';

const SALARY = [
  '01.10.26',
  '2.150,00',
  'Seeblick Verlag',
  'Gehalt Oktober',
  '1.290,50',
];
const SALARY_READ: Transaction = {
  day: '2026-10-01',
  cents: toCents(215_000),
  merchant: 'Seeblick Verlag',
  purpose: 'Gehalt Oktober',
};
const SALARY_BALANCE = '1.290,50';

const marketAt = (place: number): ImportRow => ({
  ...MARKET_READ,
  place,
  balanceText: MARKET_BALANCE,
});
const salaryAt = (place: number): ImportRow => ({
  ...SALARY_READ,
  place,
  balanceText: SALARY_BALANCE,
});

const ONLY_DAY = ['30.09.26', 'offen', 'Möwe Versand', 'Abo', '10,00'];
const ONLY_AMOUNT = ['31.09.26', '-9,90', 'Möwe Versand', 'Abo', '10,00'];
const NEITHER = ['offen', 'offen', 'Möwe Versand', 'Abo', '10,00'];

const UNREADABLE_ROWS = [
  { case: 'with only a readable day', row: ONLY_DAY },
  { case: 'with only a readable amount', row: ONLY_AMOUNT },
  { case: 'with neither a day nor an amount', row: NEITHER },
  { case: 'cut short after its day', row: ['30.09.26'] },
];

describe('readImportRows', () => {
  it('reads every field of two rows, in file order', () => {
    expect(readImportRows([MARKET, SALARY], MAPPING, COLUMNS)).toStrictEqual({
      rows: [marketAt(0), salaryAt(1)],
      unreadablePlaces: [],
    });
  });

  it('keeps the file order when the days are in none', () => {
    const rows = ['02.10.26', '05.10.26', '01.10.26'].map((day) => [
      day,
      ...MARKET.slice(1),
    ]);

    expect(
      readImportRows(rows, MAPPING, COLUMNS).rows.map(({ day, place }) => [
        place,
        day,
      ]),
    ).toStrictEqual([
      [0, '2026-10-02'],
      [1, '2026-10-05'],
      [2, '2026-10-01'],
    ]);
  });

  it('keeps two equal rows, each with its own place', () => {
    expect(
      readImportRows([MARKET, [...MARKET]], MAPPING, COLUMNS),
    ).toStrictEqual({
      rows: [marketAt(0), marketAt(1)],
      unreadablePlaces: [],
    });
  });

  it('reads an amount of zero', () => {
    const row = ['02.10.26', '0,00', ...MARKET.slice(2)];

    expect(readImportRows([row], MAPPING, COLUMNS)).toStrictEqual({
      rows: [{ ...marketAt(0), cents: 0 }],
      unreadablePlaces: [],
    });
  });

  describe('keeps as written', () => {
    it('the spaces and capitals of merchant and purpose', () => {
      const merchant = '  NORDWIND  Markt GmbH ';
      const purpose = ' EINKAUF  im Oktober  ';
      const row = ['02.10.26', '-86,40', merchant, purpose, MARKET_BALANCE];

      expect(readImportRows([row], MAPPING, COLUMNS)).toStrictEqual({
        rows: [{ ...marketAt(0), merchant, purpose }],
        unreadablePlaces: [],
      });
    });

    it.each([' +1.204,10 EUR ', 'offen', ''])(
      'the balance text "%s"',
      (balanceText) => {
        const row = [...MARKET.slice(0, 4), balanceText];

        expect(readImportRows([row], MAPPING, COLUMNS)).toStrictEqual({
          rows: [{ ...marketAt(0), balanceText }],
          unreadablePlaces: [],
        });
      },
    );
  });

  // The places also show that a row after an unreadable one keeps its own.
  describe.each(UNREADABLE_ROWS)('counts a row $case', ({ row }) => {
    it.each([
      {
        where: 'as the first row',
        rows: [row, MARKET, SALARY],
        expected: [marketAt(1), salaryAt(2)],
        place: 0,
      },
      {
        where: 'between two readable rows',
        rows: [MARKET, row, SALARY],
        expected: [marketAt(0), salaryAt(2)],
        place: 1,
      },
      {
        where: 'as the last row',
        rows: [MARKET, SALARY, row],
        expected: [marketAt(0), salaryAt(1)],
        place: 2,
      },
    ])('$where', ({ rows, expected, place }) => {
      expect(readImportRows(rows, MAPPING, COLUMNS)).toStrictEqual({
        rows: expected,
        unreadablePlaces: [place],
      });
    });
  });

  it('counts every row when none is readable', () => {
    const rows = [ONLY_DAY, NEITHER, ONLY_AMOUNT, NEITHER];

    expect(readImportRows(rows, MAPPING, COLUMNS)).toStrictEqual({
      rows: [],
      unreadablePlaces: [0, 1, 2, 3],
    });
  });

  it('accepts an empty merchant', () => {
    const row = ['02.10.26', '-86,40', '', 'Einkauf 4471', MARKET_BALANCE];

    expect(readImportRows([row], MAPPING, COLUMNS)).toStrictEqual({
      rows: [{ ...marketAt(0), merchant: '' }],
      unreadablePlaces: [],
    });
  });

  it('reads the cells a short row does not have as empty', () => {
    expect(
      readImportRows([MARKET.slice(0, 2)], MAPPING, COLUMNS),
    ).toStrictEqual({
      rows: [{ ...marketAt(0), merchant: '', purpose: '', balanceText: '' }],
      unreadablePlaces: [],
    });
  });

  it('gives a row the same place under another mapping', () => {
    // The third column holds a second day, which only some rows have.
    const rows = [
      ['02.10.26', '-86,40', '', 'Nordwind Markt'],
      ['', '-9,90', '03.10.26', 'Möwe Versand'],
      ['01.10.26', '-12,00', '04.10.26', 'Seeblick Verlag'],
    ];
    const readPlaces = (date: number) =>
      readImportRows(
        rows,
        { date, amount: 1, merchant: 3, purpose: null, balance: null },
        COLUMNS,
      ).rows.map(({ place, merchant }) => [place, merchant]);

    expect(readPlaces(0)).toStrictEqual([
      [0, 'Nordwind Markt'],
      [2, 'Seeblick Verlag'],
    ]);
    expect(readPlaces(2)).toStrictEqual([
      [1, 'Möwe Versand'],
      [2, 'Seeblick Verlag'],
    ]);
  });

  describe('takes each field from its column', () => {
    // The columns moved round, so that each field once stands in the first.
    it.each([
      { first: 'balance', shift: 1 },
      { first: 'purpose', shift: 2 },
      { first: 'merchant', shift: 3 },
      { first: 'amount', shift: 4 },
    ])('with the $first in the first one', ({ shift }) => {
      const moveRound = (row: string[]) => [
        ...row.slice(-shift),
        ...row.slice(0, -shift),
      ];
      const mapping: ColumnMapping = {
        date: shift % 5,
        amount: (1 + shift) % 5,
        merchant: (2 + shift) % 5,
        purpose: (3 + shift) % 5,
        balance: (4 + shift) % 5,
      };

      expect(
        readImportRows(
          [MARKET, SALARY].map(moveRound),
          mapping,
          moveRound(COLUMNS),
        ),
      ).toStrictEqual({
        rows: [marketAt(0), salaryAt(1)],
        unreadablePlaces: [],
      });
    });
  });

  describe('reads as empty, without a column,', () => {
    it.each([
      { field: 'purpose', empty: { purpose: '' } },
      { field: 'balance', empty: { balanceText: '' } },
    ])('the $field', ({ field, empty }) => {
      const mapping = { ...MAPPING, [field]: null };

      expect(readImportRows([MARKET, SALARY], mapping, COLUMNS)).toStrictEqual({
        rows: [
          { ...marketAt(0), ...empty },
          { ...salaryAt(1), ...empty },
        ],
        unreadablePlaces: [],
      });
    });
  });

  it.each(['date', 'amount', 'merchant'])(
    'counts every row as unreadable without a column for the %s',
    (field) => {
      const mapping = { ...MAPPING, [field]: null };

      expect(
        readImportRows([MARKET, NEITHER, SALARY], mapping, COLUMNS),
      ).toStrictEqual({
        rows: [],
        unreadablePlaces: [0, 1, 2],
      });
    },
  );

  describe('with cells beyond the last column', () => {
    it.each([
      { case: 'one empty', beyond: [''] },
      { case: 'several empty', beyond: ['', '', ''] },
      { case: 'a blank one', beyond: ['  '] },
      { case: 'a blank one behind an empty one', beyond: ['', ' '] },
    ])('reads a row as without them: $case', ({ beyond }) => {
      const rows = [[...MARKET, ...beyond], SALARY];

      expect(readImportRows(rows, MAPPING, COLUMNS)).toStrictEqual({
        rows: [marketAt(0), salaryAt(1)],
        unreadablePlaces: [],
      });
    });

    // The day and the amount of each such row can be read.
    it.each([
      { case: 'a filled one', beyond: ['EUR'] },
      { case: 'a filled one behind an empty one', beyond: ['', 'EUR'] },
      { case: 'a filled one before an empty one', beyond: ['EUR', ''] },
    ])('takes a row for unreadable: $case', ({ beyond }) => {
      const rows = [MARKET, [...MARKET, ...beyond], SALARY];

      expect(readImportRows(rows, MAPPING, COLUMNS)).toStrictEqual({
        rows: [marketAt(0), salaryAt(2)],
        unreadablePlaces: [1],
      });
    });
  });

  describe('with a currency column', () => {
    it.each(['Währung', 'Waehrung', 'WÄHRUNG', 'waehrung', '  Währung '])(
      'finds it by the name "%s"',
      (name) => {
        const rows = [
          [...MARKET, 'EUR'],
          [...MARKET, '-86,40'],
          [...SALARY, 'EUR'],
        ];

        expect(readImportRows(rows, MAPPING, [...COLUMNS, name])).toStrictEqual(
          {
            rows: [marketAt(0), salaryAt(2)],
            unreadablePlaces: [1],
          },
        );
      },
    );

    it('finds it wherever it stands', () => {
      const mapping = {
        date: 1,
        amount: 2,
        merchant: 3,
        purpose: 4,
        balance: 5,
      };
      const rows = [
        ['EUR', ...MARKET],
        ['', ...MARKET],
        ['EUR', ...SALARY],
      ];

      expect(
        readImportRows(rows, mapping, ['Waehrung', ...COLUMNS]),
      ).toStrictEqual({
        rows: [marketAt(0), salaryAt(2)],
        unreadablePlaces: [1],
      });
    });

    it.each(['EUR', 'CHF', 'eur', ' EUR '])(
      'reads a row with the code "%s"',
      (code) => {
        expect(
          readImportRows([[...MARKET, code]], MAPPING, [...COLUMNS, 'Währung']),
        ).toStrictEqual({ rows: [marketAt(0)], unreadablePlaces: [] });
      },
    );

    it.each([
      { case: 'an amount', cells: ['-86,40'] },
      { case: 'an amount of three characters', cells: ['1,5'] },
      { case: 'an empty cell', cells: [''] },
      { case: 'no cell', cells: [] },
      { case: '"€"', cells: ['€'] },
      { case: 'two letters', cells: ['EU'] },
      { case: 'four letters', cells: ['EURO'] },
    ])('takes a row for unreadable with $case there', ({ cells }) => {
      const rows = [
        [...MARKET, ...cells],
        [...SALARY, 'EUR'],
      ];

      expect(
        readImportRows(rows, MAPPING, [...COLUMNS, 'Währung']),
      ).toStrictEqual({ rows: [salaryAt(1)], unreadablePlaces: [0] });
    });
  });

  it.each(['Info', 'Währungskurs', 'Fremdwährung'])(
    'checks no currency when the only other column is "%s"',
    (name) => {
      expect(
        readImportRows([[...MARKET, '-86,40'], SALARY], MAPPING, [
          ...COLUMNS,
          name,
        ]),
      ).toStrictEqual({
        rows: [marketAt(0), salaryAt(1)],
        unreadablePlaces: [],
      });
    },
  );

  it('gives no row and no unreadable place for no rows', () => {
    expect(readImportRows([], MAPPING, COLUMNS)).toStrictEqual({
      rows: [],
      unreadablePlaces: [],
    });
  });
});

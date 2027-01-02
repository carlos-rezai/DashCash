import { describe, expect, it } from 'vitest';
import { toCents } from '../../money/cents/cents.ts';
import type {
  ImportRow,
  Transaction,
} from '../readImportRows/readImportRows.ts';
import { findDuplicates } from './findDuplicates.ts';

// Duplicates (design log Q15, C6): the rows equal to a stored Transaction in
// day, Cents, Normalised merchant and Purpose, each stored one matching one row.
// They are suspected only; what becomes of them is chosen elsewhere.

const STORED: Transaction = {
  day: '2026-10-25',
  cents: toCents(-4_218),
  merchant: 'Nordwind Markt GmbH',
  purpose: 'Bestellung Kiel 2281',
};

function createTransaction(parts: Partial<Transaction> = {}): Transaction {
  return { ...STORED, ...parts };
}

/** A row equal to STORED but for the parts given. */
function createRow(parts: Partial<ImportRow> = {}): ImportRow {
  return { ...STORED, place: 0, balanceText: '1.204,50', ...parts };
}

const DIFFERENT: readonly { what: string; parts: Partial<Transaction> }[] = [
  { what: 'the day', parts: { day: '2026-10-24' } },
  { what: 'the amount', parts: { cents: toCents(-4_219) } },
  { what: 'the sign of the amount', parts: { cents: toCents(4_218) } },
  { what: 'the merchant', parts: { merchant: 'Seeblick Verlag GmbH' } },
  { what: 'the purpose', parts: { purpose: 'Abo Kiel 2281' } },
  {
    what: 'a digit in the purpose',
    parts: { purpose: 'Bestellung Kiel 2282' },
  },
  {
    what: 'a capital in the purpose',
    parts: { purpose: 'Bestellung kiel 2281' },
  },
  {
    what: 'a legal suffix in the purpose',
    parts: { purpose: 'Bestellung Kiel AG 2281' },
  },
  {
    what: 'a space between words of the purpose',
    parts: { purpose: 'BestellungKiel 2281' },
  },
];

const SAME_MERCHANT = [
  { what: 'another legal suffix', merchant: 'Nordwind Markt AG' },
  { what: 'other capitals', merchant: 'NORDWIND MARKT GmbH' },
  { what: 'a number', merchant: 'Nordwind Markt 4471 GmbH' },
];

const SAME_PURPOSE = [
  { what: 'between its words', purpose: 'Bestellung   Kiel  2281' },
  { what: 'at its start', purpose: '  Bestellung Kiel 2281' },
  { what: 'at its end', purpose: 'Bestellung Kiel 2281  ' },
];

const NBSP = '\u00a0';

const OTHER_WHITE_SPACE = [
  { what: 'a tab between words', purpose: 'Bestellung\tKiel 2281' },
  { what: 'a line break between words', purpose: 'Bestellung\r\nKiel 2281' },
  {
    what: 'a no-break space between words',
    purpose: `Bestellung${NBSP}Kiel 2281`,
  },
  {
    what: 'a no-break space at its end',
    purpose: `Bestellung Kiel 2281${NBSP}`,
  },
];

describe('findDuplicates', () => {
  describe('when a row equals a stored transaction', () => {
    it('finds a row equal in day, amount, merchant and purpose', () => {
      const row = createRow();

      expect(findDuplicates([row], [createTransaction()])).toEqual([row]);
    });

    it.each(DIFFERENT)('finds nothing when $what differs', ({ parts }) => {
      expect(findDuplicates([createRow(parts)], [createTransaction()])).toEqual(
        [],
      );
    });

    it('finds nothing when a word moved from the merchant to the purpose', () => {
      const row = createRow({ merchant: 'nordwind', purpose: 'markt Abo' });
      const stored = createTransaction({
        merchant: 'nordwind markt',
        purpose: 'Abo',
      });

      expect(findDuplicates([row], [stored])).toEqual([]);
    });

    it.each(SAME_MERCHANT)(
      'finds a row whose merchant has $what',
      ({ merchant }) => {
        const row = createRow({ merchant });

        expect(findDuplicates([row], [createTransaction()])).toEqual([row]);
      },
    );

    it.each(SAME_PURPOSE)(
      'finds a row whose purpose has extra spaces $what',
      ({ purpose }) => {
        const row = createRow({ purpose });

        expect(findDuplicates([row], [createTransaction()])).toEqual([row]);
      },
    );

    it.each(SAME_PURPOSE)(
      'finds a row when the stored purpose has extra spaces $what',
      ({ purpose }) => {
        const row = createRow();

        expect(findDuplicates([row], [createTransaction({ purpose })])).toEqual(
          [row],
        );
      },
    );

    it.each(OTHER_WHITE_SPACE)(
      'finds a row whose purpose has $what',
      ({ purpose }) => {
        const row = createRow({ purpose });

        expect(findDuplicates([row], [createTransaction()])).toEqual([row]);
      },
    );

    it.each(OTHER_WHITE_SPACE)(
      'finds a row when the stored purpose has $what',
      ({ purpose }) => {
        const row = createRow();

        expect(findDuplicates([row], [createTransaction({ purpose })])).toEqual(
          [row],
        );
      },
    );
  });

  describe('when rows are equal to each other', () => {
    const first = createRow({ place: 0 });
    const second = createRow({ place: 1 });
    const third = createRow({ place: 2 });

    it('finds none of two equal rows when none is stored', () => {
      expect(findDuplicates([first, second], [])).toEqual([]);
    });

    it('finds only the first of two equal rows when one is stored', () => {
      expect(findDuplicates([first, second], [createTransaction()])).toEqual([
        first,
      ]);
    });

    it('finds only the first when the second is spelled as the stored one', () => {
      const otherSpelling = createRow({ merchant: 'NORDWIND MARKT', place: 0 });

      expect(
        findDuplicates([otherSpelling, second], [createTransaction()]),
      ).toEqual([otherSpelling]);
    });

    it('finds the first two of three equal rows when two are stored', () => {
      expect(
        findDuplicates(
          [first, second, third],
          [createTransaction(), createTransaction()],
        ),
      ).toEqual([first, second]);
    });

    it('finds one row once when two equal ones are stored', () => {
      expect(
        findDuplicates([first], [createTransaction(), createTransaction()]),
      ).toEqual([first]);
    });
  });

  it('finds nothing without rows', () => {
    expect(findDuplicates([], [createTransaction()])).toEqual([]);
  });

  it("keeps the file's order and the rows as they are among other rows", () => {
    // Places with gaps, as Unreadable rows leave them; stored in another order.
    const newRow = createRow({ purpose: 'Abo 12', place: 1 });
    const verlag = createRow({
      merchant: 'SEEBLICK Verlag 12 AG',
      purpose: ' Abo   Herbst ',
      place: 3,
      balanceText: '1.162,32 ',
    });
    const markt = createRow({ place: 4, balanceText: '' });
    const secondVerlag = createRow({ ...verlag, place: 7 });
    const versand = createRow({ merchant: 'Möwe Versand', place: 9 });

    expect(
      findDuplicates(
        [newRow, verlag, markt, secondVerlag, versand],
        [
          createTransaction({ merchant: 'Möwe Versand' }),
          createTransaction(),
          createTransaction({
            merchant: 'Seeblick Verlag',
            purpose: 'Abo Herbst',
          }),
        ],
      ),
    ).toEqual([
      {
        day: '2026-10-25',
        cents: -4_218,
        merchant: 'SEEBLICK Verlag 12 AG',
        purpose: ' Abo   Herbst ',
        place: 3,
        balanceText: '1.162,32 ',
      },
      {
        day: '2026-10-25',
        cents: -4_218,
        merchant: 'Nordwind Markt GmbH',
        purpose: 'Bestellung Kiel 2281',
        place: 4,
        balanceText: '',
      },
      {
        day: '2026-10-25',
        cents: -4_218,
        merchant: 'Möwe Versand',
        purpose: 'Bestellung Kiel 2281',
        place: 9,
        balanceText: '1.204,50',
      },
    ]);
  });
});

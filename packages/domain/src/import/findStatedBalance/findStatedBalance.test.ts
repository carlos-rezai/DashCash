import { describe, expect, it } from 'vitest';
import { toCents } from '../../money/cents/cents.ts';
import type { ImportRow } from '../readImportRows/readImportRows.ts';
import { findStatedBalance } from './findStatedBalance.ts';

// The Stated balance (19 design log Q18, correction C17): the balance cell of the
// newest row, for that row's day. The newest is the row with the latest day,
// wherever it stands. Several rows of that day are ordered by their own balances:
// each is the one before it plus the row's amount, read downwards or upwards.

function createRow(
  day: string,
  balanceText: string,
  cents = -4_218,
): ImportRow {
  return {
    day,
    cents: toCents(cents),
    merchant: 'Nordwind Markt GmbH',
    purpose: 'Bestellung Kiel 2281',
    place: 0,
    balanceText,
  };
}

const NO_BALANCE = [
  { what: 'is empty', balanceText: '' },
  { what: 'holds no amount', balanceText: 'k. A.' },
  { what: 'has a decimal point', balanceText: '1204.50' },
];

describe('findStatedBalance', () => {
  // The days cross the end of a month, so the later one has the lower number.
  it('is the balance of the first row when the newest row is first', () => {
    expect(
      findStatedBalance([
        createRow('2026-10-01', '1.204,50'),
        createRow('2026-09-30', '1.246,68'),
        createRow('2026-09-29', '1.288,86'),
      ]),
    ).toEqual({ day: '2026-10-01', cents: 120_450 });
  });

  it('is the balance of the last row when the newest row is last', () => {
    expect(
      findStatedBalance([
        createRow('2026-09-29', '1.288,86'),
        createRow('2026-09-30', '1.246,68'),
        createRow('2026-10-01', '1.204,50'),
      ]),
    ).toEqual({ day: '2026-10-01', cents: 120_450 });
  });

  it('is the balance of the first row when every row is of one day, newest first', () => {
    expect(
      findStatedBalance([
        createRow('2026-10-25', '1.204,50'),
        createRow('2026-10-25', '1.246,68'),
        createRow('2026-10-25', '1.288,86'),
      ]),
    ).toEqual({ day: '2026-10-25', cents: 120_450 });
  });

  it('is the balance of the last row when the newest day has several rows at the end', () => {
    expect(
      findStatedBalance([
        createRow('2026-10-24', '1.288,86'),
        createRow('2026-10-25', '1.246,68'),
        createRow('2026-10-25', '1.204,50'),
      ]),
    ).toEqual({ day: '2026-10-25', cents: 120_450 });
  });

  it('is the balance of the only row', () => {
    expect(findStatedBalance([createRow('2026-10-25', '1.204,50')])).toEqual({
      day: '2026-10-25',
      cents: 120_450,
    });
  });

  describe('when a row in the middle has the latest day', () => {
    it('is the balance of that row when the first row is after the last row', () => {
      expect(
        findStatedBalance([
          createRow('2026-10-25', '1.204,50'),
          createRow('2026-10-27', '1.246,68'),
          createRow('2026-10-24', '1.288,86'),
        ]),
      ).toEqual({ day: '2026-10-27', cents: 124_668 });
    });

    it('is the balance of that row when the last row is after the first row', () => {
      expect(
        findStatedBalance([
          createRow('2026-10-24', '1.288,86'),
          createRow('2026-10-27', '1.246,68'),
          createRow('2026-10-25', '1.204,50'),
        ]),
      ).toEqual({ day: '2026-10-27', cents: 124_668 });
    });

    it('is the balance of that row when no other row has one that can be read', () => {
      expect(
        findStatedBalance([
          createRow('2026-10-25', ''),
          createRow('2026-10-27', '1.246,68'),
          createRow('2026-10-24', 'k. A.'),
        ]),
      ).toEqual({ day: '2026-10-27', cents: 124_668 });
    });
  });

  // Three bookings of the latest day, in the order they were made. The balances
  // of the earlier days fit none of them.
  const MORNING = createRow('2026-10-25', '957,82', -4_218);
  const NOON = createRow('2026-10-25', '1.207,82', 25_000);
  const EVENING = createRow('2026-10-25', '1.204,50', -332);
  const EARLIER = createRow('2026-10-24', '777,00', -1_999);
  const EARLIEST = createRow('2026-10-23', '555,00', 4_711);

  describe('when several rows have the latest day', () => {
    it.each([
      { file: 'two rows, newest last', rows: [NOON, EVENING] },
      { file: 'two rows, newest first', rows: [EVENING, NOON] },
      { file: 'three rows, newest last', rows: [MORNING, NOON, EVENING] },
      { file: 'three rows, newest first', rows: [EVENING, NOON, MORNING] },
      {
        file: 'three rows above earlier ones, newest last',
        rows: [MORNING, NOON, EVENING, EARLIER],
      },
      {
        file: 'three rows above earlier ones, newest first',
        rows: [EVENING, NOON, MORNING, EARLIER],
      },
      {
        file: 'three rows below earlier ones, newest last',
        rows: [EARLIER, MORNING, NOON, EVENING],
      },
      {
        file: 'three rows below earlier ones, newest first',
        rows: [EARLIER, EVENING, NOON, MORNING],
      },
      {
        file: 'three rows in the middle, newest last',
        rows: [EARLIER, MORNING, NOON, EVENING, EARLIEST],
      },
      {
        file: 'three rows in the middle, newest first',
        rows: [EARLIER, EVENING, NOON, MORNING, EARLIEST],
      },
      {
        file: 'three rows with earlier ones between them, newest last',
        rows: [MORNING, EARLIER, NOON, EARLIEST, EVENING],
      },
      {
        file: 'three rows with earlier ones between them, newest first',
        rows: [EVENING, EARLIER, NOON, EARLIEST, MORNING],
      },
    ])('is the balance of the last booking: $file', ({ rows }) => {
      expect(findStatedBalance(rows)).toEqual({
        day: '2026-10-25',
        cents: 120_450,
      });
    });

    // One balance is a cent off, so the chain breaks at that row.
    it.each([
      {
        chain: 'two rows',
        rows: [NOON, createRow('2026-10-25', '1.204,51', -332)],
      },
      {
        chain: 'three rows, broken at the oldest',
        rows: [createRow('2026-10-25', '957,83', -4_218), NOON, EVENING],
      },
      {
        chain: 'three rows, broken at the one between',
        rows: [MORNING, createRow('2026-10-25', '1.207,83', 25_000), EVENING],
      },
      {
        chain: 'three rows, broken at the newest',
        rows: [MORNING, NOON, createRow('2026-10-25', '1.204,51', -332)],
      },
      { chain: 'three rows in no order', rows: [NOON, MORNING, EVENING] },
    ])(
      'is null when their balances fit neither downwards nor upwards: $chain',
      ({ rows }) => {
        expect(findStatedBalance(rows)).toBeNull();
        expect(findStatedBalance(rows.toReversed())).toBeNull();
      },
    );

    it.each([
      {
        amounts: 'two that cancel out',
        rows: [
          createRow('2026-10-25', '1.000,00', -5_000),
          createRow('2026-10-25', '1.050,00', 5_000),
        ],
      },
      {
        amounts: 'three that cancel out, with one balance at both ends',
        rows: [
          createRow('2026-10-25', '1.000,00', -5_000),
          createRow('2026-10-25', '1.050,00', 5_000),
          createRow('2026-10-25', '1.000,00', -5_000),
        ],
      },
      {
        amounts: 'two of 0',
        rows: [
          createRow('2026-10-25', '1.000,00', 0),
          createRow('2026-10-25', '1.000,00', 0),
        ],
      },
    ])(
      'is null when their balances fit downwards and upwards: $amounts',
      ({ rows }) => {
        expect(findStatedBalance(rows)).toBeNull();
      },
    );

    describe.each(NO_BALANCE)(
      'and a balance among them $what',
      ({ balanceText }) => {
        it('is null for the oldest of three', () => {
          const oldest = createRow('2026-10-25', balanceText, -4_218);

          expect(findStatedBalance([EVENING, NOON, oldest])).toBeNull();
        });

        it('is null for the one between', () => {
          const between = createRow('2026-10-25', balanceText, 25_000);

          expect(findStatedBalance([EVENING, between, MORNING])).toBeNull();
        });
      },
    );

    // Read as 0, each empty cell would make the balances fit.
    it.each([
      {
        row: 'the oldest of two',
        rows: [
          createRow('2026-10-25', '20,00', 2_000),
          createRow('2026-10-25', '', -5_000),
        ],
      },
      {
        row: 'the one between',
        rows: [
          createRow('2026-10-25', '20,00', 2_000),
          createRow('2026-10-25', '', -5_000),
          createRow('2026-10-25', '50,00', 1_000),
        ],
      },
    ])('never takes an empty balance for 0: $row', ({ rows }) => {
      expect(findStatedBalance(rows)).toBeNull();
    });
  });

  it.each([
    { what: 'a negative balance', balanceText: '-310,25', cents: -31_025 },
    { what: 'a balance of 0', balanceText: '0,00', cents: 0 },
    {
      what: 'a balance with its currency',
      balanceText: '1.204,50 EUR',
      cents: 120_450,
    },
  ])('reads $what', ({ balanceText, cents }) => {
    expect(findStatedBalance([createRow('2026-10-25', balanceText)])).toEqual({
      day: '2026-10-25',
      cents,
    });
  });

  describe.each(NO_BALANCE)(
    'when the balance cell of the newest row $what',
    ({ balanceText }) => {
      it('is null with the newest row first and a readable cell below it', () => {
        expect(
          findStatedBalance([
            createRow('2026-10-25', balanceText),
            createRow('2026-10-25', '1.246,68'),
            createRow('2026-10-24', '1.288,86'),
          ]),
        ).toBeNull();
      });

      it('is null with the newest row last and a readable cell above it', () => {
        expect(
          findStatedBalance([
            createRow('2026-10-24', '1.288,86'),
            createRow('2026-10-25', '1.246,68'),
            createRow('2026-10-25', balanceText),
          ]),
        ).toBeNull();
      });
    },
  );

  it('is null when no row has a balance, as without a balance column', () => {
    expect(
      findStatedBalance([
        createRow('2026-10-25', ''),
        createRow('2026-10-24', ''),
      ]),
    ).toBeNull();
  });

  it('is null without rows', () => {
    expect(findStatedBalance([])).toBeNull();
  });
});

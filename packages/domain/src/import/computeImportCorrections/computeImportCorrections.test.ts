import { describe, expect, it } from 'vitest';
import {
  ACCOUNT_TYPES,
  type AccountType,
} from '../../accounts/accountTypes/accountTypes.ts';
import {
  computeBalanceToday,
  type AnchoredAccount,
  type DatedCents,
} from '../../accounts/balanceToday/balanceToday.ts';
import { toCents, type Cents } from '../../money/cents/cents.ts';
import { computeImportCorrections } from './computeImportCorrections.ts';

// A balance the user corrected stays right when a later file brings the rows
// that explain it (19 design log Q20, Q21): the New rows after the Anchor day
// belong to the day of the first Balance correction that is not before them,
// and that day gets one correction of the opposite of what they do to the
// balance. `toEqual` and `toBe` tell 0 from -0.

const ANCHOR_DAY = '2026-10-01';

const GIRO: AnchoredAccount = {
  type: 'income',
  anchor: toCents(148_000),
  anchorDay: ANCHOR_DAY,
};

const MORTGAGE: AnchoredAccount = {
  type: 'mortgage',
  anchor: toCents(9_000_000),
  anchorDay: ANCHOR_DAY,
};

// Takes what toCents takes, so that the cases below stay readable.
function on(day: string, value: number): DatedCents {
  return { day, cents: toCents(value) };
}

// `balance` is the Balance today after the import, worked out by hand: the
// Anchor, plus `corrections`, plus what the rows after the last of them do.
type ImportCase = {
  case: string;
  account: AnchoredAccount;
  corrections: DatedCents[];
  newRows: DatedCents[];
  expected: DatedCents[];
  balance: Cents;
};

const CASES: ImportCase[] = [
  {
    // The example of Q20: 1.480,00 €, corrected to the bank's 1.500,00 €.
    case: 'the missing row of a corrected balance',
    account: GIRO,
    corrections: [on('2026-10-26', 2_000)],
    newRows: [on('2026-10-20', 2_000)],
    expected: [on('2026-10-26', -2_000)],
    balance: toCents(150_000),
  },
  {
    case: 'rows before each of two corrections',
    account: GIRO,
    corrections: [on('2026-10-26', 2_000), on('2026-11-30', -1_500)],
    newRows: [
      on('2026-10-20', 2_000),
      on('2026-10-22', -700),
      on('2026-11-05', -4_599),
      on('2026-11-28', 1_000),
    ],
    expected: [on('2026-10-26', -1_300), on('2026-11-30', 3_599)],
    balance: toCents(148_500),
  },
  {
    case: 'rows around the only correction',
    account: GIRO,
    corrections: [on('2026-10-26', 2_000)],
    newRows: [
      on('2026-10-25', 300),
      on('2026-10-26', 1_200),
      on('2026-10-27', -450),
    ],
    expected: [on('2026-10-26', -1_500)],
    balance: toCents(149_550),
  },
  {
    case: 'rows around the first of two corrections',
    account: GIRO,
    corrections: [on('2026-10-26', 2_000), on('2026-11-30', -1_500)],
    newRows: [on('2026-10-26', 1_200), on('2026-10-27', -450)],
    expected: [on('2026-10-26', -1_200), on('2026-11-30', 450)],
    balance: toCents(148_500),
  },
  {
    // Up to the Anchor day, and after the last correction.
    case: 'rows that belong to no correction',
    account: GIRO,
    corrections: [on('2026-10-26', 2_000)],
    newRows: [
      on('2026-09-30', 900),
      on('2026-10-01', -3_100),
      on('2026-10-27', -450),
      on('2026-11-15', 5_000),
    ],
    expected: [],
    balance: toCents(154_550),
  },
  {
    case: 'rows from the Anchor day on',
    account: GIRO,
    corrections: [on('2026-10-26', 2_000)],
    newRows: [on('2026-10-01', -3_100), on('2026-10-02', -640)],
    expected: [on('2026-10-26', 640)],
    balance: toCents(150_000),
  },
  {
    case: 'corrections only up to the Anchor day',
    account: GIRO,
    corrections: [on('2026-09-28', 500), on('2026-10-01', 700)],
    newRows: [
      on('2026-09-27', 1_000),
      on('2026-10-01', -300),
      on('2026-10-02', -640),
    ],
    expected: [],
    balance: toCents(148_560),
  },
  {
    case: 'corrections around the Anchor day',
    account: GIRO,
    corrections: [
      on('2026-09-28', 500),
      on('2026-10-01', 700),
      on('2026-10-26', 2_000),
    ],
    newRows: [
      on('2026-09-27', 1_000),
      on('2026-10-01', -300),
      on('2026-10-02', -640),
    ],
    expected: [on('2026-10-26', 640)],
    balance: toCents(151_200),
  },
  {
    case: 'two corrections on one day',
    account: GIRO,
    corrections: [on('2026-10-26', 2_000), on('2026-10-26', -300)],
    newRows: [on('2026-10-20', 2_000)],
    expected: [on('2026-10-26', -2_000)],
    balance: toCents(149_700),
  },
  {
    case: 'a day corrected twice, another between',
    account: GIRO,
    corrections: [
      on('2026-10-26', 2_000),
      on('2026-11-30', -1_500),
      on('2026-10-26', -300),
    ],
    newRows: [on('2026-10-20', 2_000), on('2026-11-05', -4_599)],
    expected: [on('2026-10-26', -2_000), on('2026-11-30', 4_599)],
    balance: toCents(148_200),
  },
  {
    case: 'corrections and rows out of order',
    account: GIRO,
    corrections: [
      on('2026-11-30', -1_500),
      on('2026-10-26', 2_000),
      on('2026-12-15', 800),
    ],
    newRows: [
      on('2026-12-01', -250),
      on('2026-12-20', 6_000),
      on('2026-10-20', 2_000),
      on('2026-11-05', -4_599),
    ],
    expected: [
      on('2026-10-26', -2_000),
      on('2026-11-30', 4_599),
      on('2026-12-15', 250),
    ],
    balance: toCents(155_300),
  },
  {
    case: 'rows whose sum is 0',
    account: GIRO,
    corrections: [on('2026-10-26', 2_000)],
    newRows: [on('2026-10-20', 2_500), on('2026-10-22', -2_500)],
    expected: [],
    balance: toCents(150_000),
  },
  {
    case: 'a sum of 0 for one of two corrections',
    account: GIRO,
    corrections: [on('2026-10-26', 2_000), on('2026-11-30', -1_500)],
    newRows: [
      on('2026-10-20', 2_500),
      on('2026-10-22', -2_500),
      on('2026-11-05', -4_599),
    ],
    expected: [on('2026-11-30', 4_599)],
    balance: toCents(148_500),
  },
  {
    case: 'opposite sums for two corrections',
    account: GIRO,
    corrections: [on('2026-10-26', 2_000), on('2026-11-30', -1_500)],
    newRows: [on('2026-10-20', 2_500), on('2026-11-05', -2_500)],
    expected: [on('2026-10-26', -2_500), on('2026-11-30', 2_500)],
    balance: toCents(148_500),
  },
  {
    // The bank books a payment with a plus sign, which lowers the Restschuld.
    case: 'payments and charges of a mortgage',
    account: MORTGAGE,
    corrections: [on('2026-10-26', -20_000), on('2026-11-30', 3_000)],
    newRows: [
      on('2026-10-20', 95_500),
      on('2026-10-24', -1_250),
      on('2026-11-02', -1_400),
      on('2026-12-02', 95_500),
    ],
    expected: [on('2026-10-26', 94_250), on('2026-11-30', -1_400)],
    balance: toCents(8_887_500),
  },
  {
    case: 'rows of a mortgage whose sum is 0',
    account: MORTGAGE,
    corrections: [on('2026-10-26', -20_000)],
    newRows: [on('2026-10-20', -1_250), on('2026-10-22', 1_250)],
    expected: [],
    balance: toCents(8_980_000),
  },
  {
    case: 'no corrections',
    account: GIRO,
    corrections: [],
    newRows: [on('2026-10-20', 2_000), on('2026-11-05', -4_599)],
    expected: [],
    balance: toCents(145_401),
  },
  {
    case: 'no rows',
    account: GIRO,
    corrections: [on('2026-10-26', 2_000)],
    newRows: [],
    expected: [],
    balance: toCents(150_000),
  },
];

describe('computeImportCorrections', () => {
  it.each(CASES)(
    'gives the corrections for $case',
    ({ account, corrections, newRows, expected }) => {
      expect(computeImportCorrections(account, corrections, newRows)).toEqual(
        expected,
      );
    },
  );

  it.each(CASES)(
    'gives a Balance today of $balance for $case',
    ({ account, corrections, newRows, balance }) => {
      const added = computeImportCorrections(account, corrections, newRows);

      expect(
        computeBalanceToday(
          account,
          [...corrections, ...added].map(({ cents }) => cents),
          newRows,
        ),
      ).toBe(balance);
    },
  );

  it.each(
    ACCOUNT_TYPES.filter((type) => type !== 'mortgage').map(
      (type): { type: AccountType } => ({ type }),
    ),
  )('gives the opposite of the sum for the type $type', ({ type }) => {
    expect(
      computeImportCorrections(
        { type, anchor: toCents(50_000), anchorDay: ANCHOR_DAY },
        [on('2026-10-26', 2_000)],
        [on('2026-10-20', 1_200), on('2026-10-22', -4_750)],
      ),
    ).toEqual([on('2026-10-26', 3_550)]);
  });
});

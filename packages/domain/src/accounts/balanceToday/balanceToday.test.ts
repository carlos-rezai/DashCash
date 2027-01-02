import { describe, expect, it } from 'vitest';
import { toCents, type Cents } from '../../money/cents/cents.ts';
import { ACCOUNT_TYPES } from '../accountTypes/accountTypes.ts';
import {
  computeBalanceCorrection,
  computeBalanceToday,
  type AnchoredAccount,
} from './balanceToday.ts';

// Balance today and Balance correction (11 design log Q11): the Balance today
// is the Anchor plus every Balance correction; editing the balance stores
// the difference to the Balance today as one Balance correction, none at 0.
// The Transactions after the Anchor day count too (19 design log Q19 to Q21).

const ANCHOR_DAY = '2026-09-15';

function anchoredGiro(anchor: Cents): AnchoredAccount {
  return { type: 'income', anchor, anchorDay: ANCHOR_DAY };
}

function anchoredMortgage(anchor: Cents): AnchoredAccount {
  return { type: 'mortgage', anchor, anchorDay: ANCHOR_DAY };
}

describe('computeBalanceToday', () => {
  it('is the Anchor when there are no corrections', () => {
    expect(computeBalanceToday(anchoredGiro(toCents(141_200)), [], [])).toBe(
      141_200,
    );
  });

  it('adds one correction to the Anchor', () => {
    expect(
      computeBalanceToday(
        anchoredGiro(toCents(141_200)),
        [toCents(11_760)],
        [],
      ),
    ).toBe(152_960);
  });

  it('adds several corrections to the Anchor', () => {
    expect(
      computeBalanceToday(
        anchoredGiro(toCents(100_000)),
        [toCents(2_500), toCents(-700), toCents(12)],
        [],
      ),
    ).toBe(101_812);
  });

  it('keeps a negative Anchor negative without corrections', () => {
    expect(computeBalanceToday(anchoredGiro(toCents(-8_640)), [], [])).toBe(
      -8_640,
    );
  });

  it('adds negative corrections', () => {
    expect(
      computeBalanceToday(
        anchoredGiro(toCents(-8_640)),
        [toCents(-1_360), toCents(-500)],
        [],
      ),
    ).toBe(-10_500);
  });

  it('crosses zero when the corrections outweigh the Anchor', () => {
    expect(
      computeBalanceToday(anchoredGiro(toCents(5_000)), [toCents(-7_500)], []),
    ).toBe(-2_500);
  });

  it('is 0 when the corrections cancel the Anchor', () => {
    expect(
      computeBalanceToday(
        anchoredGiro(toCents(-8_640)),
        [toCents(4_000), toCents(4_640)],
        [],
      ),
    ).toBe(0);
  });

  // The Anchor holds at the end of the Anchor day, so a Transaction up to
  // that day is history.
  it.each([
    { case: 'before', day: '2026-09-14', balance: 141_200 },
    { case: 'on', day: '2026-09-15', balance: 141_200 },
    { case: 'just after', day: '2026-09-16', balance: 143_700 },
  ])(
    'is $balance with a Transaction of 2500 $case the Anchor day',
    ({ day, balance }) => {
      expect(
        computeBalanceToday(
          anchoredGiro(toCents(141_200)),
          [],
          [{ day, cents: toCents(2_500) }],
        ),
      ).toBe(balance);
    },
  );

  it('adds the corrections and the Transactions after the Anchor day together', () => {
    expect(
      computeBalanceToday(
        anchoredGiro(toCents(100_000)),
        [toCents(2_500), toCents(-700)],
        [
          { day: '2026-10-02', cents: toCents(-6_480) },
          { day: '2026-09-16', cents: toCents(30_000) },
          { day: '2026-09-15', cents: toCents(-1_999) },
          { day: '2026-08-31', cents: toCents(4_005) },
          { day: '2026-10-02', cents: toCents(-35) },
        ],
      ),
    ).toBe(125_285);
  });

  it.each(
    ACCOUNT_TYPES.filter((type) => type !== 'mortgage').map((type) => ({
      type,
    })),
  )('adds the Transactions of a $type account', ({ type }) => {
    expect(
      computeBalanceToday(
        { type, anchor: toCents(50_000), anchorDay: ANCHOR_DAY },
        [],
        [
          { day: '2026-09-16', cents: toCents(1_200) },
          { day: '2026-09-17', cents: toCents(-4_750) },
        ],
      ),
    ).toBe(46_450);
  });

  // A mortgage's Restschuld is stored positive; the bank books a payment with
  // a plus sign and a charge with a minus sign.
  it('lowers the Restschuld of a mortgage by a payment', () => {
    expect(
      computeBalanceToday(
        anchoredMortgage(toCents(9_000_000)),
        [],
        [{ day: '2026-09-16', cents: toCents(95_500) }],
      ),
    ).toBe(8_904_500);
  });

  it('raises the Restschuld of a mortgage by a charge', () => {
    expect(
      computeBalanceToday(
        anchoredMortgage(toCents(9_000_000)),
        [],
        [{ day: '2026-09-16', cents: toCents(-1_250) }],
      ),
    ).toBe(9_001_250);
  });

  it('adds the corrections of a mortgage and subtracts its Transactions', () => {
    expect(
      computeBalanceToday(
        anchoredMortgage(toCents(9_000_000)),
        [toCents(20_000), toCents(-3_000)],
        [
          { day: '2026-09-30', cents: toCents(95_500) },
          { day: '2026-10-01', cents: toCents(40_000) },
        ],
      ),
    ).toBe(8_881_500);
  });

  it('leaves the Transactions of a mortgage up to its Anchor day out', () => {
    expect(
      computeBalanceToday(
        anchoredMortgage(toCents(9_000_000)),
        [],
        [
          { day: '2026-09-14', cents: toCents(95_500) },
          { day: '2026-09-15', cents: toCents(40_000) },
        ],
      ),
    ).toBe(9_000_000);
  });
});

describe('computeBalanceCorrection', () => {
  it('is the positive difference when the entered balance is higher', () => {
    expect(computeBalanceCorrection(toCents(141_200), toCents(152_960))).toBe(
      11_760,
    );
  });

  it('is the negative difference when the entered balance is lower', () => {
    expect(computeBalanceCorrection(toCents(152_960), toCents(141_200))).toBe(
      -11_760,
    );
  });

  it('is 0 when the entered balance equals the Balance today', () => {
    expect(computeBalanceCorrection(toCents(152_960), toCents(152_960))).toBe(
      0,
    );
  });

  it('is the difference between two negative balances', () => {
    expect(computeBalanceCorrection(toCents(-8_640), toCents(-10_000))).toBe(
      -1_360,
    );
  });

  it('brings the Balance today to the entered balance', () => {
    const account = anchoredGiro(toCents(-8_640));
    const corrections = [toCents(2_000)];
    const balanceToday = computeBalanceToday(account, corrections, []);
    const entered = toCents(3_210);
    const correction = computeBalanceCorrection(balanceToday, entered);

    expect(computeBalanceToday(account, [...corrections, correction], [])).toBe(
      entered,
    );
  });
});

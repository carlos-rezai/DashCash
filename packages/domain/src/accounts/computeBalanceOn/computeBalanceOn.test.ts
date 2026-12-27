import { describe, expect, it } from 'vitest';
import { toCents, type Cents } from '../../money/cents/cents.ts';
import { ACCOUNT_TYPES } from '../accountTypes/accountTypes.ts';
import {
  computeBalanceToday,
  type AnchoredAccount,
} from '../balanceToday/balanceToday.ts';
import { computeBalanceOn } from './computeBalanceOn.ts';

// The balance on a day (19 design log Q19, Q21): from the Anchor forwards with
// the Balance corrections and the Transactions, backwards with the
// Transactions alone. The Anchor holds at the end of the Anchor day.

const ANCHOR_DAY = '2026-09-15';
const LATER_DAY = '2026-09-20';
const EARLIER_DAY = '2026-09-10';

function anchoredGiro(anchor: Cents): AnchoredAccount {
  return { type: 'income', anchor, anchorDay: ANCHOR_DAY };
}

function anchoredMortgage(anchor: Cents): AnchoredAccount {
  return { type: 'mortgage', anchor, anchorDay: ANCHOR_DAY };
}

describe('computeBalanceOn', () => {
  it.each([
    { case: 'before', day: EARLIER_DAY },
    { case: 'on', day: ANCHOR_DAY },
    { case: 'after', day: LATER_DAY },
  ])(
    'is the Anchor on a day $case the Anchor day when nothing is booked',
    ({ day }) => {
      expect(
        computeBalanceOn(day, anchoredGiro(toCents(141_200)), [], []),
      ).toBe(141_200);
    },
  );

  describe('on the Anchor day', () => {
    it.each([
      { case: 'before', booked: '2026-09-14' },
      { case: 'on', booked: '2026-09-15' },
      { case: 'just after', booked: '2026-09-16' },
    ])('leaves a Transaction $case the Anchor day out', ({ booked }) => {
      expect(
        computeBalanceOn(
          ANCHOR_DAY,
          anchoredGiro(toCents(141_200)),
          [],
          [{ day: booked, cents: toCents(2_500) }],
        ),
      ).toBe(141_200);
    });

    it('adds a correction of that day and leaves one of the next day out', () => {
      expect(
        computeBalanceOn(
          ANCHOR_DAY,
          anchoredGiro(toCents(141_200)),
          [
            { day: '2026-09-15', cents: toCents(11_760) },
            { day: '2026-09-16', cents: toCents(305) },
          ],
          [],
        ),
      ).toBe(152_960);
    });
  });

  describe('after the Anchor day', () => {
    it.each([
      { case: 'before the Anchor day', booked: '2026-09-14', balance: 141_200 },
      { case: 'on the Anchor day', booked: '2026-09-15', balance: 141_200 },
      {
        case: 'just after the Anchor day',
        booked: '2026-09-16',
        balance: 143_700,
      },
      { case: 'on the day', booked: '2026-09-20', balance: 143_700 },
      { case: 'just after the day', booked: '2026-09-21', balance: 141_200 },
    ])(
      'is $balance with a Transaction of 2500 $case',
      ({ booked, balance }) => {
        expect(
          computeBalanceOn(
            LATER_DAY,
            anchoredGiro(toCents(141_200)),
            [],
            [{ day: booked, cents: toCents(2_500) }],
          ),
        ).toBe(balance);
      },
    );

    it.each([
      { case: 'on the Anchor day', corrected: '2026-09-15', balance: 140_500 },
      { case: 'on the day', corrected: '2026-09-20', balance: 140_500 },
      { case: 'just after the day', corrected: '2026-09-21', balance: 141_200 },
    ])(
      'is $balance with a correction of -700 $case',
      ({ corrected, balance }) => {
        expect(
          computeBalanceOn(
            LATER_DAY,
            anchoredGiro(toCents(141_200)),
            [{ day: corrected, cents: toCents(-700) }],
            [],
          ),
        ).toBe(balance);
      },
    );

    it('adds the corrections and the Transactions together, over the end of a year', () => {
      expect(
        computeBalanceOn(
          '2027-01-02',
          anchoredGiro(toCents(100_000)),
          [
            { day: '2026-10-26', cents: toCents(2_500) },
            { day: '2027-01-02', cents: toCents(-700) },
            { day: '2027-01-03', cents: toCents(9_000) },
          ],
          [
            { day: '2027-01-03', cents: toCents(50_000) },
            { day: '2027-01-02', cents: toCents(-6_480) },
            { day: '2026-12-31', cents: toCents(30_000) },
            { day: '2026-09-15', cents: toCents(-1_999) },
            { day: '2026-08-31', cents: toCents(4_005) },
            { day: '2026-12-31', cents: toCents(-35) },
          ],
        ),
      ).toBe(125_285);
    });
  });

  describe('before the Anchor day', () => {
    it.each([
      { case: 'before the day', booked: '2026-09-09', balance: 141_200 },
      { case: 'on the day', booked: '2026-09-10', balance: 141_200 },
      { case: 'just after the day', booked: '2026-09-11', balance: 138_700 },
      { case: 'on the Anchor day', booked: '2026-09-15', balance: 138_700 },
      {
        case: 'just after the Anchor day',
        booked: '2026-09-16',
        balance: 141_200,
      },
    ])(
      'is $balance with a Transaction of 2500 $case',
      ({ booked, balance }) => {
        expect(
          computeBalanceOn(
            EARLIER_DAY,
            anchoredGiro(toCents(141_200)),
            [],
            [{ day: booked, cents: toCents(2_500) }],
          ),
        ).toBe(balance);
      },
    );

    it('takes back the Transactions of the Anchor day on the day just before it', () => {
      expect(
        computeBalanceOn(
          '2026-09-14',
          anchoredGiro(toCents(141_200)),
          [],
          [
            { day: '2026-09-15', cents: toCents(-6_480) },
            { day: '2026-09-15', cents: toCents(2_500) },
          ],
        ),
      ).toBe(145_180);
    });

    it.each([
      { case: 'on the day', corrected: '2026-09-10' },
      { case: 'on the Anchor day', corrected: '2026-09-15' },
      { case: 'after the Anchor day', corrected: '2026-09-16' },
    ])('leaves a correction $case out', ({ corrected }) => {
      expect(
        computeBalanceOn(
          EARLIER_DAY,
          anchoredGiro(toCents(141_200)),
          [{ day: corrected, cents: toCents(11_760) }],
          [],
        ),
      ).toBe(141_200);
    });

    it('takes back only the Transactions after the day, over the end of a year', () => {
      expect(
        computeBalanceOn(
          '2025-12-31',
          anchoredGiro(toCents(-8_640)),
          [{ day: '2026-09-15', cents: toCents(2_000) }],
          [
            { day: '2026-09-16', cents: toCents(50_000) },
            { day: '2026-09-15', cents: toCents(-1_999) },
            { day: '2026-01-02', cents: toCents(30_000) },
            { day: '2025-12-31', cents: toCents(-6_480) },
            { day: '2025-11-30', cents: toCents(4_005) },
          ],
        ),
      ).toBe(-36_641);
    });
  });

  // The bank books a payment on a mortgage with a plus sign and a charge with
  // a minus sign; the Restschuld is stored positive.
  describe('of a mortgage', () => {
    it.each([
      { case: 'lowers', booked: 95_500, by: 'payment', balance: 8_904_500 },
      { case: 'raises', booked: -1_250, by: 'charge', balance: 9_001_250 },
    ])(
      '$case the Restschuld by a $by after the Anchor day',
      ({ booked, balance }) => {
        expect(
          computeBalanceOn(
            LATER_DAY,
            anchoredMortgage(toCents(9_000_000)),
            [],
            [{ day: '2026-09-16', cents: toCents(booked) }],
          ),
        ).toBe(balance);
      },
    );

    it.each([
      { case: 'higher', booked: 95_500, by: 'payment', balance: 9_095_500 },
      { case: 'lower', booked: -1_250, by: 'charge', balance: 8_998_750 },
    ])(
      'has a $case Restschuld before a $by up to the Anchor day',
      ({ booked, balance }) => {
        expect(
          computeBalanceOn(
            EARLIER_DAY,
            anchoredMortgage(toCents(9_000_000)),
            [],
            [{ day: '2026-09-15', cents: toCents(booked) }],
          ),
        ).toBe(balance);
      },
    );

    it('adds the corrections up to the day', () => {
      expect(
        computeBalanceOn(
          LATER_DAY,
          anchoredMortgage(toCents(9_000_000)),
          [
            { day: '2026-09-20', cents: toCents(20_000) },
            { day: '2026-09-21', cents: toCents(-3_000) },
          ],
          [],
        ),
      ).toBe(9_020_000);
    });
  });

  it.each(
    ACCOUNT_TYPES.filter((type) => type !== 'mortgage').map((type) => ({
      type,
    })),
  )('counts the Transactions of a $type account by their sign', ({ type }) => {
    const account = {
      type,
      anchor: toCents(50_000),
      anchorDay: ANCHOR_DAY,
    };
    const transactions = [
      { day: '2026-09-12', cents: toCents(1_200) },
      { day: '2026-09-17', cents: toCents(-4_750) },
    ];

    expect(computeBalanceOn(EARLIER_DAY, account, [], transactions)).toBe(
      48_800,
    );
    expect(computeBalanceOn(LATER_DAY, account, [], transactions)).toBe(45_250);
  });

  it.each([
    { name: 'an income account', account: anchoredGiro(toCents(150_000)) },
    { name: 'a mortgage', account: anchoredMortgage(toCents(9_000_000)) },
  ])(
    'is the Balance today of $name on Today, with nothing dated later',
    ({ account }) => {
      const corrections = [
        { day: '2026-09-15', cents: toCents(2_500) },
        { day: '2026-10-26', cents: toCents(-700) },
      ];
      const transactions = [
        { day: '2026-09-15', cents: toCents(-1_999) },
        { day: '2026-09-16', cents: toCents(95_500) },
        { day: '2026-10-26', cents: toCents(-6_480) },
      ];

      expect(
        computeBalanceOn('2026-10-26', account, corrections, transactions),
      ).toBe(
        computeBalanceToday(
          account,
          corrections.map(({ cents }) => cents),
          transactions,
        ),
      );
    },
  );
});

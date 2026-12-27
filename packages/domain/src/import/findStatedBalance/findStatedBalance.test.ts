import { describe, expect, it } from 'vitest';
import { toCents } from '../../money/cents/cents.ts';
import type { ImportRow } from '../readImportRows/readImportRows.ts';
import { findStatedBalance } from './findStatedBalance.ts';

// The Stated balance (19 design log Q18): the balance cell of the newest row,
// for that row's day. The newest is the first row when its day is the last
// row's or later, else the last row; no other row is ever asked.

function createRow(day: string, balanceText: string): ImportRow {
  return {
    day,
    cents: toCents(-4_218),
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

  it('is the balance of the first row when every row is of one day', () => {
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
    it('is the balance of the first row when its day is after the last row', () => {
      expect(
        findStatedBalance([
          createRow('2026-10-25', '1.204,50'),
          createRow('2026-10-27', '1.246,68'),
          createRow('2026-10-24', '1.288,86'),
        ]),
      ).toEqual({ day: '2026-10-25', cents: 120_450 });
    });

    it('is the balance of the last row when its day is after the first row', () => {
      expect(
        findStatedBalance([
          createRow('2026-10-24', '1.288,86'),
          createRow('2026-10-27', '1.246,68'),
          createRow('2026-10-25', '1.204,50'),
        ]),
      ).toEqual({ day: '2026-10-25', cents: 120_450 });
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

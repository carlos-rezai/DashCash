import { toCents, type Cents } from '../../money/cents/cents.ts';
import { sumSpending } from '../sumSpending/sumSpending.ts';

export type MonthTotals = { spending: Cents; income: Cents };

// Counts months across years, so the month before January is December. Read from
// the digits of 'YYYY-MM-DD': a Date would depend on the machine's time zone.
function monthIndex(day: string): number {
  return Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7));
}

function totalsOf(
  rows: readonly { day: string; cents: Cents }[],
  month: number,
): MonthTotals {
  const inMonth = rows.filter((row) => monthIndex(row.day) === month);
  return {
    // Subtracted from 0: negating a sum of 0 would give -0.
    spending: toCents(0 - sumSpending(inMonth)),
    income: inMonth.reduce<Cents>(
      (sum, row) => toCents(sum + Math.max(row.cents, 0)),
      toCents(0),
    ),
  };
}

export function sumMonths(
  rows: readonly { day: string; cents: Cents }[],
  today: string,
): { current: MonthTotals; previous: MonthTotals } {
  const month = monthIndex(today);
  return {
    current: totalsOf(rows, month),
    previous: totalsOf(rows, month - 1),
  };
}

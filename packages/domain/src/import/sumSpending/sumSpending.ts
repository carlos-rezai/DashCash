import { toCents, type Cents } from '../../money/cents/cents.ts';

export function sumSpending(rows: readonly { cents: Cents }[]): Cents {
  return rows.reduce<Cents>(
    (sum, row) => toCents(sum + Math.min(row.cents, 0)),
    toCents(0),
  );
}

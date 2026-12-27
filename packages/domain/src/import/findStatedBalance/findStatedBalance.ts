import type { Cents } from '../../money/cents/cents.ts';
import { parseBankAmount } from '../parseBankAmount/parseBankAmount.ts';
import type { ImportRow } from '../readImportRows/readImportRows.ts';

/** The balance the file states in its newest row, for that row's day. */
export function findStatedBalance(
  rows: readonly ImportRow[],
): { day: string; cents: Cents } | null {
  const last = rows.at(-1);
  if (last === undefined) return null;
  // Rows with a last one have a first one: the fallback is for the type only.
  const first = rows[0] ?? last;

  // A file is newest first or oldest first, which only its two ends can tell.
  // No other row is asked for a balance, also when this one has none.
  const newest = first.day >= last.day ? first : last;
  const cents = parseBankAmount(newest.balanceText);

  return cents === null ? null : { day: newest.day, cents };
}

import type { Cents } from '../../money/cents/cents.ts';
import { parseBankAmount } from '../parseBankAmount/parseBankAmount.ts';
import type { ImportRow } from '../readImportRows/readImportRows.ts';

type Booking = { day: string; cents: Cents; balance: Cents };

// Whether each balance is the one before it plus the booking's amount.
function isChain(bookings: readonly Booking[]): boolean {
  return bookings.every((booking, at) => {
    const before = bookings[at - 1];
    return (
      before === undefined || booking.balance === before.balance + booking.cents
    );
  });
}

/**
 * The balance the file states in its newest row, for that row's day. The newest
 * row has the latest day, wherever it stands. Several rows of that day are
 * ordered by their balances, read downwards or upwards. Null when neither
 * direction or both fit, or a balance of that day cannot be read.
 */
export function findStatedBalance(
  rows: readonly ImportRow[],
): { day: string; cents: Cents } | null {
  // As ISO texts the days sort by time.
  const latest = rows
    .map(({ day }) => day)
    .sort()
    .at(-1);

  // In file order. No row of an earlier day is asked for a balance.
  const downwards: Booking[] = [];
  for (const { day, cents, balanceText } of rows) {
    if (day !== latest) continue;
    const balance = parseBankAmount(balanceText);
    if (balance === null) return null;
    downwards.push({ day, cents, balance });
  }
  const upwards = downwards.toReversed();

  const fitsDownwards = isChain(downwards);
  // One booking reads both ways, and has no order to tell.
  if (downwards.length > 1 && fitsDownwards === isChain(upwards)) return null;

  const newest = (fitsDownwards ? downwards : upwards).at(-1);
  return newest === undefined
    ? null
    : { day: newest.day, cents: newest.balance };
}

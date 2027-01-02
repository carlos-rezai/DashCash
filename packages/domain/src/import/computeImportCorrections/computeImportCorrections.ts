import type {
  AnchoredAccount,
  DatedCents,
} from '../../accounts/balanceToday/balanceToday.ts';
import { toCents, type Cents } from '../../money/cents/cents.ts';

// The Balance corrections an import adds, so that a corrected balance stays
// right when a later file brings the rows that explain it: each New row after
// the Anchor day belongs to the first corrected day that is not before it, and
// that day gets the opposite of what its rows do to the balance. A mortgage
// subtracts its Transactions, so there the opposite is the sum as it is.
export function computeImportCorrections(
  account: AnchoredAccount,
  corrections: readonly DatedCents[],
  newRows: readonly DatedCents[],
): DatedCents[] {
  const sign = account.type === 'mortgage' ? 1 : -1;
  const days = [...new Set(corrections.map(({ day }) => day))].sort((a, b) =>
    a.localeCompare(b),
  );
  const counted = newRows.filter(({ day }) => day > account.anchorDay);

  return days.flatMap((day) => {
    const sum = counted
      .filter((row) => days.find((corrected) => corrected >= row.day) === day)
      .reduce<Cents>((total, { cents }) => toCents(total + cents), toCents(0));
    return sum === 0 ? [] : [{ day, cents: toCents(sign * sum) }];
  });
}

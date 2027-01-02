import { normaliseMerchant } from '../../rules/normaliseMerchant/normaliseMerchant.ts';
import type {
  ImportRow,
  Transaction,
} from '../readImportRows/readImportRows.ts';

// The one text for equal Transactions. The Purpose is not normalised: its digits
// can be what tells two purchases apart. Any run of white space in it, a tab, a
// line break or a no-break space too, counts as one space, as in a merchant.
const toKey = ({ day, cents, merchant, purpose }: Transaction) =>
  JSON.stringify([
    day,
    cents,
    normaliseMerchant(merchant),
    purpose.replace(/\s+/gu, ' ').trim(),
  ]);

/** The rows that seem to be stored already, each stored one matching one row. */
export function findDuplicates(
  rows: readonly ImportRow[],
  stored: readonly Transaction[],
): ImportRow[] {
  // How many stored ones of each key no row has matched yet.
  const unmatched = new Map<string, number>();
  for (const key of stored.map(toKey)) {
    unmatched.set(key, (unmatched.get(key) ?? 0) + 1);
  }

  return rows.filter((row) => {
    const key = toKey(row);
    const count = unmatched.get(key) ?? 0;
    unmatched.set(key, count - 1);
    return count > 0;
  });
}

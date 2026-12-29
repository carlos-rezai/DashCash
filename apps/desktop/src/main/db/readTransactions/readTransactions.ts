import type { DatabaseSync } from 'node:sqlite';
import { isIsoDay } from '@dashcash/contract';
import type { Transaction } from '@dashcash/domain/import/readImportRows/readImportRows';
import { isCents } from '@dashcash/domain/money/cents/cents';

// The account's stored Transactions, in creation order (rowid). A stored value
// that fails its guard throws: values are checked here, never by SQLite.
export function readTransactions(
  db: DatabaseSync,
  accountId: string,
): Transaction[] {
  const rows = db
    .prepare(
      'SELECT day, cents, merchant, purpose FROM transactions WHERE account_id = ? ORDER BY rowid',
    )
    .all(accountId);
  return rows.map(({ day, cents, merchant, purpose }) => {
    if (
      !isIsoDay(day) ||
      !isCents(cents) ||
      typeof merchant !== 'string' ||
      typeof purpose !== 'string'
    ) {
      throw new TypeError('A stored transaction is malformed');
    }
    return { day, cents, merchant, purpose };
  });
}

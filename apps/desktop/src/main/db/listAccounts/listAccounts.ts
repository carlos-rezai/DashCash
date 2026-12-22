import type { DatabaseSync } from 'node:sqlite';
import type { Account } from '@dashcash/contract';
import { isAccountType } from '@dashcash/domain/accounts/accountTypes/accountTypes';
import { computeBalanceToday } from '@dashcash/domain/accounts/balanceToday/balanceToday';
import { isCents, type Cents } from '@dashcash/domain/money/cents/cents';

// Reads every row of the accounts table, in creation order (rowid). Each
// account's Balance today is its Anchor plus its Balance corrections; its
// Settlement account is the stored id, null when it has none. A stored value
// that fails its guard throws: values are checked here, never by SQLite.
export function listAccounts(db: DatabaseSync): Account[] {
  const corrections = new Map<unknown, Cents[]>();
  const correctionRows = db
    .prepare('SELECT account_id, cents FROM balance_corrections ORDER BY id')
    .all();
  for (const { account_id: accountId, cents } of correctionRows) {
    if (!isCents(cents)) {
      throw new TypeError('A stored Balance correction is no Cents value');
    }
    corrections.set(accountId, [...(corrections.get(accountId) ?? []), cents]);
  }

  const rows = db
    .prepare(
      'SELECT id, name, type, anchor_cents, goal_cents, settled_from FROM accounts ORDER BY rowid',
    )
    .all();
  return rows.map((row) => {
    const {
      id,
      name,
      type,
      anchor_cents: anchor,
      goal_cents: goal,
      settled_from: settledFrom,
    } = row;
    if (
      typeof id !== 'string' ||
      typeof name !== 'string' ||
      !isAccountType(type) ||
      !isCents(anchor) ||
      !isCents(goal) ||
      (settledFrom !== null && typeof settledFrom !== 'string')
    ) {
      throw new TypeError('A stored account is malformed');
    }
    return {
      id,
      name,
      type,
      balanceToday: computeBalanceToday(anchor, corrections.get(id) ?? []),
      goal,
      settledFrom,
    };
  });
}

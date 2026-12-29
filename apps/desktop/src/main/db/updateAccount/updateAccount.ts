import type { DatabaseSync } from 'node:sqlite';
import { isAccountUpdate, type Account } from '@dashcash/contract';
import { computeBalanceCorrection } from '@dashcash/domain/accounts/balanceToday/balanceToday';
import { listAccounts } from '../listAccounts/listAccounts.ts';
import { runInTransaction } from '../runInTransaction/runInTransaction.ts';

// The account the id names, as listAccounts reads it: throws when there is
// none.
function readAccount(db: DatabaseSync, id: string): Account {
  const named = listAccounts(db).find((account) => account.id === id);
  if (named === undefined) {
    throw new Error('Refused accounts:update: no such account');
  }
  return named;
}

// Changes the account the id names: throws, writing nothing, unless the
// request passes isAccountUpdate and the id names an account. In one
// transaction it stores the name, type, Goal and Settlement account, and adds
// a Balance correction dated Today of the difference between the balance
// entered and the Balance today, none when it is 0. The Balance today is read
// under the new type, as a mortgage subtracts its Transactions. The Anchor and
// Anchor day stay. A Settlement account that names no account is refused by
// the foreign key, so everything is rolled back.
export function updateAccount(db: DatabaseSync, request: unknown): void {
  if (!isAccountUpdate(request)) {
    throw new Error('Refused accounts:update: not an Account update');
  }
  runInTransaction(db, () => {
    // Refuses an unknown id before anything is written.
    readAccount(db, request.id);
    db.prepare(
      `UPDATE accounts
       SET name = ?, type = ?, goal_cents = ?, settled_from = ?
       WHERE id = ?`,
    ).run(
      request.name,
      request.type,
      request.goal,
      request.settledFrom,
      request.id,
    );
    const correction = computeBalanceCorrection(
      readAccount(db, request.id).balanceToday,
      request.balanceToday,
    );
    if (correction !== 0) {
      db.prepare(
        'INSERT INTO balance_corrections (account_id, day, cents) VALUES (?, ?, ?)',
      ).run(request.id, request.today, correction);
    }
  });
}

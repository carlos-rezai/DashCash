import type { DatabaseSync } from 'node:sqlite';
import { isAccountUpdate } from '@dashcash/contract';
import { computeBalanceCorrection } from '@dashcash/domain/accounts/balanceToday/balanceToday';
import { isCents } from '@dashcash/domain/money/cents/cents';
import { listAccounts } from '../listAccounts/listAccounts.ts';

// Changes the account the id names: throws, writing nothing, unless the
// request passes isAccountUpdate. In one transaction it stores the name, type,
// Goal and Settlement account, and adds a Balance correction dated Today of
// the difference between the balance entered and the Balance today, none when
// it is 0. The Anchor and Anchor day stay. An unknown id changes nothing and
// succeeds; a Settlement account that names no account is refused by the
// foreign key, so everything is rolled back.
export function updateAccount(db: DatabaseSync, request: unknown): void {
  if (!isAccountUpdate(request)) {
    throw new Error('Refused accounts:update: not an Account update');
  }
  db.exec('BEGIN');
  try {
    const current = listAccounts(db).find(
      (account) => account.id === request.id,
    );
    if (current !== undefined) {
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
        current.balanceToday,
        request.balanceToday,
      );
      if (isCents(correction) && correction !== 0) {
        db.prepare(
          'INSERT INTO balance_corrections (account_id, day, cents) VALUES (?, ?, ?)',
        ).run(request.id, request.today, correction);
      }
    }
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

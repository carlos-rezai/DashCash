import type { DatabaseSync } from 'node:sqlite';
import type { Cents } from '@dashcash/domain/money/cents/cents';

// The `main/db` test harness for the rows of the accounts tables: stores and
// reads them directly, written around the modules under test.

// Stores an account: an Anchor of 1.529,60 € on 1 October 2026 and a Goal of
// 50,00 €.
export function storeAccount(
  db: DatabaseSync,
  id: string,
  name: string,
  type = 'spending',
  settledFrom: string | null = null,
): void {
  db.prepare(
    `INSERT INTO accounts
       (id, name, type, anchor_cents, anchor_day, goal_cents, settled_from)
     VALUES (?, ?, ?, 152960, '2026-10-01', 5000, ?)`,
  ).run(id, name, type, settledFrom);
}

// Stores a Balance correction.
export function storeCorrection(
  db: DatabaseSync,
  accountId: string,
  day: string,
  cents: Cents,
): void {
  db.prepare(
    'INSERT INTO balance_corrections (account_id, day, cents) VALUES (?, ?, ?)',
  ).run(accountId, day, cents);
}

// Every row of both accounts tables as stored, in creation order.
export function readAccountRows(db: DatabaseSync): {
  accounts: Record<string, unknown>[];
  corrections: Record<string, unknown>[];
} {
  return {
    accounts: db
      .prepare(
        'SELECT id, name, type, anchor_cents, anchor_day, goal_cents, settled_from FROM accounts ORDER BY rowid',
      )
      .all()
      .map((row) => ({ ...row })),
    corrections: db
      .prepare(
        'SELECT account_id, day, cents FROM balance_corrections ORDER BY id',
      )
      .all()
      .map((row) => ({ ...row })),
  };
}

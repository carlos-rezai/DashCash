import type { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { toCents } from '@dashcash/domain/money/cents/cents';
import { openDatabase } from '../openDatabase/openDatabase.ts';
import { MIGRATIONS } from '../migrations/migrations.ts';
import { storeTransaction } from '../test-support/importRows/importRows.ts';
import { readTransactions } from './readTransactions.ts';

// Reading one account's stored Transactions from an in-memory Database with the
// committed Migrations. The check of a stored one is shared by every reader.

let db: DatabaseSync;

beforeEach(() => {
  db = openDatabase(':memory:', MIGRATIONS);
  for (const accountId of ['acc-invented-a', 'acc-invented-b']) {
    db.prepare(
      "INSERT INTO accounts (id, name, type, anchor_cents, anchor_day, goal_cents, settled_from) VALUES (?, 'Invented', 'checking', 0, '2026-10-01', 0, NULL)",
    ).run(accountId);
  }
});

afterEach(() => {
  db.close();
});

// Stores a Transaction of one account, with an invented merchant and purpose
// and no Import.
function storeInventedTransaction(
  id: string,
  accountId: string,
  day: string,
): void {
  storeTransaction(
    db,
    id,
    accountId,
    null,
    day,
    toCents(-680),
    'Invented Grocery',
    'Invented purchase',
  );
}

describe('readTransactions', () => {
  it("reads the account's Transactions alone, in creation order", () => {
    storeInventedTransaction(
      'transaction-invented-c',
      'acc-invented-a',
      '2026-10-24',
    );
    storeInventedTransaction(
      'transaction-invented-b',
      'acc-invented-b',
      '2026-10-05',
    );
    storeInventedTransaction(
      'transaction-invented-a',
      'acc-invented-a',
      '2026-10-02',
    );

    expect(readTransactions(db, 'acc-invented-a')).toStrictEqual([
      {
        day: '2026-10-24',
        cents: -680,
        merchant: 'Invented Grocery',
        purpose: 'Invented purchase',
      },
      {
        day: '2026-10-02',
        cents: -680,
        merchant: 'Invented Grocery',
        purpose: 'Invented purchase',
      },
    ]);
  });

  // SQLite keeps each value as it is.
  it.each([
    { why: 'day is no real one', column: 'day', value: '2026-10-32' },
    { why: 'cents are no whole number', column: 'cents', value: -680.5 },
    {
      why: 'merchant is no text',
      column: 'merchant',
      value: new Uint8Array(1),
    },
    { why: 'purpose is no text', column: 'purpose', value: new Uint8Array(1) },
  ])('rejects a Transaction whose $why', ({ column, value }) => {
    storeInventedTransaction(
      'transaction-invented-a',
      'acc-invented-a',
      '2026-10-24',
    );
    db.prepare(`UPDATE transactions SET ${column} = ?`).run(value);

    expect(() => readTransactions(db, 'acc-invented-a')).toThrow(
      'A stored transaction is malformed',
    );
  });
});

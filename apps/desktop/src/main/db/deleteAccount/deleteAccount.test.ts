import type { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { toCents, type Cents } from '@dashcash/domain/money/cents/cents';
import { openDatabase } from '../openDatabase/openDatabase.ts';
import { MIGRATIONS } from '../migrations/migrations.ts';
import { listAccounts } from '../listAccounts/listAccounts.ts';
import { deleteAccount } from './deleteAccount.ts';

// Deleting an account (11 design log Q27, Q28, A4) in an in-memory Database
// with the committed Migrations: a request that fails isAccountDelete throws
// and writes nothing; otherwise the account the id names is deleted, its
// Balance corrections with it, and a credit card settled from it keeps no
// Settlement account. An unknown id changes nothing and succeeds.

let db: DatabaseSync;

beforeEach(() => {
  db = openDatabase(':memory:', MIGRATIONS);
});

afterEach(() => {
  db.close();
});

// Stores an account directly, written around deleteAccount: an Anchor of
// 1.529,60 € on 1 October 2026 and a Goal of 50,00 €.
function storeAccount(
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

// Stores a Balance correction directly, written around deleteAccount.
function storeCorrection(accountId: string, day: string, cents: Cents): void {
  db.prepare(
    'INSERT INTO balance_corrections (account_id, day, cents) VALUES (?, ?, ?)',
  ).run(accountId, day, cents);
}

// Every row of both accounts tables as stored, in creation order.
function storedRows(): {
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

// A giro between two other accounts, each with a Balance correction, and a
// credit card settled from the other spending account.
function storeThreeAccounts(): void {
  storeAccount('acc-invented-b', 'Invented B');
  storeAccount('acc-invented-a', 'Invented Giro', 'income');
  storeAccount('acc-invented-c', 'Invented C');
  storeAccount('acc-invented-card', 'Visa Card', 'card', 'acc-invented-b');
  storeCorrection('acc-invented-b', '2026-10-05', toCents(1_000));
  storeCorrection('acc-invented-a', '2026-10-10', toCents(-2_500));
  storeCorrection('acc-invented-c', '2026-10-12', toCents(700));
  storeCorrection('acc-invented-a', '2026-10-20', toCents(4_000));
}

describe('deleteAccount', () => {
  it('deletes the account the id names and its Balance corrections, and nothing else', () => {
    storeThreeAccounts();
    const before = storedRows();

    deleteAccount(db, { id: 'acc-invented-a' });

    expect(storedRows()).toStrictEqual({
      accounts: [before.accounts[0], before.accounts[2], before.accounts[3]],
      corrections: [
        { account_id: 'acc-invented-b', day: '2026-10-05', cents: 1_000 },
        { account_id: 'acc-invented-c', day: '2026-10-12', cents: 700 },
      ],
    });
    expect(listAccounts(db).map((account) => account.id)).toStrictEqual([
      'acc-invented-b',
      'acc-invented-c',
      'acc-invented-card',
    ]);
  });

  it('leaves a credit card settled from the deleted account with no Settlement account, and keeps the rest of it', () => {
    storeThreeAccounts();
    const before = storedRows();

    deleteAccount(db, { id: 'acc-invented-b' });

    expect(storedRows().accounts).toStrictEqual([
      before.accounts[1],
      before.accounts[2],
      {
        id: 'acc-invented-card',
        name: 'Visa Card',
        type: 'card',
        anchor_cents: 152_960,
        anchor_day: '2026-10-01',
        goal_cents: 5_000,
        settled_from: null,
      },
    ]);
    expect(
      listAccounts(db).find((account) => account.id === 'acc-invented-card'),
    ).toMatchObject({ settledFrom: null });
  });

  it('keeps the Settlement account of a credit card when another account is deleted', () => {
    storeThreeAccounts();

    deleteAccount(db, { id: 'acc-invented-c' });

    expect(
      listAccounts(db).find((account) => account.id === 'acc-invented-card'),
    ).toMatchObject({ settledFrom: 'acc-invented-b' });
  });

  it('changes nothing and succeeds for an id that names no account', () => {
    storeThreeAccounts();
    const before = storedRows();

    expect(() => {
      deleteAccount(db, { id: 'acc-invented-unknown' });
    }).not.toThrow();
    expect(storedRows()).toStrictEqual(before);
  });

  it.each([
    { case: 'undefined', request: undefined },
    { case: 'null', request: null },
    { case: 'the id as a string', request: 'acc-invented-a' },
    { case: 'an empty object', request: {} },
    { case: 'a null id', request: { id: null } },
    { case: 'an id in an array', request: { id: ['acc-invented-a'] } },
    {
      case: 'an id with a key beside it',
      request: { id: 'acc-invented-a', name: 'Invented Giro' },
    },
    {
      case: 'an Account update',
      request: {
        id: 'acc-invented-a',
        name: 'Invented Giro',
        type: 'income',
        balanceToday: 152_960,
        goal: 5_000,
        settledFrom: null,
        today: '2026-10-26',
      },
    },
    { case: 'an array holding a delete', request: [{ id: 'acc-invented-a' }] },
  ])('refuses $case: it throws and writes nothing', ({ request }) => {
    storeThreeAccounts();
    const before = storedRows();

    expect(() => {
      deleteAccount(db, request);
    }).toThrow();
    expect(storedRows()).toStrictEqual(before);
  });
});

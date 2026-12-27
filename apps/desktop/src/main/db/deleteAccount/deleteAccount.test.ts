import type { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { toCents } from '@dashcash/domain/money/cents/cents';
import { openDatabase } from '../openDatabase/openDatabase.ts';
import { MIGRATIONS } from '../migrations/migrations.ts';
import { listAccounts } from '../listAccounts/listAccounts.ts';
import {
  readAccountRows,
  storeAccount,
  storeCorrection,
} from '../test-support/accountRows/accountRows.ts';
import {
  readStoredImports,
  readStoredTransactions,
  storeImport,
  storeTransaction,
} from '../test-support/importRows/importRows.ts';
import { deleteAccount } from './deleteAccount.ts';

// Deleting an account (11 design log Q27, Q28, A4) in an in-memory Database
// with the committed Migrations: a request that fails isAccountDelete throws
// and writes nothing; otherwise the account the id names is deleted, its
// Balance corrections, Imports and Transactions (19 design log Q22) with it,
// and a credit card settled from it keeps no Settlement account. An unknown id
// changes nothing and succeeds.

let db: DatabaseSync;

beforeEach(() => {
  db = openDatabase(':memory:', MIGRATIONS);
});

afterEach(() => {
  db.close();
});

// A giro between two other accounts, each with a Balance correction, and a
// credit card settled from the other spending account.
function storeThreeAccounts(): void {
  storeAccount(db, 'acc-invented-b', 'Invented B');
  storeAccount(db, 'acc-invented-a', 'Invented Giro', 'income');
  storeAccount(db, 'acc-invented-c', 'Invented C');
  storeAccount(db, 'acc-invented-card', 'Visa Card', 'card', 'acc-invented-b');
  storeCorrection(db, 'acc-invented-b', '2026-10-05', toCents(1_000));
  storeCorrection(db, 'acc-invented-a', '2026-10-10', toCents(-2_500));
  storeCorrection(db, 'acc-invented-c', '2026-10-12', toCents(700));
  storeCorrection(db, 'acc-invented-a', '2026-10-20', toCents(4_000));
}

// An Import with one Transaction on the giro and one on another account, and a
// Transaction without an Import on the giro.
function storeImportsOfTwoAccounts(): void {
  storeImport(db, 'import-invented-a', 'acc-invented-a');
  storeImport(db, 'import-invented-b', 'acc-invented-b', 'invented-other.csv');
  storeTransaction(
    db,
    'transaction-invented-a',
    'acc-invented-a',
    'import-invented-a',
    '2026-10-24',
    toCents(-4_210),
    'Invented Grocery 12 GmbH',
    'Invented purchase',
  );
  storeTransaction(
    db,
    'transaction-invented-b',
    'acc-invented-b',
    'import-invented-b',
    '2026-10-20',
    toCents(-999),
    'Invented Bookshop',
    'Invented order',
  );
  storeTransaction(
    db,
    'transaction-invented-c',
    'acc-invented-a',
    null,
    '2026-10-01',
    toCents(250_000),
    'Invented Employer AG',
    'Invented wages October',
  );
}

describe('deleteAccount', () => {
  it('deletes the account the id names, its Balance corrections, its Imports and its Transactions, and nothing else', () => {
    storeThreeAccounts();
    expect(storeImportsOfTwoAccounts).not.toThrow();
    const before = readAccountRows(db);

    deleteAccount(db, { id: 'acc-invented-a' });

    expect(readAccountRows(db)).toStrictEqual({
      accounts: [before.accounts[0], before.accounts[2], before.accounts[3]],
      corrections: [
        { account_id: 'acc-invented-b', day: '2026-10-05', cents: 1_000 },
        { account_id: 'acc-invented-c', day: '2026-10-12', cents: 700 },
      ],
    });
    expect(readStoredImports(db)).toStrictEqual([
      {
        id: 'import-invented-b',
        account_id: 'acc-invented-b',
        file_name: 'invented-other.csv',
        imported_day: '2026-10-26',
      },
    ]);
    expect(readStoredTransactions(db)).toStrictEqual([
      {
        id: 'transaction-invented-b',
        account_id: 'acc-invented-b',
        import_id: 'import-invented-b',
        day: '2026-10-20',
        cents: -999,
        merchant: 'Invented Bookshop',
        purpose: 'Invented order',
      },
    ]);
    expect(listAccounts(db).map((account) => account.id)).toStrictEqual([
      'acc-invented-b',
      'acc-invented-c',
      'acc-invented-card',
    ]);
  });

  it('leaves a credit card settled from the deleted account with no Settlement account, and keeps the rest of it', () => {
    storeThreeAccounts();
    const before = readAccountRows(db);

    deleteAccount(db, { id: 'acc-invented-b' });

    expect(readAccountRows(db).accounts).toStrictEqual([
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
    const before = readAccountRows(db);

    expect(() => {
      deleteAccount(db, { id: 'acc-invented-unknown' });
    }).not.toThrow();
    expect(readAccountRows(db)).toStrictEqual(before);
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
    const before = readAccountRows(db);

    expect(() => {
      deleteAccount(db, request);
    }).toThrow();
    expect(readAccountRows(db)).toStrictEqual(before);
  });
});

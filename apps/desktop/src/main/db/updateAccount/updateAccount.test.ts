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
  readStoredTransactions,
  storeTransaction,
} from '../test-support/importRows/importRows.ts';
import { updateAccount } from './updateAccount.ts';

// Changing an account (11 design log Q11, Q27, Q28, A5) in an in-memory
// Database with the committed Migrations: a request that fails
// isAccountUpdate throws and writes nothing; otherwise, in one transaction,
// the name, type, Goal and Settlement account are stored, and a changed
// balance adds one Balance correction dated Today of the difference to the
// Balance today, none when it is 0. The Anchor and Anchor day stay; an
// unknown id is refused: it throws and writes nothing. That Balance today is
// the one under the new type (19 design log Q21), as a mortgage subtracts its
// Transactions.

let db: DatabaseSync;

beforeEach(() => {
  db = openDatabase(':memory:', MIGRATIONS);
});

afterEach(() => {
  db.close();
});

// An update of the stored spending account: a new name, type and Goal, its
// Balance today unchanged, Today 26 October 2026.
const GIRO_UPDATE = {
  id: 'acc-invented-a',
  name: 'Invented Giro',
  type: 'income',
  balanceToday: 152_960,
  goal: 7_500,
  settledFrom: null,
  today: '2026-10-26',
};

// Stores 'acc-invented-a' under the type, with a Transaction on its Anchor day,
// 1 October 2026, and two after it, which sum to 912,90 €. Its Balance today is
// 1.529,60 € plus this sum, 2.442,50 €, and for a mortgage less it, 616,70 €.
function storeAccountWithTransactions(type: string): void {
  storeAccount(db, 'acc-invented-a', 'Invented A', type);
  const transactions = [
    { day: '2026-10-01', cents: toCents(250_000) },
    { day: '2026-10-15', cents: toCents(95_500) },
    { day: '2026-10-24', cents: toCents(-4_210) },
  ];
  for (const { day, cents } of transactions) {
    storeTransaction(
      db,
      `transaction-invented-${day}`,
      'acc-invented-a',
      null,
      day,
      cents,
      'Invented Merchant',
      'Invented purpose',
    );
  }
}

describe('updateAccount', () => {
  it('stores the name, type and Goal, and keeps the Anchor and Anchor day', () => {
    storeAccount(db, 'acc-invented-a', 'Invented A');

    updateAccount(db, GIRO_UPDATE);

    expect(readAccountRows(db).accounts).toStrictEqual([
      {
        id: 'acc-invented-a',
        name: 'Invented Giro',
        type: 'income',
        anchor_cents: 152_960,
        anchor_day: '2026-10-01',
        goal_cents: 7_500,
        settled_from: null,
      },
    ]);
  });

  it('adds no Balance correction when the balance entered equals the Balance today', () => {
    storeAccount(db, 'acc-invented-a', 'Invented A');

    updateAccount(db, GIRO_UPDATE);

    expect(readAccountRows(db).corrections).toStrictEqual([]);
    expect(listAccounts(db)[0]?.balanceToday).toBe(152_960);
  });

  it('adds one Balance correction of the difference, dated Today, for a higher balance, and listAccounts shows the balance entered', () => {
    storeAccount(db, 'acc-invented-a', 'Invented A');

    updateAccount(db, { ...GIRO_UPDATE, balanceToday: 164_720 });

    expect(readAccountRows(db).corrections).toStrictEqual([
      { account_id: 'acc-invented-a', day: '2026-10-26', cents: 11_760 },
    ]);
    expect(listAccounts(db)[0]?.balanceToday).toBe(164_720);
  });

  it('adds a negative Balance correction for a lower balance', () => {
    storeAccount(db, 'acc-invented-a', 'Invented A');

    updateAccount(db, {
      ...GIRO_UPDATE,
      balanceToday: -4_250,
      today: '2026-11-03',
    });

    expect(readAccountRows(db).corrections).toStrictEqual([
      { account_id: 'acc-invented-a', day: '2026-11-03', cents: -157_210 },
    ]);
    expect(listAccounts(db)[0]?.balanceToday).toBe(-4_250);
  });

  it('keeps the Anchor and Anchor day when the balance changes', () => {
    storeAccount(db, 'acc-invented-a', 'Invented A');

    updateAccount(db, { ...GIRO_UPDATE, balanceToday: 164_720 });

    expect(readAccountRows(db).accounts[0]).toMatchObject({
      anchor_cents: 152_960,
      anchor_day: '2026-10-01',
    });
  });

  it('measures the Balance correction from the Balance today, its earlier corrections included, and keeps them', () => {
    storeAccount(db, 'acc-invented-a', 'Invented A');
    storeCorrection(db, 'acc-invented-a', '2026-10-10', toCents(-2_500));

    updateAccount(db, GIRO_UPDATE);

    expect(readAccountRows(db).corrections).toStrictEqual([
      { account_id: 'acc-invented-a', day: '2026-10-10', cents: -2_500 },
      { account_id: 'acc-invented-a', day: '2026-10-26', cents: 2_500 },
    ]);
    expect(listAccounts(db)[0]?.balanceToday).toBe(152_960);
  });

  it('adds no Balance correction when the balance entered equals a Balance today that holds corrections', () => {
    storeAccount(db, 'acc-invented-a', 'Invented A');
    storeCorrection(db, 'acc-invented-a', '2026-10-10', toCents(-2_500));

    updateAccount(db, { ...GIRO_UPDATE, balanceToday: 150_460 });

    expect(readAccountRows(db).corrections).toStrictEqual([
      { account_id: 'acc-invented-a', day: '2026-10-10', cents: -2_500 },
    ]);
  });

  it('adds no Balance correction when an account with Transactions keeps its type and the balance shown', () => {
    storeAccountWithTransactions('mortgage');

    updateAccount(db, {
      ...GIRO_UPDATE,
      type: 'mortgage',
      balanceToday: 61_670,
    });

    expect(readAccountRows(db).corrections).toStrictEqual([]);
  });

  it.each([
    {
      from: 'spending',
      to: 'mortgage',
      entered: 18_450_000,
      correction: 18_388_330,
    },
    {
      from: 'mortgage',
      to: 'spending',
      entered: 164_720,
      correction: -79_530,
    },
  ])(
    'measures the Balance correction under the new type when a $from account with Transactions becomes a $to account, and listAccounts shows the balance entered',
    ({ from, to, entered, correction }) => {
      storeAccountWithTransactions(from);

      updateAccount(db, { ...GIRO_UPDATE, type: to, balanceToday: entered });

      expect(listAccounts(db)[0]?.balanceToday).toBe(entered);
      expect(readAccountRows(db).corrections).toStrictEqual([
        { account_id: 'acc-invented-a', day: '2026-10-26', cents: correction },
      ]);
    },
  );

  it.each([
    {
      from: 'spending',
      to: 'mortgage',
      shown: 244_250,
      correction: 182_580,
    },
    {
      from: 'mortgage',
      to: 'spending',
      shown: 61_670,
      correction: -182_580,
    },
  ])(
    'keeps the balance shown, left unchanged in the form, when a $from account with Transactions becomes a $to account',
    ({ from, to, shown, correction }) => {
      storeAccountWithTransactions(from);

      updateAccount(db, {
        ...GIRO_UPDATE,
        type: to,
        balanceToday: listAccounts(db)[0]?.balanceToday,
      });

      expect(listAccounts(db)[0]?.balanceToday).toBe(shown);
      expect(readAccountRows(db).corrections).toStrictEqual([
        { account_id: 'acc-invented-a', day: '2026-10-26', cents: correction },
      ]);
    },
  );

  it('stores the Settlement account a credit card names, and clears it when the update names none', () => {
    storeAccount(db, 'acc-invented-giro', 'Postbank Giro', 'income');
    storeAccount(db, 'acc-invented-card', 'Visa Card', 'card');

    updateAccount(db, {
      ...GIRO_UPDATE,
      id: 'acc-invented-card',
      name: 'Visa Card',
      type: 'card',
      settledFrom: 'acc-invented-giro',
    });

    expect(readAccountRows(db).accounts[1]).toMatchObject({
      type: 'card',
      settled_from: 'acc-invented-giro',
    });

    updateAccount(db, {
      ...GIRO_UPDATE,
      id: 'acc-invented-card',
      name: 'Visa Card',
      type: 'card',
      settledFrom: null,
    });

    expect(readAccountRows(db).accounts[1]).toMatchObject({
      type: 'card',
      settled_from: null,
    });
  });

  it('changes only the account the id names', () => {
    storeAccount(db, 'acc-invented-b', 'Invented B');
    storeAccount(db, 'acc-invented-a', 'Invented A');
    storeAccount(db, 'acc-invented-c', 'Invented C');
    storeCorrection(db, 'acc-invented-b', '2026-10-10', toCents(1_000));
    const before = readAccountRows(db);

    updateAccount(db, { ...GIRO_UPDATE, balanceToday: 164_720 });

    const after = readAccountRows(db);
    expect(after.accounts[0]).toStrictEqual(before.accounts[0]);
    expect(after.accounts[2]).toStrictEqual(before.accounts[2]);
    expect(after.accounts[1]).toMatchObject({ name: 'Invented Giro' });
    expect(after.corrections).toStrictEqual([
      { account_id: 'acc-invented-b', day: '2026-10-10', cents: 1_000 },
      { account_id: 'acc-invented-a', day: '2026-10-26', cents: 11_760 },
    ]);
  });

  it('refuses an id that names no account: it throws and writes nothing', () => {
    storeAccount(db, 'acc-invented-a', 'Invented A');
    const before = readAccountRows(db);

    expect(() => {
      updateAccount(db, {
        ...GIRO_UPDATE,
        id: 'acc-invented-unknown',
        balanceToday: 164_720,
      });
    }).toThrow('Refused accounts:update: no such account');
    expect(readAccountRows(db)).toStrictEqual(before);
  });

  it.each([
    { case: 'undefined', request: undefined },
    { case: 'null', request: null },
    { case: 'a string', request: 'acc-invented-a' },
    { case: 'an empty object', request: {} },
    {
      case: 'a draft without an id',
      request: { ...GIRO_UPDATE, id: undefined },
    },
    { case: 'a numeric id', request: { ...GIRO_UPDATE, id: 1 } },
    { case: 'a null id', request: { ...GIRO_UPDATE, id: null } },
    { case: 'an empty name', request: { ...GIRO_UPDATE, name: '' } },
    { case: 'an untrimmed name', request: { ...GIRO_UPDATE, name: ' Giro ' } },
    { case: 'an unknown type', request: { ...GIRO_UPDATE, type: 'checking' } },
    {
      case: 'a fractional balance',
      request: { ...GIRO_UPDATE, balanceToday: 164_720.5 },
    },
    { case: 'a goal as a string', request: { ...GIRO_UPDATE, goal: '7500' } },
    {
      case: 'a Settlement account on an income account',
      request: { ...GIRO_UPDATE, settledFrom: 'acc-invented-a' },
    },
    {
      case: 'a today of 30 February',
      request: { ...GIRO_UPDATE, balanceToday: 164_720, today: '2026-02-30' },
    },
  ])('refuses $case: it throws and writes nothing', ({ request }) => {
    storeAccount(db, 'acc-invented-a', 'Invented A');
    const before = readAccountRows(db);

    expect(() => {
      updateAccount(db, request);
    }).toThrow();
    expect(readAccountRows(db)).toStrictEqual(before);
  });

  it('refuses a Settlement account that names no account: it throws and writes nothing, the Balance correction included', () => {
    storeAccount(db, 'acc-invented-card', 'Visa Card', 'card');
    const before = readAccountRows(db);

    expect(() => {
      updateAccount(db, {
        ...GIRO_UPDATE,
        id: 'acc-invented-card',
        name: 'Visa Card',
        type: 'card',
        balanceToday: 164_720,
        settledFrom: 'acc-invented-unknown',
      });
    }).toThrow();
    expect(readAccountRows(db)).toStrictEqual(before);
  });

  it('refuses a Settlement account that names no account together with a new type: it throws and leaves the type, Balance corrections and Transactions as they were', () => {
    storeAccountWithTransactions('mortgage');
    storeCorrection(db, 'acc-invented-a', '2026-10-10', toCents(-2_500));
    const before = {
      ...readAccountRows(db),
      transactions: readStoredTransactions(db),
    };

    expect(() => {
      updateAccount(db, {
        ...GIRO_UPDATE,
        type: 'card',
        balanceToday: 164_720,
        settledFrom: 'acc-invented-unknown',
      });
    }).toThrow('FOREIGN KEY constraint failed');
    expect({
      ...readAccountRows(db),
      transactions: readStoredTransactions(db),
    }).toStrictEqual(before);
  });

  it('throws the original error when SQLite has already rolled back, and leaves the stored data unchanged', () => {
    storeAccount(db, 'acc-invented-a', 'Invented A');
    const before = readAccountRows(db);
    db.exec(`
      CREATE TRIGGER invented_rollback BEFORE INSERT ON balance_corrections
      BEGIN SELECT RAISE(ROLLBACK, 'invented correction rollback'); END;
    `);

    expect(() => {
      updateAccount(db, { ...GIRO_UPDATE, balanceToday: 164_720 });
    }).toThrow('invented correction rollback');
    expect(readAccountRows(db)).toStrictEqual(before);
    expect(db.isTransaction).toBe(false);
  });
});

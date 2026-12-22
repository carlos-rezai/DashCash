import type { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { toCents, type Cents } from '@dashcash/domain/money/cents/cents';
import { openDatabase } from '../openDatabase/openDatabase.ts';
import { MIGRATIONS } from '../migrations/migrations.ts';
import { listAccounts } from '../listAccounts/listAccounts.ts';
import { updateAccount } from './updateAccount.ts';

// Changing an account (11 design log Q11, Q27, Q28, A5) in an in-memory
// Database with the committed Migrations: a request that fails
// isAccountUpdate throws and writes nothing; otherwise, in one transaction,
// the name, type, Goal and Settlement account are stored, and a changed
// balance adds one Balance correction dated Today of the difference to the
// Balance today, none when it is 0. The Anchor and Anchor day stay; an
// unknown id changes nothing and succeeds.

let db: DatabaseSync;

beforeEach(() => {
  db = openDatabase(':memory:', MIGRATIONS);
});

afterEach(() => {
  db.close();
});

// Stores an account directly, written around updateAccount: an Anchor of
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

// Stores a Balance correction directly, written around updateAccount.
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

describe('updateAccount', () => {
  it('stores the name, type and Goal, and keeps the Anchor and Anchor day', () => {
    storeAccount('acc-invented-a', 'Invented A');

    updateAccount(db, GIRO_UPDATE);

    expect(storedRows().accounts).toStrictEqual([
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
    storeAccount('acc-invented-a', 'Invented A');

    updateAccount(db, GIRO_UPDATE);

    expect(storedRows().corrections).toStrictEqual([]);
    expect(listAccounts(db)[0]?.balanceToday).toBe(152_960);
  });

  it('adds one Balance correction of the difference, dated Today, for a higher balance, and listAccounts shows the balance entered', () => {
    storeAccount('acc-invented-a', 'Invented A');

    updateAccount(db, { ...GIRO_UPDATE, balanceToday: 164_720 });

    expect(storedRows().corrections).toStrictEqual([
      { account_id: 'acc-invented-a', day: '2026-10-26', cents: 11_760 },
    ]);
    expect(listAccounts(db)[0]?.balanceToday).toBe(164_720);
  });

  it('adds a negative Balance correction for a lower balance', () => {
    storeAccount('acc-invented-a', 'Invented A');

    updateAccount(db, {
      ...GIRO_UPDATE,
      balanceToday: -4_250,
      today: '2026-11-03',
    });

    expect(storedRows().corrections).toStrictEqual([
      { account_id: 'acc-invented-a', day: '2026-11-03', cents: -157_210 },
    ]);
    expect(listAccounts(db)[0]?.balanceToday).toBe(-4_250);
  });

  it('keeps the Anchor and Anchor day when the balance changes', () => {
    storeAccount('acc-invented-a', 'Invented A');

    updateAccount(db, { ...GIRO_UPDATE, balanceToday: 164_720 });

    expect(storedRows().accounts[0]).toMatchObject({
      anchor_cents: 152_960,
      anchor_day: '2026-10-01',
    });
  });

  it('measures the Balance correction from the Balance today, its earlier corrections included, and keeps them', () => {
    storeAccount('acc-invented-a', 'Invented A');
    storeCorrection('acc-invented-a', '2026-10-10', toCents(-2_500));

    updateAccount(db, GIRO_UPDATE);

    expect(storedRows().corrections).toStrictEqual([
      { account_id: 'acc-invented-a', day: '2026-10-10', cents: -2_500 },
      { account_id: 'acc-invented-a', day: '2026-10-26', cents: 2_500 },
    ]);
    expect(listAccounts(db)[0]?.balanceToday).toBe(152_960);
  });

  it('adds no Balance correction when the balance entered equals a Balance today that holds corrections', () => {
    storeAccount('acc-invented-a', 'Invented A');
    storeCorrection('acc-invented-a', '2026-10-10', toCents(-2_500));

    updateAccount(db, { ...GIRO_UPDATE, balanceToday: 150_460 });

    expect(storedRows().corrections).toStrictEqual([
      { account_id: 'acc-invented-a', day: '2026-10-10', cents: -2_500 },
    ]);
  });

  it('stores the Settlement account a credit card names, and clears it when the update names none', () => {
    storeAccount('acc-invented-giro', 'Postbank Giro', 'income');
    storeAccount('acc-invented-card', 'Visa Card', 'card');

    updateAccount(db, {
      ...GIRO_UPDATE,
      id: 'acc-invented-card',
      name: 'Visa Card',
      type: 'card',
      settledFrom: 'acc-invented-giro',
    });

    expect(storedRows().accounts[1]).toMatchObject({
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

    expect(storedRows().accounts[1]).toMatchObject({
      type: 'card',
      settled_from: null,
    });
  });

  it('changes only the account the id names', () => {
    storeAccount('acc-invented-b', 'Invented B');
    storeAccount('acc-invented-a', 'Invented A');
    storeAccount('acc-invented-c', 'Invented C');
    storeCorrection('acc-invented-b', '2026-10-10', toCents(1_000));
    const before = storedRows();

    updateAccount(db, { ...GIRO_UPDATE, balanceToday: 164_720 });

    const after = storedRows();
    expect(after.accounts[0]).toStrictEqual(before.accounts[0]);
    expect(after.accounts[2]).toStrictEqual(before.accounts[2]);
    expect(after.accounts[1]).toMatchObject({ name: 'Invented Giro' });
    expect(after.corrections).toStrictEqual([
      { account_id: 'acc-invented-b', day: '2026-10-10', cents: 1_000 },
      { account_id: 'acc-invented-a', day: '2026-10-26', cents: 11_760 },
    ]);
  });

  it('changes nothing and succeeds for an id that names no account', () => {
    storeAccount('acc-invented-a', 'Invented A');
    const before = storedRows();

    expect(() => {
      updateAccount(db, {
        ...GIRO_UPDATE,
        id: 'acc-invented-unknown',
        balanceToday: 164_720,
      });
    }).not.toThrow();
    expect(storedRows()).toStrictEqual(before);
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
    storeAccount('acc-invented-a', 'Invented A');
    const before = storedRows();

    expect(() => {
      updateAccount(db, request);
    }).toThrow();
    expect(storedRows()).toStrictEqual(before);
  });

  it('refuses a Settlement account that names no account: it throws and writes nothing, the Balance correction included', () => {
    storeAccount('acc-invented-card', 'Visa Card', 'card');
    const before = storedRows();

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
    expect(storedRows()).toStrictEqual(before);
  });
});

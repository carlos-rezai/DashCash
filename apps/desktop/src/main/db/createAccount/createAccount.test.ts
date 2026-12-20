import type { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { openDatabase } from '../openDatabase/openDatabase.ts';
import { MIGRATIONS } from '../migrations/migrations.ts';
import { listAccounts } from '../listAccounts/listAccounts.ts';
import { createAccount } from './createAccount.ts';

// Storing a new account (11 design log Q27, Q28, A5) in an in-memory Database
// with the committed Migrations: a request that fails isAccountDraft throws
// and writes nothing; otherwise the account is stored with a new id, its
// Anchor (the Balance today given) dated its Anchor day (Today), its Goal and
// its Settlement account. A Settlement account naming no account is refused
// by the foreign key, and nothing is written.

let db: DatabaseSync;

beforeEach(() => {
  db = openDatabase(':memory:', MIGRATIONS);
});

afterEach(() => {
  db.close();
});

// The shape crypto.randomUUID() gives: a version 4 UUID in lower case.
const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const GIRO_DRAFT = {
  name: 'Invented Giro',
  type: 'income',
  balanceToday: 354_612,
  goal: 5_000,
  settledFrom: null,
  today: '2026-10-26',
};

// Stores an account directly, written around createAccount, so a test has
// rows that a create must keep.
function storeAccount(id: string, name: string): void {
  db.prepare(
    `INSERT INTO accounts
       (id, name, type, anchor_cents, anchor_day, goal_cents, settled_from)
     VALUES (?, ?, 'spending', 152960, '2026-10-01', 5000, NULL)`,
  ).run(id, name);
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
      .prepare('SELECT account_id, day, cents FROM balance_corrections')
      .all()
      .map((row) => ({ ...row })),
  };
}

describe('createAccount', () => {
  it('stores the Balance today given as the Anchor, dated Today as the Anchor day, with its name, type, Goal and no Settlement account', () => {
    createAccount(db, GIRO_DRAFT);

    const { accounts, corrections } = storedRows();
    expect(accounts).toStrictEqual([
      {
        id: expect.stringMatching(UUID) as unknown,
        name: 'Invented Giro',
        type: 'income',
        anchor_cents: 354_612,
        anchor_day: '2026-10-26',
        goal_cents: 5_000,
        settled_from: null,
      },
    ]);
    expect(corrections).toStrictEqual([]);
  });

  it('returns nothing', () => {
    expect(createAccount(db, GIRO_DRAFT)).toBeUndefined();
  });

  it('gives each new account its own id', () => {
    createAccount(db, GIRO_DRAFT);
    createAccount(db, GIRO_DRAFT);

    const ids = listAccounts(db).map(({ id }) => id);
    expect(ids).toHaveLength(2);
    expect(ids[0]).toMatch(UUID);
    expect(ids[1]).toMatch(UUID);
    expect(ids[0]).not.toBe(ids[1]);
  });

  it('stores a negative Balance today and a Goal of 0 as given', () => {
    createAccount(db, {
      ...GIRO_DRAFT,
      type: 'spending',
      balanceToday: -4_250,
      goal: 0,
    });

    expect(storedRows().accounts).toMatchObject([
      { type: 'spending', anchor_cents: -4_250, goal_cents: 0 },
    ]);
  });

  it('stores a credit card with the Settlement account it names', () => {
    storeAccount('acc-invented-giro', 'Postbank Giro');

    createAccount(db, {
      ...GIRO_DRAFT,
      name: 'Visa Card',
      type: 'card',
      balanceToday: -8_640,
      goal: 15_000,
      settledFrom: 'acc-invented-giro',
    });

    expect(storedRows().accounts[1]).toMatchObject({
      name: 'Visa Card',
      type: 'card',
      anchor_cents: -8_640,
      goal_cents: 15_000,
      settled_from: 'acc-invented-giro',
    });
  });

  it('adds the account last, so that listAccounts returns it after the stored ones with its Balance today', () => {
    storeAccount('acc-invented-b', 'Invented B');
    storeAccount('acc-invented-a', 'Invented A');

    createAccount(db, GIRO_DRAFT);

    const accounts = listAccounts(db);
    expect(accounts.map(({ id }) => id).slice(0, 2)).toStrictEqual([
      'acc-invented-b',
      'acc-invented-a',
    ]);
    expect(accounts[2]).toStrictEqual({
      id: expect.stringMatching(UUID) as unknown,
      name: 'Invented Giro',
      type: 'income',
      balanceToday: 354_612,
      goal: 5_000,
      settledFrom: null,
    });
  });

  it.each([
    { case: 'undefined', request: undefined },
    { case: 'null', request: null },
    { case: 'a string', request: 'Invented Giro' },
    { case: 'an empty object', request: {} },
    { case: 'an empty name', request: { ...GIRO_DRAFT, name: '' } },
    { case: 'an untrimmed name', request: { ...GIRO_DRAFT, name: ' Giro ' } },
    { case: 'an unknown type', request: { ...GIRO_DRAFT, type: 'checking' } },
    {
      case: 'a fractional balance',
      request: { ...GIRO_DRAFT, balanceToday: 1.5 },
    },
    {
      case: 'a balance beyond the safe integers',
      request: { ...GIRO_DRAFT, balanceToday: 2 ** 53 },
    },
    { case: 'a goal as a string', request: { ...GIRO_DRAFT, goal: '5000' } },
    {
      case: 'a Settlement account on an income account',
      request: { ...GIRO_DRAFT, settledFrom: 'acc-invented-a' },
    },
    {
      case: 'a numeric Settlement account on a credit card',
      request: { ...GIRO_DRAFT, type: 'card', settledFrom: 1 },
    },
    {
      case: 'a today of 30 February',
      request: { ...GIRO_DRAFT, today: '2026-02-30' },
    },
    {
      case: 'a today without padding',
      request: { ...GIRO_DRAFT, today: '2026-1-5' },
    },
  ])('refuses $case: it throws and writes nothing', ({ request }) => {
    storeAccount('acc-invented-a', 'Invented A');
    const before = storedRows();

    expect(() => {
      createAccount(db, request);
    }).toThrow();
    expect(storedRows()).toStrictEqual(before);
  });

  it('refuses a Settlement account that names no account: it throws and writes nothing', () => {
    storeAccount('acc-invented-a', 'Invented A');
    createAccount(db, GIRO_DRAFT);
    const before = storedRows();

    expect(() => {
      createAccount(db, {
        ...GIRO_DRAFT,
        name: 'Visa Card',
        type: 'card',
        settledFrom: 'acc-invented-unknown',
      });
    }).toThrow();
    expect(storedRows()).toStrictEqual(before);
  });
});

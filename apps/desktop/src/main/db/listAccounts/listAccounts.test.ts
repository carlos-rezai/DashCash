import type { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { toCents, type Cents } from '@dashcash/domain/money/cents/cents';
import { openDatabase } from '../openDatabase/openDatabase.ts';
import { MIGRATIONS } from '../migrations/migrations.ts';
import {
  storeImport,
  storeTransaction,
} from '../test-support/importRows/importRows.ts';
import { listAccounts } from './listAccounts.ts';

// Reading the stored Accounts (11 design log Q27, Q28) from an in-memory
// Database with the committed Migrations: every account in creation order, its
// Balance today the Anchor plus its Balance corrections plus its Transactions
// after the Anchor day (19 design log Q20, Q21), its Goal, its Settlement
// account, null when it has none, and its Last import (19 design log Q32), the
// day of its newest Import, null without one.

let db: DatabaseSync;

beforeEach(() => {
  db = openDatabase(':memory:', MIGRATIONS);
});

afterEach(() => {
  db.close();
});

type StoredAccount = {
  id: string;
  name: string;
  type: string;
  anchorCents: Cents;
  goalCents: Cents;
  settledFrom?: string;
};

// Stores each account, in order, with an invented Anchor day.
function storeAccounts(...accounts: StoredAccount[]): void {
  const insert = db.prepare(
    `INSERT INTO accounts
       (id, name, type, anchor_cents, anchor_day, goal_cents, settled_from)
     VALUES (?, ?, ?, ?, '2026-10-01', ?, ?)`,
  );
  for (const account of accounts) {
    insert.run(
      account.id,
      account.name,
      account.type,
      account.anchorCents,
      account.goalCents,
      account.settledFrom ?? null,
    );
  }
}

// Stores Balance corrections of one account, each with an invented day.
function storeCorrections(accountId: string, ...cents: Cents[]): void {
  const insert = db.prepare(
    "INSERT INTO balance_corrections (account_id, day, cents) VALUES (?, '2026-10-26', ?)",
  );
  for (const correction of cents) {
    insert.run(accountId, correction);
  }
}

// Stores a Transaction of one account, with an invented merchant and purpose
// and no Import. Its id is made of its account and day, so an account has at
// most one a day.
function storeInventedTransaction(
  accountId: string,
  day: string,
  cents: Cents,
): void {
  storeTransaction(
    db,
    `transaction-${accountId}-${day}`,
    accountId,
    null,
    day,
    cents,
    'Invented Grocery',
    'Invented purchase',
  );
}

// Stores one Import of 0 rows of one account on each of these days, in this
// order. Its id is made of its account and day.
function storeImports(accountId: string, ...days: string[]): void {
  for (const day of days) {
    storeImport(
      db,
      `import-${accountId}-${day}`,
      accountId,
      'invented-october.csv',
      day,
    );
  }
}

// Stores a Transaction the account's Import of that day brought.
function storeImportedTransaction(
  accountId: string,
  importedDay: string,
  day: string,
): void {
  storeTransaction(
    db,
    `transaction-${accountId}-${day}`,
    accountId,
    `import-${accountId}-${importedDay}`,
    day,
    toCents(-680),
    'Invented Grocery',
    'Invented purchase',
  );
}

const GIRO: StoredAccount = {
  id: 'acc-invented-giro',
  name: 'Postbank Giro',
  type: 'income',
  anchorCents: toCents(354_612),
  goalCents: toCents(5_000),
};

const SAVINGS: StoredAccount = {
  id: 'acc-invented-savings',
  name: 'Renault Bank Tagesgeld',
  type: 'savings',
  anchorCents: toCents(1_188_000),
  goalCents: toCents(60_000),
};

const CARD: StoredAccount = {
  id: 'acc-invented-card',
  name: 'Visa Card',
  type: 'card',
  anchorCents: toCents(-8_640),
  goalCents: toCents(15_000),
  settledFrom: 'acc-invented-giro',
};

const MORTGAGE: StoredAccount = {
  id: 'acc-invented-mortgage',
  name: 'Invented Baufinanzierung',
  type: 'mortgage',
  anchorCents: toCents(18_450_000),
  goalCents: toCents(0),
};

describe('listAccounts', () => {
  it('reads an empty accounts table as []', () => {
    expect(listAccounts(db)).toStrictEqual([]);
  });

  it('reads an account with its id, name, type, Balance today, Goal and no Settlement account', () => {
    storeAccounts(GIRO);

    expect(listAccounts(db)).toStrictEqual([
      {
        id: 'acc-invented-giro',
        name: 'Postbank Giro',
        type: 'income',
        balanceToday: 354_612,
        goal: 5_000,
        settledFrom: null,
        lastImport: null,
      },
    ]);
  });

  it('returns the accounts in creation order, not by id or name', () => {
    storeAccounts(
      { ...SAVINGS, id: 'acc-invented-c', name: 'Zeta' },
      { ...GIRO, id: 'acc-invented-a', name: 'Beta' },
      { ...SAVINGS, id: 'acc-invented-b', name: 'Alpha' },
    );

    expect(listAccounts(db).map(({ id }) => id)).toStrictEqual([
      'acc-invented-c',
      'acc-invented-a',
      'acc-invented-b',
    ]);
  });

  it('adds the Balance corrections of each account to its Anchor, and only its own', () => {
    storeAccounts(GIRO, SAVINGS, CARD);
    storeCorrections(GIRO.id, toCents(2_500), toCents(-1_000));
    storeCorrections(CARD.id, toCents(-1_360));

    expect(
      listAccounts(db).map(({ id, balanceToday }) => ({ id, balanceToday })),
    ).toStrictEqual([
      { id: GIRO.id, balanceToday: 356_112 },
      { id: SAVINGS.id, balanceToday: 1_188_000 },
      { id: CARD.id, balanceToday: -10_000 },
    ]);
  });

  // The Anchor day is 1 October 2026, and the Anchor holds at its end. No two
  // of these amounts make the same sum, so each one counted wrongly shows.
  it('adds the Transactions after the Anchor day, not those before or on it, beside a Balance correction', () => {
    storeAccounts(GIRO);
    storeCorrections(GIRO.id, toCents(2_500));
    storeInventedTransaction(GIRO.id, '2026-09-30', toCents(-1_111));
    storeInventedTransaction(GIRO.id, '2026-10-01', toCents(250_000));
    storeInventedTransaction(GIRO.id, '2026-10-02', toCents(-4_210));
    storeInventedTransaction(GIRO.id, '2026-10-24', toCents(-680));

    expect(listAccounts(db)[0]?.balanceToday).toBe(352_222);
  });

  it('adds to each account only its own Transactions', () => {
    storeAccounts(GIRO, SAVINGS);
    storeInventedTransaction(GIRO.id, '2026-10-05', toCents(-4_210));
    storeInventedTransaction(SAVINGS.id, '2026-10-06', toCents(30_000));
    storeInventedTransaction(GIRO.id, '2026-10-07', toCents(-680));

    expect(
      listAccounts(db).map(({ id, balanceToday }) => ({ id, balanceToday })),
    ).toStrictEqual([
      { id: GIRO.id, balanceToday: 349_722 },
      { id: SAVINGS.id, balanceToday: 1_218_000 },
    ]);
  });

  it("lowers a mortgage's Restschuld by a payment", () => {
    storeAccounts(MORTGAGE);
    storeInventedTransaction(MORTGAGE.id, '2026-10-15', toCents(95_000));

    expect(listAccounts(db)[0]?.balanceToday).toBe(18_355_000);
  });

  it('reads a stored Settlement account as its id, and none as null', () => {
    storeAccounts(GIRO, CARD);

    expect(
      listAccounts(db).map(({ id, settledFrom }) => ({ id, settledFrom })),
    ).toStrictEqual([
      { id: GIRO.id, settledFrom: null },
      { id: CARD.id, settledFrom: 'acc-invented-giro' },
    ]);
  });

  describe('the Last import', () => {
    it('is null for an account without an Import, whatever Transactions it has', () => {
      storeAccounts(GIRO);
      storeInventedTransaction(GIRO.id, '2026-10-24', toCents(-680));

      expect(listAccounts(db)[0]?.lastImport).toBeNull();
    });

    // The day the Import was made, not the day of the Transaction it brought.
    it('is the day of the one Import', () => {
      storeAccounts(GIRO);
      storeImports(GIRO.id, '2026-10-26');
      storeImportedTransaction(GIRO.id, '2026-10-26', '2026-10-24');

      expect(listAccounts(db)[0]?.lastImport).toBe('2026-10-26');
    });

    it.each([
      { place: 'first', days: ['2026-10-26', '2026-09-30', '2026-10-04'] },
      { place: 'second', days: ['2026-09-30', '2026-10-26', '2026-10-04'] },
      { place: 'last', days: ['2026-10-04', '2026-09-30', '2026-10-26'] },
    ])(
      'is the latest day of several Imports, stored $place of them',
      ({ days }) => {
        storeAccounts(GIRO);
        storeImports(GIRO.id, ...days);

        expect(listAccounts(db)[0]?.lastImport).toBe('2026-10-26');
      },
    );

    it("is the account's own, never another one's", () => {
      storeAccounts(GIRO, SAVINGS, CARD);
      storeImports(SAVINGS.id, '2026-10-26');
      storeImports(GIRO.id, '2026-10-04');

      expect(
        listAccounts(db).map(({ id, lastImport }) => ({ id, lastImport })),
      ).toStrictEqual([
        { id: GIRO.id, lastImport: '2026-10-04' },
        { id: SAVINGS.id, lastImport: '2026-10-26' },
        { id: CARD.id, lastImport: null },
      ]);
    });

    it('counts an Import of 0 rows, newer than one that brought a Transaction', () => {
      storeAccounts(GIRO);
      storeImports(GIRO.id, '2026-10-04', '2026-10-26');
      storeImportedTransaction(GIRO.id, '2026-10-04', '2026-10-02');

      expect(listAccounts(db)[0]?.lastImport).toBe('2026-10-26');
    });
  });

  // A malformed stored row rejects, which leads to the error state (11 design
  // log D2). SQLite checks no value, so the rows are written around the types.
  describe('a malformed stored row', () => {
    it('rejects an account whose type is not an Account type', () => {
      storeAccounts({ ...GIRO, type: 'checking' });

      expect(() => listAccounts(db)).toThrow('A stored account is malformed');
    });

    it.each([
      ['Anchor', 'anchor_cents'],
      ['Goal', 'goal_cents'],
    ])('rejects an account whose %s is not a safe integer', (_name, column) => {
      storeAccounts(GIRO);
      db.exec(`UPDATE accounts SET ${column} = 1.5`);

      expect(() => listAccounts(db)).toThrow('A stored account is malformed');
    });

    it('rejects a Balance correction that is not a safe integer', () => {
      storeAccounts(GIRO);
      db.exec(
        "INSERT INTO balance_corrections (account_id, day, cents) VALUES ('acc-invented-giro', '2026-10-26', 2.5)",
      );

      expect(() => listAccounts(db)).toThrow(
        'A stored Balance correction is no Cents value',
      );
    });

    // SQLite keeps each value as it is. The part of a cent is dated before the
    // Anchor day, so that no sum ever meets it.
    it.each([
      { why: 'day is no real one', day: '2026-10-32', cents: -680 },
      { why: 'cents are no whole number', day: '2026-09-30', cents: -680.5 },
    ])('rejects a Transaction whose $why', ({ day, cents }) => {
      storeAccounts(GIRO);
      storeInventedTransaction(GIRO.id, '2026-10-24', toCents(-680));
      db.prepare('UPDATE transactions SET day = ?, cents = ?').run(day, cents);

      expect(() => listAccounts(db)).toThrow(
        'A stored transaction is malformed',
      );
    });

    // Neither day is a real one; the second stands behind a newer Import, so
    // that the latest day alone never meets it.
    it.each([
      { which: 'newest', day: '2026-10-32' },
      { which: 'older', day: '2026-02-30' },
    ])(
      'rejects when the $which Import has a day that is no real one',
      ({ day }) => {
        storeAccounts(GIRO);
        storeImports(GIRO.id, day, '2026-10-26');

        expect(() => listAccounts(db)).toThrow('A stored import is malformed');
      },
    );

    it.each([
      ['id', 'id'],
      ['name', 'name'],
      ['Settlement account', 'settled_from'],
    ])('rejects an account whose %s is not a text', (_name, column) => {
      storeAccounts(GIRO);
      db.exec('PRAGMA foreign_keys = OFF');
      db.exec(`UPDATE accounts SET ${column} = X'4142'`);

      expect(() => listAccounts(db)).toThrow('A stored account is malformed');
    });

    it('rejects an account whose Anchor day is not a text', () => {
      storeAccounts(GIRO);
      db.exec("UPDATE accounts SET anchor_day = X'4142'");

      expect(() => listAccounts(db)).toThrow('A stored account is malformed');
    });
  });

  it('reads each account in full: a credit card settled from a giro, with a correction', () => {
    storeAccounts(GIRO, CARD);
    storeCorrections(CARD.id, toCents(640));

    expect(listAccounts(db)).toStrictEqual([
      {
        id: 'acc-invented-giro',
        name: 'Postbank Giro',
        type: 'income',
        balanceToday: 354_612,
        goal: 5_000,
        settledFrom: null,
        lastImport: null,
      },
      {
        id: 'acc-invented-card',
        name: 'Visa Card',
        type: 'card',
        balanceToday: -8_000,
        goal: 15_000,
        settledFrom: 'acc-invented-giro',
        lastImport: null,
      },
    ]);
  });
});

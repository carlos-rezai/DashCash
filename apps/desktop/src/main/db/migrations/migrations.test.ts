import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { toCents } from '@dashcash/domain/money/cents/cents';
import { openDatabase } from '../openDatabase/openDatabase.ts';
import {
  readAccountRows,
  storeAccount,
  storeCorrection,
} from '../test-support/accountRows/accountRows.ts';
import {
  BOOKS_ROW,
  CASH_ROW,
  GARDEN_ROW,
  readCategoryRows,
  storeInventedCategories,
  WAGES_ROW,
} from '../test-support/categoryRows/categoryRows.ts';
import {
  BANK_PROFILE_ROW,
  GROCERY_TRANSACTION_ROW,
  IMPORT_ROW,
  readStoredBankProfiles,
  readStoredImports,
  readStoredTransactions,
  storeBankProfile,
  storeImport,
  storeTransaction,
  WAGES_TRANSACTION_ROW,
} from '../test-support/importRows/importRows.ts';
import {
  BOOKSHOP_RULE_ROW,
  CASH_RULE_ROW,
  PLANTS_RULE_ROW,
  readRuleRows,
  SEEDS_RULE_ROW,
  storeInventedRules,
  storeRule,
} from '../test-support/ruleRows/ruleRows.ts';
import { MIGRATIONS } from './migrations.ts';

// The committed Migrations (08 design log Q34, A4): version 1 creates the
// settings table, one row per User setting. Version 2 (11 design log Q27)
// creates the accounts tables: accounts, a credit card's Settlement account
// set to null when that account goes, and balance_corrections, deleted with
// their account. Version 3 (13 design log Q13) creates the categories table,
// holding the Built-in category Cash. Version 4 (16 design log Q14) creates the
// empty rules table, each rule on a category that cannot go while it has rules.
// Version 5 (19 design log Q22) creates the three empty import tables:
// bank_profiles, one per Header row, imports, deleted with their account, and
// transactions, deleted with their account and kept without an import when
// theirs goes. Version 6 (19 refactor plan, step 02) adds the last account to
// bank_profiles, set to null when that account goes.

let folder: string;
let open: DatabaseSync[];

beforeEach(() => {
  open = [];
  folder = mkdtempSync(join(tmpdir(), 'dashcash-migrations-'));
});

afterEach(() => {
  for (const db of open) {
    if (db.isOpen) {
      db.close();
    }
  }
  rmSync(folder, { recursive: true, force: true });
});

function openTracked(
  path: string,
  migrations: Parameters<typeof openDatabase>[1],
): DatabaseSync {
  const db = openDatabase(path, migrations);
  open.push(db);
  return db;
}

function schemaVersion(db: DatabaseSync): unknown {
  return db.prepare('PRAGMA user_version').get()?.['user_version'];
}

function tableNames(db: DatabaseSync): unknown[] {
  return db
    .prepare(
      "SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name",
    )
    .all()
    .map((row) => row['name']);
}

// Each column of a table: its name, declared type, NOT NULL and position in
// the primary key.
function columns(db: DatabaseSync, table: string): unknown[] {
  return db
    .prepare(
      'SELECT name, type, "notnull", pk FROM pragma_table_info(?) ORDER BY cid',
    )
    .all(table)
    .map((row) => ({ ...row }));
}

// Each foreign key of a table: its column, the table and column it
// references, and what a delete there does.
function foreignKeys(db: DatabaseSync, table: string): unknown[] {
  return db
    .prepare(
      'SELECT "from", "table", "to", on_delete FROM pragma_foreign_key_list(?) ORDER BY id',
    )
    .all(table)
    .map((row) => ({ ...row }));
}

// Each index a Migration created on a table: its name, whether it is unique,
// and its columns in order. The ones SQLite makes for a constraint are left out.
function createdIndexes(db: DatabaseSync, table: string): unknown[] {
  return db
    .prepare(
      `SELECT name, "unique" FROM pragma_index_list(?)
       WHERE origin = 'c' ORDER BY name`,
    )
    .all(table)
    .map((row) => ({
      ...row,
      columns: db
        .prepare('SELECT name FROM pragma_index_info(?) ORDER BY seqno')
        .all(String(row['name']))
        .map((column) => column['name']),
    }));
}

const SETTINGS_COLUMNS = [
  { name: 'key', type: 'TEXT', notnull: 0, pk: 1 },
  { name: 'value', type: 'TEXT', notnull: 1, pk: 0 },
];

const ACCOUNTS_COLUMNS = [
  { name: 'id', type: 'TEXT', notnull: 0, pk: 1 },
  { name: 'name', type: 'TEXT', notnull: 1, pk: 0 },
  { name: 'type', type: 'TEXT', notnull: 1, pk: 0 },
  { name: 'anchor_cents', type: 'INTEGER', notnull: 1, pk: 0 },
  { name: 'anchor_day', type: 'TEXT', notnull: 1, pk: 0 },
  { name: 'goal_cents', type: 'INTEGER', notnull: 1, pk: 0 },
  { name: 'settled_from', type: 'TEXT', notnull: 0, pk: 0 },
];

const ACCOUNTS_FOREIGN_KEYS = [
  { from: 'settled_from', table: 'accounts', to: 'id', on_delete: 'SET NULL' },
];

const BALANCE_CORRECTIONS_COLUMNS = [
  { name: 'id', type: 'INTEGER', notnull: 0, pk: 1 },
  { name: 'account_id', type: 'TEXT', notnull: 1, pk: 0 },
  { name: 'day', type: 'TEXT', notnull: 1, pk: 0 },
  { name: 'cents', type: 'INTEGER', notnull: 1, pk: 0 },
];

const BALANCE_CORRECTIONS_FOREIGN_KEYS = [
  { from: 'account_id', table: 'accounts', to: 'id', on_delete: 'CASCADE' },
];

const CATEGORIES_COLUMNS = [
  { name: 'id', type: 'TEXT', notnull: 0, pk: 1 },
  { name: 'name', type: 'TEXT', notnull: 1, pk: 0 },
  { name: 'colour', type: 'INTEGER', notnull: 1, pk: 0 },
  { name: 'kind', type: 'TEXT', notnull: 1, pk: 0 },
  { name: 'built_in', type: 'INTEGER', notnull: 1, pk: 0 },
];

const RULES_COLUMNS = [
  { name: 'id', type: 'TEXT', notnull: 0, pk: 1 },
  { name: 'match_type', type: 'TEXT', notnull: 1, pk: 0 },
  { name: 'pattern', type: 'TEXT', notnull: 1, pk: 0 },
  { name: 'field', type: 'TEXT', notnull: 1, pk: 0 },
  { name: 'category_id', type: 'TEXT', notnull: 1, pk: 0 },
  { name: 'built_in', type: 'INTEGER', notnull: 1, pk: 0 },
];

const RULES_FOREIGN_KEYS = [
  {
    from: 'category_id',
    table: 'categories',
    to: 'id',
    on_delete: 'NO ACTION',
  },
];

const BANK_PROFILES_COLUMNS = [
  { name: 'id', type: 'TEXT', notnull: 0, pk: 1 },
  { name: 'name', type: 'TEXT', notnull: 1, pk: 0 },
  { name: 'columns', type: 'TEXT', notnull: 1, pk: 0 },
  { name: 'mapping', type: 'TEXT', notnull: 1, pk: 0 },
  { name: 'last_account_id', type: 'TEXT', notnull: 0, pk: 0 },
];

const BANK_PROFILES_FOREIGN_KEYS = [
  {
    from: 'last_account_id',
    table: 'accounts',
    to: 'id',
    on_delete: 'SET NULL',
  },
];

const IMPORTS_COLUMNS = [
  { name: 'id', type: 'TEXT', notnull: 0, pk: 1 },
  { name: 'account_id', type: 'TEXT', notnull: 1, pk: 0 },
  { name: 'file_name', type: 'TEXT', notnull: 1, pk: 0 },
  { name: 'imported_day', type: 'TEXT', notnull: 1, pk: 0 },
];

const IMPORTS_FOREIGN_KEYS = [
  { from: 'account_id', table: 'accounts', to: 'id', on_delete: 'CASCADE' },
];

const TRANSACTIONS_COLUMNS = [
  { name: 'id', type: 'TEXT', notnull: 0, pk: 1 },
  { name: 'account_id', type: 'TEXT', notnull: 1, pk: 0 },
  { name: 'import_id', type: 'TEXT', notnull: 0, pk: 0 },
  { name: 'day', type: 'TEXT', notnull: 1, pk: 0 },
  { name: 'cents', type: 'INTEGER', notnull: 1, pk: 0 },
  { name: 'merchant', type: 'TEXT', notnull: 1, pk: 0 },
  { name: 'purpose', type: 'TEXT', notnull: 1, pk: 0 },
];

// SQLite numbers the foreign keys of a table from the last one declared.
const TRANSACTIONS_FOREIGN_KEYS = [
  { from: 'import_id', table: 'imports', to: 'id', on_delete: 'SET NULL' },
  { from: 'account_id', table: 'accounts', to: 'id', on_delete: 'CASCADE' },
];

const TRANSACTIONS_INDEXES = [
  {
    name: 'transactions_by_account',
    unique: 0,
    columns: ['account_id', 'day'],
  },
];

// The tables of version 6, each one's schema, its categories, Cash alone
// unless a test stored more, its rules, none unless a test stored some, and
// the three import tables without a row.
function expectVersion6(
  db: DatabaseSync,
  categories: Record<string, unknown>[] = [
    { id: 'cash', name: 'Cash', colour: 10, kind: 'variable', built_in: 1 },
  ],
  rules: Record<string, unknown>[] = [],
): void {
  expect(schemaVersion(db)).toBe(6);
  expect(tableNames(db)).toEqual([
    'accounts',
    'balance_corrections',
    'bank_profiles',
    'categories',
    'imports',
    'rules',
    'settings',
    'transactions',
  ]);
  expect(columns(db, 'settings')).toEqual(SETTINGS_COLUMNS);
  expect(columns(db, 'accounts')).toEqual(ACCOUNTS_COLUMNS);
  expect(foreignKeys(db, 'accounts')).toEqual(ACCOUNTS_FOREIGN_KEYS);
  expect(columns(db, 'balance_corrections')).toEqual(
    BALANCE_CORRECTIONS_COLUMNS,
  );
  expect(foreignKeys(db, 'balance_corrections')).toEqual(
    BALANCE_CORRECTIONS_FOREIGN_KEYS,
  );
  expect(columns(db, 'categories')).toEqual(CATEGORIES_COLUMNS);
  expect(foreignKeys(db, 'categories')).toEqual([]);
  expect(readCategoryRows(db)).toStrictEqual(categories);
  expect(columns(db, 'rules')).toEqual(RULES_COLUMNS);
  expect(foreignKeys(db, 'rules')).toEqual(RULES_FOREIGN_KEYS);
  expect(readRuleRows(db)).toStrictEqual(rules);
  expect(columns(db, 'bank_profiles')).toEqual(BANK_PROFILES_COLUMNS);
  expect(foreignKeys(db, 'bank_profiles')).toEqual(BANK_PROFILES_FOREIGN_KEYS);
  expect(readStoredBankProfiles(db)).toStrictEqual([]);
  expect(columns(db, 'imports')).toEqual(IMPORTS_COLUMNS);
  expect(foreignKeys(db, 'imports')).toEqual(IMPORTS_FOREIGN_KEYS);
  expect(readStoredImports(db)).toStrictEqual([]);
  expect(columns(db, 'transactions')).toEqual(TRANSACTIONS_COLUMNS);
  expect(foreignKeys(db, 'transactions')).toEqual(TRANSACTIONS_FOREIGN_KEYS);
  expect(createdIndexes(db, 'transactions')).toEqual(TRANSACTIONS_INDEXES);
  expect(readStoredTransactions(db)).toStrictEqual([]);
}

// Stores a Giro account with a correction and a card settled from it.
function storeInventedAccounts(db: DatabaseSync): void {
  storeAccount(db, 'acc-invented-giro', 'Invented Giro', 'income');
  storeAccount(
    db,
    'acc-invented-card',
    'Invented Visa',
    'card',
    'acc-invented-giro',
  );
  storeCorrection(db, 'acc-invented-giro', '2026-10-26', toCents(2_500));
}

// The rows storeInventedAccounts stores.
const INVENTED_ACCOUNT_ROWS = {
  accounts: [
    {
      id: 'acc-invented-giro',
      name: 'Invented Giro',
      type: 'income',
      anchor_cents: 152_960,
      anchor_day: '2026-10-01',
      goal_cents: 5_000,
      settled_from: null,
    },
    {
      id: 'acc-invented-card',
      name: 'Invented Visa',
      type: 'card',
      anchor_cents: 152_960,
      anchor_day: '2026-10-01',
      goal_cents: 5_000,
      settled_from: 'acc-invented-giro',
    },
  ],
  corrections: [
    { account_id: 'acc-invented-giro', day: '2026-10-26', cents: 2_500 },
  ],
};

// Each Bank profile's id and last account, in creation order.
function lastAccounts(db: DatabaseSync): Record<string, unknown>[] {
  return db
    .prepare('SELECT id, last_account_id FROM bank_profiles ORDER BY rowid')
    .all()
    .map((row) => ({ ...row }));
}

// Every row of the settings table, by key.
function settingsRows(db: DatabaseSync): Record<string, unknown>[] {
  return db
    .prepare('SELECT key, value FROM settings ORDER BY key')
    .all()
    .map((row) => ({ ...row }));
}

describe('MIGRATIONS', () => {
  it('holds version 1, "create the settings table", version 2, "create the accounts tables", version 3, "create the categories table", version 4, "create the rules table", version 5, "create the import tables", then version 6, "add the last account to bank profiles"', () => {
    expect(
      MIGRATIONS.map(({ version, name }) => ({ version, name })),
    ).toStrictEqual([
      { version: 1, name: 'create the settings table' },
      { version: 2, name: 'create the accounts tables' },
      { version: 3, name: 'create the categories table' },
      { version: 4, name: 'create the rules table' },
      { version: 5, name: 'create the import tables' },
      { version: 6, name: 'add the last account to bank profiles' },
    ]);
  });

  it('gives a new database the settings table, both accounts tables, the categories table with Cash alone, the empty rules table and the three empty import tables at version 6', () => {
    const db = openTracked(':memory:', MIGRATIONS);

    expectVersion6(db);
  });

  it('migrates an existing version-0 database, as 04 left it, to version 6 with all eight tables', () => {
    const path = join(folder, 'dashcash.db');
    openTracked(path, []).close();
    const before = openTracked(path, []);
    expect(schemaVersion(before)).toBe(0);
    expect(tableNames(before)).toEqual([]);
    before.close();

    const db = openTracked(path, MIGRATIONS);

    expectVersion6(db);
  });

  it('migrates an existing version-1 database, as 08 left it, to version 6 and keeps its settings rows', () => {
    const path = join(folder, 'dashcash.db');
    const before = openTracked(path, MIGRATIONS.slice(0, 1));
    expect(schemaVersion(before)).toBe(1);
    expect(tableNames(before)).toEqual(['settings']);
    const insert = before.prepare(
      'INSERT INTO settings (key, value) VALUES (?, ?)',
    );
    insert.run('route', '{"page":"accounts","accountId":""}');
    insert.run('sidebarCompact', 'true');
    before.close();

    const db = openTracked(path, MIGRATIONS);

    expectVersion6(db);
    expect(settingsRows(db)).toStrictEqual([
      { key: 'route', value: '{"page":"accounts","accountId":""}' },
      { key: 'sidebarCompact', value: 'true' },
    ]);
  });

  it('migrates an existing version-2 database, as 11 left it, to version 6 and keeps its accounts, corrections and settings rows', () => {
    const path = join(folder, 'dashcash.db');
    const before = openTracked(path, MIGRATIONS.slice(0, 2));
    expect(schemaVersion(before)).toBe(2);
    expect(tableNames(before)).toEqual([
      'accounts',
      'balance_corrections',
      'settings',
    ]);
    storeInventedAccounts(before);
    before
      .prepare('INSERT INTO settings (key, value) VALUES (?, ?)')
      .run('sidebarCompact', 'true');
    before.close();

    const db = openTracked(path, MIGRATIONS);

    expectVersion6(db);
    expect(readAccountRows(db)).toStrictEqual(INVENTED_ACCOUNT_ROWS);
    expect(settingsRows(db)).toStrictEqual([
      { key: 'sidebarCompact', value: 'true' },
    ]);
  });

  it('migrates an existing version-3 database, as 13 left it, to version 6 and keeps its accounts, corrections, categories and settings rows', () => {
    const path = join(folder, 'dashcash.db');
    const before = openTracked(path, MIGRATIONS.slice(0, 3));
    expect(schemaVersion(before)).toBe(3);
    expect(tableNames(before)).toEqual([
      'accounts',
      'balance_corrections',
      'categories',
      'settings',
    ]);
    storeInventedAccounts(before);
    storeInventedCategories(before);
    before
      .prepare('INSERT INTO settings (key, value) VALUES (?, ?)')
      .run('sidebarCompact', 'true');
    before.close();

    const db = openTracked(path, MIGRATIONS);

    expectVersion6(db, [CASH_ROW, WAGES_ROW, BOOKS_ROW, GARDEN_ROW]);
    expect(readAccountRows(db)).toStrictEqual(INVENTED_ACCOUNT_ROWS);
    expect(settingsRows(db)).toStrictEqual([
      { key: 'sidebarCompact', value: 'true' },
    ]);
  });

  it('migrates an existing version-4 database, as 16 left it, to version 6 and keeps its accounts, corrections, categories, rules and settings rows', () => {
    const path = join(folder, 'dashcash.db');
    const before = openTracked(path, MIGRATIONS.slice(0, 4));
    expect(schemaVersion(before)).toBe(4);
    expect(tableNames(before)).toEqual([
      'accounts',
      'balance_corrections',
      'categories',
      'rules',
      'settings',
    ]);
    storeInventedAccounts(before);
    storeInventedCategories(before);
    storeInventedRules(before);
    before
      .prepare('INSERT INTO settings (key, value) VALUES (?, ?)')
      .run('sidebarCompact', 'true');
    before.close();

    const db = openTracked(path, MIGRATIONS);

    expectVersion6(
      db,
      [CASH_ROW, WAGES_ROW, BOOKS_ROW, GARDEN_ROW],
      [BOOKSHOP_RULE_ROW, CASH_RULE_ROW, SEEDS_RULE_ROW, PLANTS_RULE_ROW],
    );
    expect(readAccountRows(db)).toStrictEqual(INVENTED_ACCOUNT_ROWS);
    expect(settingsRows(db)).toStrictEqual([
      { key: 'sidebarCompact', value: 'true' },
    ]);
  });

  it('migrates an existing version-5 database, as 19 left it, to version 6 and keeps its bank profiles, each without a last account', () => {
    const path = join(folder, 'dashcash.db');
    const before = openTracked(path, MIGRATIONS.slice(0, 5));
    expect(schemaVersion(before)).toBe(5);
    storeInventedAccounts(before);
    storeBankProfile(
      before,
      'profile-invented-a',
      'Invented Giro',
      '["Datum","Empfänger","Verwendungszweck","Betrag","Saldo"]',
      '{"date":0,"amount":3,"merchant":1,"purpose":2,"balance":4}',
    );
    storeBankProfile(
      before,
      'profile-invented-b',
      'Invented Visa',
      '["Datum","Text","Betrag"]',
      '{"date":0,"amount":2,"merchant":1,"purpose":null,"balance":null}',
    );
    before.close();

    const db = openTracked(path, MIGRATIONS);

    expect(schemaVersion(db)).toBe(6);
    expect(readStoredBankProfiles(db)).toStrictEqual([
      BANK_PROFILE_ROW,
      {
        id: 'profile-invented-b',
        name: 'Invented Visa',
        columns: '["Datum","Text","Betrag"]',
        mapping:
          '{"date":0,"amount":2,"merchant":1,"purpose":null,"balance":null}',
      },
    ]);
    expect(lastAccounts(db)).toStrictEqual([
      { id: 'profile-invented-a', last_account_id: null },
      { id: 'profile-invented-b', last_account_id: null },
    ]);
  });

  it('clears the last account of a bank profile when that account is deleted, and keeps the profile and another one with its account', () => {
    const db = openTracked(':memory:', MIGRATIONS);
    storeInventedAccounts(db);
    storeBankProfile(
      db,
      'profile-invented-a',
      'Invented Giro',
      '["Datum","Empfänger","Verwendungszweck","Betrag","Saldo"]',
      '{"date":0,"amount":3,"merchant":1,"purpose":2,"balance":4}',
    );
    storeBankProfile(
      db,
      'profile-invented-b',
      'Invented Visa',
      '["Datum","Text","Betrag"]',
      '{"date":0,"amount":2,"merchant":1,"purpose":null,"balance":null}',
    );
    const setLastAccount = db.prepare(
      'UPDATE bank_profiles SET last_account_id = ? WHERE id = ?',
    );
    setLastAccount.run('acc-invented-giro', 'profile-invented-a');
    setLastAccount.run('acc-invented-card', 'profile-invented-b');

    db.prepare('DELETE FROM accounts WHERE id = ?').run('acc-invented-giro');

    expect(lastAccounts(db)).toStrictEqual([
      { id: 'profile-invented-a', last_account_id: null },
      { id: 'profile-invented-b', last_account_id: 'acc-invented-card' },
    ]);
  });

  it('refuses a rule on a category that does not exist and stores nothing', () => {
    const db = openTracked(':memory:', MIGRATIONS);

    expect(() => {
      storeRule(db, 'rule-invented-x', 'invented pattern', 'cat-unknown');
    }).toThrow('FOREIGN KEY constraint failed');
    expect(readRuleRows(db)).toStrictEqual([]);
  });

  it('refuses to delete a category that still has rules and keeps it and its rules', () => {
    const db = openTracked(':memory:', MIGRATIONS);
    expect(tableNames(db)).toContain('rules');
    storeInventedCategories(db);
    storeInventedRules(db);

    expect(() => {
      db.prepare('DELETE FROM categories WHERE id = ?').run('cat-invented-a');
    }).toThrow('FOREIGN KEY constraint failed');
    expect(readCategoryRows(db)).toStrictEqual([
      CASH_ROW,
      WAGES_ROW,
      BOOKS_ROW,
      GARDEN_ROW,
    ]);
    expect(readRuleRows(db)).toStrictEqual([
      BOOKSHOP_RULE_ROW,
      CASH_RULE_ROW,
      SEEDS_RULE_ROW,
      PLANTS_RULE_ROW,
    ]);
  });

  it('refuses a second bank profile with the same header row, and keeps one of the same name with another', () => {
    const db = openTracked(':memory:', MIGRATIONS);
    expect(tableNames(db)).toContain('bank_profiles');
    storeBankProfile(
      db,
      'profile-invented-a',
      'Invented Giro',
      '["Datum","Empfänger","Verwendungszweck","Betrag","Saldo"]',
      '{"date":0,"amount":3,"merchant":1,"purpose":2,"balance":4}',
    );
    storeBankProfile(
      db,
      'profile-invented-b',
      'Invented Giro',
      '["Datum","Text","Betrag"]',
      '{"date":0,"amount":2,"merchant":1,"purpose":null,"balance":null}',
    );

    expect(() => {
      storeBankProfile(
        db,
        'profile-invented-c',
        'Invented Savings',
        '["Datum","Empfänger","Verwendungszweck","Betrag","Saldo"]',
        '{"date":0,"amount":3,"merchant":1,"purpose":null,"balance":null}',
      );
    }).toThrow('UNIQUE constraint failed: bank_profiles.columns');
    expect(readStoredBankProfiles(db)).toStrictEqual([
      BANK_PROFILE_ROW,
      {
        id: 'profile-invented-b',
        name: 'Invented Giro',
        columns: '["Datum","Text","Betrag"]',
        mapping:
          '{"date":0,"amount":2,"merchant":1,"purpose":null,"balance":null}',
      },
    ]);
  });

  it('refuses an import on an account that does not exist', () => {
    const db = openTracked(':memory:', MIGRATIONS);

    expect(() => {
      storeImport(db, 'import-invented-x', 'acc-unknown');
    }).toThrow('FOREIGN KEY constraint failed');
  });

  it.each([
    {
      case: 'an account',
      accountId: 'acc-unknown',
      importId: null,
    },
    {
      case: 'an import',
      accountId: 'acc-invented-a',
      importId: 'import-unknown',
    },
  ])(
    'refuses a transaction on $case that does not exist',
    ({ accountId, importId }) => {
      const db = openTracked(':memory:', MIGRATIONS);
      storeAccount(db, 'acc-invented-a', 'Invented Giro', 'income');

      expect(() => {
        storeTransaction(
          db,
          'transaction-invented-x',
          accountId,
          importId,
          '2026-10-24',
          toCents(-4_210),
          'Invented Grocery 12 GmbH',
          'Invented  purchase 0815',
        );
      }).toThrow('FOREIGN KEY constraint failed');
    },
  );

  it('keeps the transactions of a deleted import without an import, and those of another import with theirs', () => {
    const db = openTracked(':memory:', MIGRATIONS);
    expect(tableNames(db)).toContain('transactions');
    storeAccount(db, 'acc-invented-a', 'Invented Giro', 'income');
    storeImport(db, 'import-invented-b', 'acc-invented-a', 'invented-old.csv');
    storeImport(db, 'import-invented-a', 'acc-invented-a');
    storeTransaction(
      db,
      'transaction-invented-b',
      'acc-invented-a',
      'import-invented-a',
      '2026-10-24',
      toCents(-4_210),
      'Invented Grocery 12 GmbH',
      'Invented  purchase 0815',
    );
    storeTransaction(
      db,
      'transaction-invented-a',
      'acc-invented-a',
      'import-invented-b',
      '2026-10-01',
      toCents(250_000),
      'Invented Employer AG',
      'Invented wages October',
    );

    db.prepare('DELETE FROM imports WHERE id = ?').run('import-invented-b');

    expect(readStoredImports(db)).toStrictEqual([IMPORT_ROW]);
    expect(readStoredTransactions(db)).toStrictEqual([
      GROCERY_TRANSACTION_ROW,
      { ...WAGES_TRANSACTION_ROW, import_id: null },
    ]);
  });
});

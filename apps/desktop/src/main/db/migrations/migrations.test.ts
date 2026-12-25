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

// The tables of version 4, each one's schema, its categories, Cash alone
// unless a test stored more, and no rule.
function expectVersion4(
  db: DatabaseSync,
  categories: Record<string, unknown>[] = [
    { id: 'cash', name: 'Cash', colour: 10, kind: 'variable', built_in: 1 },
  ],
): void {
  expect(schemaVersion(db)).toBe(4);
  expect(tableNames(db)).toEqual([
    'accounts',
    'balance_corrections',
    'categories',
    'rules',
    'settings',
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
  expect(readRuleRows(db)).toStrictEqual([]);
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

// Every row of the settings table, by key.
function settingsRows(db: DatabaseSync): Record<string, unknown>[] {
  return db
    .prepare('SELECT key, value FROM settings ORDER BY key')
    .all()
    .map((row) => ({ ...row }));
}

describe('MIGRATIONS', () => {
  it('holds version 1, "create the settings table", version 2, "create the accounts tables", version 3, "create the categories table", then version 4, "create the rules table"', () => {
    expect(
      MIGRATIONS.map(({ version, name }) => ({ version, name })),
    ).toStrictEqual([
      { version: 1, name: 'create the settings table' },
      { version: 2, name: 'create the accounts tables' },
      { version: 3, name: 'create the categories table' },
      { version: 4, name: 'create the rules table' },
    ]);
  });

  it('gives a new database the settings table, both accounts tables, the categories table with Cash alone and the empty rules table at version 4', () => {
    const db = openTracked(':memory:', MIGRATIONS);

    expectVersion4(db);
  });

  it('migrates an existing version-0 database, as 04 left it, to version 4 with all five tables', () => {
    const path = join(folder, 'dashcash.db');
    openTracked(path, []).close();
    const before = openTracked(path, []);
    expect(schemaVersion(before)).toBe(0);
    expect(tableNames(before)).toEqual([]);
    before.close();

    const db = openTracked(path, MIGRATIONS);

    expectVersion4(db);
  });

  it('migrates an existing version-1 database, as 08 left it, to version 4 and keeps its settings rows', () => {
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

    expectVersion4(db);
    expect(settingsRows(db)).toStrictEqual([
      { key: 'route', value: '{"page":"accounts","accountId":""}' },
      { key: 'sidebarCompact', value: 'true' },
    ]);
  });

  it('migrates an existing version-2 database, as 11 left it, to version 4 and keeps its accounts, corrections and settings rows', () => {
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

    expectVersion4(db);
    expect(readAccountRows(db)).toStrictEqual(INVENTED_ACCOUNT_ROWS);
    expect(settingsRows(db)).toStrictEqual([
      { key: 'sidebarCompact', value: 'true' },
    ]);
  });

  it('migrates an existing version-3 database, as 13 left it, to version 4 and keeps its accounts, corrections, categories and settings rows', () => {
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

    expectVersion4(db, [CASH_ROW, WAGES_ROW, BOOKS_ROW, GARDEN_ROW]);
    expect(readAccountRows(db)).toStrictEqual(INVENTED_ACCOUNT_ROWS);
    expect(settingsRows(db)).toStrictEqual([
      { key: 'sidebarCompact', value: 'true' },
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
});

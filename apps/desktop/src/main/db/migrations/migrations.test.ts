import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { openDatabase } from '../openDatabase/openDatabase.ts';
import { MIGRATIONS } from './migrations.ts';

// The committed Migrations (08 design log Q34, A4): version 1 creates the
// settings table, one row per User setting. Version 2 (11 design log Q27)
// creates the accounts tables: accounts, a credit card's Settlement account
// set to null when that account goes, and balance_corrections, deleted with
// their account.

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

// The tables of version 2, and each one's schema.
function expectVersion2(db: DatabaseSync): void {
  expect(schemaVersion(db)).toBe(2);
  expect(tableNames(db)).toEqual([
    'accounts',
    'balance_corrections',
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
}

describe('MIGRATIONS', () => {
  it('holds version 1, "create the settings table", then version 2, "create the accounts tables"', () => {
    expect(
      MIGRATIONS.map(({ version, name }) => ({ version, name })),
    ).toStrictEqual([
      { version: 1, name: 'create the settings table' },
      { version: 2, name: 'create the accounts tables' },
    ]);
  });

  it('gives a new database the settings table and both accounts tables at version 2', () => {
    const db = openTracked(':memory:', MIGRATIONS);

    expectVersion2(db);
  });

  it('migrates an existing version-0 database, as 04 left it, to version 2 with all three tables', () => {
    const path = join(folder, 'dashcash.db');
    openTracked(path, []).close();
    const before = openTracked(path, []);
    expect(schemaVersion(before)).toBe(0);
    expect(tableNames(before)).toEqual([]);
    before.close();

    const db = openTracked(path, MIGRATIONS);

    expectVersion2(db);
  });

  it('migrates an existing version-1 database, as 08 left it, to version 2 and keeps its settings rows', () => {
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

    expectVersion2(db);
    expect(
      db
        .prepare('SELECT key, value FROM settings ORDER BY key')
        .all()
        .map((row) => ({ ...row })),
    ).toStrictEqual([
      { key: 'route', value: '{"page":"accounts","accountId":""}' },
      { key: 'sidebarCompact', value: 'true' },
    ]);
  });
});

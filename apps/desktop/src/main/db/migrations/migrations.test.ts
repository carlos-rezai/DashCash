import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { openDatabase } from '../openDatabase/openDatabase.ts';
import { MIGRATIONS } from './migrations.ts';

// The committed Migrations (08 design log Q34, A4): version 1 creates the
// settings table, one row per User setting.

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

// Each column of the settings table: its name, declared type, NOT NULL and
// position in the primary key.
function settingsColumns(db: DatabaseSync): unknown[] {
  return db
    .prepare(
      'SELECT name, type, "notnull", pk FROM pragma_table_info(\'settings\') ORDER BY cid',
    )
    .all()
    .map((row) => ({ ...row }));
}

const SETTINGS_COLUMNS = [
  { name: 'key', type: 'TEXT', notnull: 0, pk: 1 },
  { name: 'value', type: 'TEXT', notnull: 1, pk: 0 },
];

describe('MIGRATIONS', () => {
  it('holds version 1, "create the settings table"', () => {
    expect(
      MIGRATIONS.map(({ version, name }) => ({ version, name })),
    ).toStrictEqual([{ version: 1, name: 'create the settings table' }]);
  });

  it('gives a new database the settings table at version 1', () => {
    const db = openTracked(':memory:', MIGRATIONS);

    expect(schemaVersion(db)).toBe(1);
    expect(tableNames(db)).toEqual(['settings']);
    expect(settingsColumns(db)).toEqual(SETTINGS_COLUMNS);
  });

  it('migrates an existing version-0 database, as 04 left it, to version 1 with the settings table', () => {
    const path = join(folder, 'dashcash.db');
    openTracked(path, []).close();
    const before = openTracked(path, []);
    expect(schemaVersion(before)).toBe(0);
    expect(tableNames(before)).toEqual([]);
    before.close();

    const db = openTracked(path, MIGRATIONS);

    expect(schemaVersion(db)).toBe(1);
    expect(tableNames(db)).toEqual(['settings']);
    expect(settingsColumns(db)).toEqual(SETTINGS_COLUMNS);
  });
});

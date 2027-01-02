import type { DatabaseSync } from 'node:sqlite';

// One numbered schema change of the Database. Once merged, a Migration is
// never edited, only followed by another (design log Q33).
export type Migration = {
  version: number;
  name: string;
  up: (db: DatabaseSync) => void;
};

// The ordered list. Version 1: one row per User setting, keyed by the
// UserSettings field name, its value JSON; values are checked in code. Version
// 3 also stores the Built-in category, with literal values.
export const MIGRATIONS: Migration[] = [
  {
    version: 1,
    name: 'create the settings table',
    up: (db) => {
      db.exec(
        'CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)',
      );
    },
  },
  {
    version: 2,
    name: 'create the accounts tables',
    up: (db) => {
      db.exec(`
        CREATE TABLE accounts (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          type TEXT NOT NULL,
          anchor_cents INTEGER NOT NULL,
          anchor_day TEXT NOT NULL,
          goal_cents INTEGER NOT NULL,
          settled_from TEXT REFERENCES accounts(id) ON DELETE SET NULL
        );
        CREATE TABLE balance_corrections (
          id INTEGER PRIMARY KEY,
          account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
          day TEXT NOT NULL,
          cents INTEGER NOT NULL
        );
      `);
    },
  },
  {
    version: 3,
    name: 'create the categories table',
    up: (db) => {
      db.exec(`
        CREATE TABLE categories (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          colour INTEGER NOT NULL,
          kind TEXT NOT NULL,
          built_in INTEGER NOT NULL
        );
        INSERT INTO categories VALUES ('cash', 'Cash', 10, 'variable', 1);
      `);
    },
  },
  {
    version: 4,
    name: 'create the rules table',
    up: (db) => {
      db.exec(`
        CREATE TABLE rules (
          id TEXT PRIMARY KEY,
          match_type TEXT NOT NULL,
          pattern TEXT NOT NULL,
          field TEXT NOT NULL,
          category_id TEXT NOT NULL REFERENCES categories(id),
          built_in INTEGER NOT NULL
        );
      `);
    },
  },
  {
    version: 5,
    name: 'create the import tables',
    up: (db) => {
      db.exec(`
        CREATE TABLE bank_profiles (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          columns TEXT NOT NULL UNIQUE,   -- the header row, JSON
          mapping TEXT NOT NULL           -- JSON
        );
        CREATE TABLE imports (
          id TEXT PRIMARY KEY,
          account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
          file_name TEXT NOT NULL,
          imported_day TEXT NOT NULL
        );
        CREATE TABLE transactions (
          id TEXT PRIMARY KEY,
          account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
          import_id TEXT REFERENCES imports(id) ON DELETE SET NULL,
          day TEXT NOT NULL,
          cents INTEGER NOT NULL,
          merchant TEXT NOT NULL,
          purpose TEXT NOT NULL
        );
        CREATE INDEX transactions_by_account ON transactions(account_id, day);
      `);
    },
  },
  {
    version: 6,
    name: 'add the last account to bank profiles',
    up: (db) => {
      db.exec(`
        ALTER TABLE bank_profiles ADD COLUMN last_account_id TEXT
          REFERENCES accounts(id) ON DELETE SET NULL;
      `);
    },
  },
];

import type { DatabaseSync } from 'node:sqlite';

// One numbered schema change of the Database. Once merged, a Migration is
// never edited, only followed by another (design log Q33).
export type Migration = {
  version: number;
  name: string;
  up: (db: DatabaseSync) => void;
};

// The ordered list. Version 1: one row per User setting, keyed by the
// UserSettings field name, its value JSON; values are checked in code.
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
];

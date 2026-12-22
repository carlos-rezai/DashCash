import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { migrateDatabase } from '../migrateDatabase/migrateDatabase.ts';
import { MIGRATIONS } from '../migrations/migrations.ts';
import { readUserSettings } from '../readUserSettings/readUserSettings.ts';
import { writeUserSettings } from './writeUserSettings.ts';

// Writing the User settings (08 design log Q36, Q37, A3, A4) to an in-memory
// Database with the committed Migrations: a request that fails
// isUserSettings throws and writes nothing; otherwise each present key is
// upserted with its value as JSON, in one transaction. A key holding
// undefined is absent and writes nothing, so no User setting is cleared.

let db: DatabaseSync;

beforeEach(() => {
  db = new DatabaseSync(':memory:');
  migrateDatabase(db, MIGRATIONS);
});

afterEach(() => {
  db.close();
});

function store(rows: Record<string, string>): void {
  const insert = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)');
  for (const [key, value] of Object.entries(rows)) {
    insert.run(key, value);
  }
}

// Every row of the settings table as stored, in key order.
function storedRows(): { key: unknown; value: unknown }[] {
  return db
    .prepare('SELECT key, value FROM settings ORDER BY key')
    .all()
    .map(({ key, value }) => ({ key, value }));
}

// Every row of the settings table with its value parsed as JSON, in key order.
function parsedRows(): { key: unknown; value: unknown }[] {
  return storedRows().map(({ key, value }) => ({
    key,
    value: typeof value === 'string' ? (JSON.parse(value) as unknown) : value,
  }));
}

const IMPORT_ROUTE = { page: 'import', accountId: '' } as const;
const ACCOUNT_ROUTE = {
  page: 'accounts',
  accountId: 'acc-invented-9',
} as const;

// Rows a test stores before writing, to see what a write changes.
const STORED = {
  route: JSON.stringify(ACCOUNT_ROUTE),
  sidebarCompact: 'false',
  'invented-unknown': '"kept as it is"',
};
const STORED_ROWS = [
  { key: 'invented-unknown', value: '"kept as it is"' },
  { key: 'route', value: JSON.stringify(ACCOUNT_ROUTE) },
  { key: 'sidebarCompact', value: 'false' },
];

describe('writeUserSettings', () => {
  it.each([
    { case: 'undefined', request: undefined },
    { case: 'null', request: null },
    { case: 'a string', request: 'settings' },
    { case: 'a boolean', request: true },
    { case: 'an array', request: [{ sidebarCompact: true }] },
    { case: 'an unknown key alone', request: { theme: 'dark' } },
    {
      case: 'an unknown key beside valid settings',
      request: { route: IMPORT_ROUTE, sidebarCompact: true, theme: 'dark' },
    },
    {
      case: 'a route with a wrong Page id',
      request: { route: { page: 'home', accountId: '' } },
    },
    {
      case: 'a route with an extra key',
      request: { route: { ...IMPORT_ROUTE, extra: 1 } },
    },
    { case: 'sidebarCompact as a string', request: { sidebarCompact: 'true' } },
    {
      case: 'a valid route beside an invalid sidebarCompact',
      request: { route: IMPORT_ROUTE, sidebarCompact: 1 },
    },
    {
      case: 'a valid sidebarCompact beside an invalid route',
      request: { route: 'import', sidebarCompact: true },
    },
  ])('refuses $case: it throws and writes nothing', ({ request }) => {
    store(STORED);

    expect(() => {
      writeUserSettings(db, request);
    }).toThrow();
    expect(storedRows()).toStrictEqual(STORED_ROWS);
  });

  it('writes a route as JSON into an empty table', () => {
    writeUserSettings(db, { route: IMPORT_ROUTE });

    expect(parsedRows()).toStrictEqual([{ key: 'route', value: IMPORT_ROUTE }]);
  });

  it.each([true, false])(
    'writes sidebarCompact %s as JSON into an empty table',
    (sidebarCompact) => {
      writeUserSettings(db, { sidebarCompact });

      expect(storedRows()).toStrictEqual([
        { key: 'sidebarCompact', value: JSON.stringify(sidebarCompact) },
      ]);
    },
  );

  it('writes both User settings together', () => {
    writeUserSettings(db, { route: ACCOUNT_ROUTE, sidebarCompact: true });

    expect(parsedRows()).toStrictEqual([
      { key: 'route', value: ACCOUNT_ROUTE },
      { key: 'sidebarCompact', value: true },
    ]);
  });

  it('changes only the given key: a sidebarCompact write keeps the route and an unknown row', () => {
    store(STORED);

    writeUserSettings(db, { sidebarCompact: true });

    expect(storedRows()).toStrictEqual([
      { key: 'invented-unknown', value: '"kept as it is"' },
      { key: 'route', value: JSON.stringify(ACCOUNT_ROUTE) },
      { key: 'sidebarCompact', value: 'true' },
    ]);
  });

  it('changes only the given key: a route write replaces the stored route and keeps sidebarCompact and an unknown row', () => {
    store(STORED);

    writeUserSettings(db, { route: IMPORT_ROUTE });

    expect(parsedRows()).toStrictEqual([
      { key: 'invented-unknown', value: 'kept as it is' },
      { key: 'route', value: IMPORT_ROUTE },
      { key: 'sidebarCompact', value: false },
    ]);
  });

  it('keeps one row per key when a key is written again', () => {
    writeUserSettings(db, { sidebarCompact: true });
    writeUserSettings(db, { sidebarCompact: false });
    writeUserSettings(db, { route: ACCOUNT_ROUTE });
    writeUserSettings(db, { route: IMPORT_ROUTE });

    expect(parsedRows()).toStrictEqual([
      { key: 'route', value: IMPORT_ROUTE },
      { key: 'sidebarCompact', value: false },
    ]);
  });

  it.each([
    { case: 'route', request: { route: undefined } },
    { case: 'sidebarCompact', request: { sidebarCompact: undefined } },
    {
      case: 'both keys',
      request: { route: undefined, sidebarCompact: undefined },
    },
  ])(
    'clears no setting written before when $case holds undefined',
    ({ request }) => {
      writeUserSettings(db, { route: ACCOUNT_ROUTE, sidebarCompact: true });

      writeUserSettings(db, request);

      expect(parsedRows()).toStrictEqual([
        { key: 'route', value: ACCOUNT_ROUTE },
        { key: 'sidebarCompact', value: true },
      ]);
    },
  );

  it('writes the present key beside a key holding undefined, and keeps the other stored setting', () => {
    store(STORED);

    writeUserSettings(db, { route: IMPORT_ROUTE, sidebarCompact: undefined });

    expect(parsedRows()).toStrictEqual([
      { key: 'invented-unknown', value: 'kept as it is' },
      { key: 'route', value: IMPORT_ROUTE },
      { key: 'sidebarCompact', value: false },
    ]);
  });

  it('writes nothing into an empty table for a key holding undefined', () => {
    writeUserSettings(db, { route: undefined, sidebarCompact: true });

    expect(storedRows()).toStrictEqual([
      { key: 'sidebarCompact', value: 'true' },
    ]);
  });

  it.each([
    { case: 'route', failing: 'route' },
    { case: 'sidebarCompact', failing: 'sidebarCompact' },
  ])(
    'leaves the table unchanged when writing $case fails part-way, and leaves no transaction open',
    ({ failing }) => {
      store(STORED);
      // An invented failure on one key, whichever order the keys are written
      // in: the other key's change must be rolled back with it.
      db.exec(`
        CREATE TRIGGER invented_insert_failure BEFORE INSERT ON settings
        WHEN NEW.key = '${failing}'
        BEGIN SELECT RAISE(ABORT, 'invented write failure'); END;
        CREATE TRIGGER invented_update_failure BEFORE UPDATE ON settings
        WHEN NEW.key = '${failing}'
        BEGIN SELECT RAISE(ABORT, 'invented write failure'); END;
      `);

      expect(() => {
        writeUserSettings(db, { route: IMPORT_ROUTE, sidebarCompact: true });
      }).toThrow(/invented write failure/);
      expect(storedRows()).toStrictEqual(STORED_ROWS);
      expect(db.isTransaction).toBe(false);
    },
  );

  it('throws the original error when SQLite has already rolled back, and leaves the table unchanged', () => {
    store(STORED);
    // Fires once both User settings are written, whichever order they are
    // written in: neither change may stay.
    db.exec(`
      CREATE TRIGGER invented_rollback AFTER UPDATE ON settings
      WHEN (SELECT count(*) FROM settings
            WHERE (key = 'route' AND value = '${JSON.stringify(IMPORT_ROUTE)}')
               OR (key = 'sidebarCompact' AND value = 'true')) = 2
      BEGIN SELECT RAISE(ROLLBACK, 'invented settings rollback'); END;
    `);

    expect(() => {
      writeUserSettings(db, { route: IMPORT_ROUTE, sidebarCompact: true });
    }).toThrow('invented settings rollback');
    expect(storedRows()).toStrictEqual(STORED_ROWS);
    expect(db.isTransaction).toBe(false);
  });

  it.each([
    { case: 'a route', request: { route: ACCOUNT_ROUTE } },
    { case: 'sidebarCompact true', request: { sidebarCompact: true } },
    { case: 'sidebarCompact false', request: { sidebarCompact: false } },
    {
      case: 'both User settings',
      request: { route: IMPORT_ROUTE, sidebarCompact: true },
    },
  ])('writes $case so that readUserSettings reads it back', ({ request }) => {
    writeUserSettings(db, request);

    expect(readUserSettings(db)).toStrictEqual(request);
  });

  it('writes keys one at a time so that readUserSettings reads them back together', () => {
    writeUserSettings(db, { route: ACCOUNT_ROUTE });
    writeUserSettings(db, { sidebarCompact: true });
    writeUserSettings(db, { sidebarCompact: undefined });

    expect(readUserSettings(db)).toStrictEqual({
      route: ACCOUNT_ROUTE,
      sidebarCompact: true,
    });
  });
});

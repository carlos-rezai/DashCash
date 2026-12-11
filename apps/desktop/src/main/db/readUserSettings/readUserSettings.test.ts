import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { migrateDatabase } from '../migrateDatabase/migrateDatabase.ts';
import { MIGRATIONS } from '../migrations/migrations.ts';
import { readUserSettings } from './readUserSettings.ts';

// Reading the User settings (08 design log Q34–Q37, A4) from an in-memory
// Database with the committed Migrations: a row enters the result only when
// its key is route or sidebarCompact and its value parses as JSON and passes
// that key's guard; every other row is left out, as if unset.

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

function storeBlob(key: string, text: string): void {
  db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)').run(
    key,
    new TextEncoder().encode(text),
  );
}

const IMPORT_ROUTE = { page: 'import', accountId: '' };
const ACCOUNT_ROUTE = { page: 'accounts', accountId: 'acc-invented-7' };

describe('readUserSettings', () => {
  it('reads an empty settings table as {}', () => {
    expect(readUserSettings(db)).toStrictEqual({});
  });

  it.each([
    { case: 'with no account', route: IMPORT_ROUTE },
    { case: 'with an account', route: ACCOUNT_ROUTE },
  ])('reads a valid route row $case', ({ route }) => {
    store({ route: JSON.stringify(route) });

    expect(readUserSettings(db)).toStrictEqual({ route });
  });

  it.each([true, false])(
    'reads a valid sidebarCompact row holding %s',
    (sidebarCompact) => {
      store({ sidebarCompact: JSON.stringify(sidebarCompact) });

      expect(readUserSettings(db)).toStrictEqual({ sidebarCompact });
    },
  );

  it('reads both User settings together', () => {
    store({
      route: JSON.stringify(ACCOUNT_ROUTE),
      sidebarCompact: 'true',
    });

    expect(readUserSettings(db)).toStrictEqual({
      route: ACCOUNT_ROUTE,
      sidebarCompact: true,
    });
  });

  it.each([
    { case: 'a wrong Page id', value: '{"page":"home","accountId":""}' },
    {
      case: 'an extra key',
      value: '{"page":"import","accountId":"","invented":1}',
    },
    { case: 'no accountId', value: '{"page":"import"}' },
    { case: 'a numeric accountId', value: '{"page":"accounts","accountId":7}' },
    { case: 'a string', value: '"import"' },
    { case: 'null', value: 'null' },
    { case: 'an array', value: '["import",""]' },
    { case: 'a boolean', value: 'true' },
  ])('leaves out a route row failing its guard: $case', ({ value }) => {
    store({ route: value, sidebarCompact: 'false' });

    expect(readUserSettings(db)).toStrictEqual({ sidebarCompact: false });
  });

  it.each([
    { case: 'a string', value: '"true"' },
    { case: 'a number', value: '1' },
    { case: 'null', value: 'null' },
    { case: 'an object', value: '{"sidebarCompact":true}' },
  ])(
    'leaves out a sidebarCompact row failing its guard: $case',
    ({ value }) => {
      store({ sidebarCompact: value, route: JSON.stringify(IMPORT_ROUTE) });

      expect(readUserSettings(db)).toStrictEqual({ route: IMPORT_ROUTE });
    },
  );

  it.each([
    { case: 'text', value: 'invented, no JSON' },
    { case: 'cut-off JSON', value: '{"page":"import","accountId":' },
    { case: 'an empty value', value: '' },
    { case: 'a JavaScript literal', value: "{page:'import',accountId:''}" },
  ])(
    'leaves out route and sidebarCompact rows that are no JSON: $case',
    ({ value }) => {
      store({ route: value, sidebarCompact: value });

      expect(readUserSettings(db)).toStrictEqual({});
    },
  );

  it('leaves out a sidebarCompact row that is no JSON and keeps a valid route', () => {
    store({ sidebarCompact: 'yes', route: JSON.stringify(ACCOUNT_ROUTE) });

    expect(readUserSettings(db)).toStrictEqual({ route: ACCOUNT_ROUTE });
  });

  it.each([
    { case: 'an invented setting', key: 'theme' },
    { case: 'route in other case', key: 'Route' },
    { case: 'sidebarCompact in snake case', key: 'sidebar_compact' },
    { case: 'a key with a space', key: 'route ' },
    { case: 'a name on Object.prototype', key: 'toString' },
    { case: 'the prototype key', key: '__proto__' },
  ])('leaves out a row with an unknown key: $case', ({ key }) => {
    store({ [key]: 'true', sidebarCompact: 'true' });

    const settings = readUserSettings(db);

    expect(settings).toStrictEqual({ sidebarCompact: true });
    expect(Object.getPrototypeOf(settings)).toBe(Object.prototype);
  });

  // A BLOB keeps its type in a TEXT column, and its bytes are never decoded: a
  // value of another SQLite type counts as unset, even when its bytes are JSON
  // that would pass the key's guard.
  it('leaves out a sidebarCompact row stored as a BLOB and keeps a valid route', () => {
    storeBlob('sidebarCompact', 'true');
    store({ route: JSON.stringify(ACCOUNT_ROUTE) });

    expect(readUserSettings(db)).toStrictEqual({ route: ACCOUNT_ROUTE });
  });

  it('leaves out a route row stored as a BLOB and keeps a valid sidebarCompact', () => {
    storeBlob('route', JSON.stringify(ACCOUNT_ROUTE));
    store({ sidebarCompact: 'true' });

    expect(readUserSettings(db)).toStrictEqual({ sidebarCompact: true });
  });

  it('leaves out an unknown key that holds a valid route', () => {
    store({ lastRoute: JSON.stringify(IMPORT_ROUTE) });

    expect(readUserSettings(db)).toStrictEqual({});
  });
});

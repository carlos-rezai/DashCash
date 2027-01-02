import type { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { openDatabase } from '../openDatabase/openDatabase.ts';
import { MIGRATIONS } from '../migrations/migrations.ts';
import { storeAccount } from '../test-support/accountRows/accountRows.ts';
import {
  BANK_PROFILE_ROW,
  storeBankProfile,
  storeLastAccount,
} from '../test-support/importRows/importRows.ts';
import { detectImport } from './detectImport.ts';

// The Bank detection of a file, before an account is known, from an in-memory
// Database with the committed Migrations. Every line is invented. Each detection
// runs with writes refused, since it writes nothing.

const toRequest = (...lines: string[]) => ({
  file: {
    name: 'invented-october.csv',
    content: new TextEncoder().encode(lines.join('\r\n')),
  },
});

// A file of the bank whose Bank profile beforeEach stores.
const GIRO_REQUEST = toRequest(
  'Datum;Empfänger;Verwendungszweck;Betrag;Saldo',
  '24.10.2026;Nordwind Markt;Einkauf Filiale 12;-86,40;913,60',
);

let db: DatabaseSync;

function detect(request: unknown) {
  db.exec('PRAGMA query_only = ON');
  return detectImport(db, request);
}

beforeEach(() => {
  db = openDatabase(':memory:', MIGRATIONS);
  storeAccount(db, 'acc-invented-a', 'Invented Giro');
  storeBankProfile(
    db,
    BANK_PROFILE_ROW.id,
    BANK_PROFILE_ROW.name,
    BANK_PROFILE_ROW.columns,
    BANK_PROFILE_ROW.mapping,
  );
});

afterEach(() => {
  db.close();
});

describe('detectImport', () => {
  it("names a known bank's profile and the account of its last Import", () => {
    storeAccount(db, 'acc-invented-b', 'Invented Savings', 'savings');
    storeLastAccount(db, BANK_PROFILE_ROW.id, 'acc-invented-b');

    expect(detect(GIRO_REQUEST)).toStrictEqual({
      profileName: 'Invented Giro',
      accountId: 'acc-invented-b',
    });
  });

  it('gives no account for a known bank without a last account', () => {
    expect(detect(GIRO_REQUEST)).toStrictEqual({
      profileName: 'Invented Giro',
      accountId: null,
    });
  });

  it('gives no account once the last account is deleted', () => {
    storeLastAccount(db, BANK_PROFILE_ROW.id, 'acc-invented-a');
    db.prepare('DELETE FROM accounts WHERE id = ?').run('acc-invented-a');

    expect(detect(GIRO_REQUEST)).toStrictEqual({
      profileName: 'Invented Giro',
      accountId: null,
    });
  });

  it('gives neither for a New bank format', () => {
    storeLastAccount(db, BANK_PROFILE_ROW.id, 'acc-invented-a');

    expect(
      detect(toRequest('Datum;Text;Betrag', '24.10.2026;Einkauf;-86,40')),
    ).toStrictEqual({ profileName: null, accountId: null });
  });

  it('is null for a file that is no CSV', () => {
    expect(detect(toRequest('Invented notes, no table.'))).toBeNull();
  });

  it.each([
    ['is no object', null],
    ['has no file', {}],
    ['has a file without a name', { file: { ...GIRO_REQUEST.file, name: '' } }],
  ])('refuses a request that %s', (_, request) => {
    expect(() => detect(request)).toThrow(
      'Refused a Bank detection: a malformed request',
    );
  });
});

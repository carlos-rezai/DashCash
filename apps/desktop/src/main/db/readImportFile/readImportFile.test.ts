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
import { readImportFile } from './readImportFile.ts';

// A file's table, its Bank profile and that profile's last account, read from its
// bytes and an in-memory Database with the committed Migrations. Every line is
// invented.

const toText = (...lines: string[]) => lines.join('\r\n');

const toUtf8 = (text: string) => new TextEncoder().encode(text);

// Latin-1 and Windows-1252 share the bytes of every umlaut.
const toWindows1252 = (text: string) =>
  Uint8Array.from(Buffer.from(text, 'latin1'));

// The Header row of the profile beforeEach stores.
const HEADER = 'Datum;Empfänger;Verwendungszweck;Betrag;Saldo';
const ROW = '24.10.2026;Nordwind Markt;Einkauf Filiale 12;-86,40;913,60';

// Another bank's, whose first column is the same.
const OTHER_COLUMNS = '["Datum","Text","Betrag"]';

const MALFORMED = 'A stored bank profile is malformed';

let db: DatabaseSync;

// SQLite checks no value, so a test can store a profile the app would refuse.
function storeOtherProfile(columns: string, mapping: string) {
  storeBankProfile(db, 'profile-invented-x', 'Invented X', columns, mapping);
}

beforeEach(() => {
  db = openDatabase(':memory:', MIGRATIONS);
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

describe('readImportFile', () => {
  it('gives the table of a known bank and its Bank profile, among others', () => {
    storeOtherProfile(
      OTHER_COLUMNS,
      '{"date":0,"amount":2,"merchant":1,"purpose":null,"balance":null}',
    );

    expect(
      readImportFile(db, toWindows1252(toText(HEADER, ROW))),
    ).toStrictEqual({
      table: {
        columns: HEADER.split(';'),
        rows: [ROW.split(';')],
        lineNumbers: [2],
      },
      profile: {
        id: BANK_PROFILE_ROW.id,
        name: BANK_PROFILE_ROW.name,
        mapping: {
          date: 0,
          amount: 3,
          merchant: 1,
          purpose: 2,
          balance: 4,
        },
      },
      lastAccountId: null,
    });
  });

  it("gives the last account of the file's Bank profile, beside it", () => {
    storeAccount(db, 'acc-invented-a', 'Invented Giro');
    storeAccount(db, 'acc-invented-b', 'Invented Savings', 'savings');
    storeOtherProfile(OTHER_COLUMNS, BANK_PROFILE_ROW.mapping);
    storeLastAccount(db, 'profile-invented-x', 'acc-invented-a');
    storeLastAccount(db, BANK_PROFILE_ROW.id, 'acc-invented-b');

    const file = readImportFile(db, toUtf8(toText(HEADER, ROW)));

    expect(file?.lastAccountId).toBe('acc-invented-b');
    expect(Object.keys(file?.profile ?? {})).toStrictEqual([
      'id',
      'name',
      'mapping',
    ]);
  });

  it('gives no Bank profile and no last account for a New bank format', () => {
    const content = toUtf8(
      toText('Datum;Text;Betrag', '24.10.2026;Einkauf;-86,40'),
    );

    expect(readImportFile(db, content)).toMatchObject({
      table: { columns: ['Datum', 'Text', 'Betrag'] },
      profile: null,
      lastAccountId: null,
    });
  });

  it('is null for content that is no CSV', () => {
    expect(readImportFile(db, toUtf8('Invented notes, no table.'))).toBeNull();
  });

  describe('throws for a stored Bank profile', () => {
    it("whose mapping fails its guard, the file's own", () => {
      db.prepare('UPDATE bank_profiles SET mapping = ?').run('{"date":0}');

      expect(() => readImportFile(db, toUtf8(toText(HEADER, ROW)))).toThrow(
        MALFORMED,
      );
    });

    it("whose mapping fails its guard, another bank's", () => {
      storeOtherProfile(OTHER_COLUMNS, '{"date":0}');

      expect(() => readImportFile(db, toUtf8(toText(HEADER, ROW)))).toThrow(
        MALFORMED,
      );
    });

    it("whose last account is no text, the file's own", () => {
      // A TEXT column keeps bytes as they are, and no account has them as its id.
      db.exec('PRAGMA foreign_keys = OFF');
      db.exec("UPDATE bank_profiles SET last_account_id = x'00'");

      expect(() => readImportFile(db, toUtf8(toText(HEADER, ROW)))).toThrow(
        MALFORMED,
      );
    });

    it("whose Header row is no list, another bank's", () => {
      storeOtherProfile('{"0":"Datum"}', BANK_PROFILE_ROW.mapping);

      expect(() => readImportFile(db, toUtf8(toText(HEADER, ROW)))).toThrow(
        MALFORMED,
      );
    });
  });
});

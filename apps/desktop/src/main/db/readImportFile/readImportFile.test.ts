import type { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { openDatabase } from '../openDatabase/openDatabase.ts';
import { MIGRATIONS } from '../migrations/migrations.ts';
import {
  BANK_PROFILE_ROW,
  storeBankProfile,
} from '../test-support/importRows/importRows.ts';
import { readImportFile } from './readImportFile.ts';

// A file's table and its Bank profile, read from its bytes and an in-memory
// Database with the committed Migrations. Every line is invented.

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
    });
  });

  it('gives no Bank profile for a New bank format', () => {
    const content = toUtf8(
      toText('Datum;Text;Betrag', '24.10.2026;Einkauf;-86,40'),
    );

    expect(readImportFile(db, content)).toMatchObject({
      table: { columns: ['Datum', 'Text', 'Betrag'] },
      profile: null,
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

    it("whose Header row is no list, another bank's", () => {
      storeOtherProfile('{"0":"Datum"}', BANK_PROFILE_ROW.mapping);

      expect(() => readImportFile(db, toUtf8(toText(HEADER, ROW)))).toThrow(
        MALFORMED,
      );
    });
  });
});

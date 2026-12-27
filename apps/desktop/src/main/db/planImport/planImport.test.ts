import type { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { ImportRequest } from '@dashcash/contract';
import { toCents } from '@dashcash/domain/money/cents/cents';
import {
  POSTBANK_HEADER,
  RENAULT_BANK_HEADER,
  SPARKASSE_HEADER,
} from '@dashcash/domain/test-support/bankHeaders/bankHeaders';
import { openDatabase } from '../openDatabase/openDatabase.ts';
import { MIGRATIONS } from '../migrations/migrations.ts';
import {
  storeAccount,
  storeCorrection,
} from '../test-support/accountRows/accountRows.ts';
import {
  BANK_PROFILE_ROW,
  storeBankProfile,
  storeImport,
  storeTransaction,
} from '../test-support/importRows/importRows.ts';
import { planImport, type ImportPlan } from './planImport.ts';

// What an Import would do, worked out from its file and the stored Bank
// profiles (19 design log Q6, Q28, P4, corrections C1, C2, C4, C5, C15, E3 and
// E4) in an in-memory Database with the committed Migrations. Only the three
// Header rows are real; every other line is invented. No test here may change
// the Database: afterEach compares every table with what it held.

const toText = (...lines: string[]) => lines.join('\r\n');

const toUtf8 = (text: string) => new TextEncoder().encode(text);

// Latin-1 and Windows-1252 share the bytes of every umlaut.
const toWindows1252 = (text: string) =>
  Uint8Array.from(Buffer.from(text, 'latin1'));

const POSTBANK_COLUMNS = POSTBANK_HEADER.split(';');
const POSTBANK_TEXT = toText(
  'Umsätze Invented Giro',
  'Zeitraum;01.10.2026 - 25.10.2026',
  '',
  POSTBANK_HEADER,
  '24.10.2026;24.10.2026;Kartenzahlung;Bäckerei Morgenrot;Brötchen 0815;;;;;;;-6,80;;;;-6,80;;EUR',
  '01.10.2026;01.10.2026;Gutschrift;Seeblick Verlag;Honorar September;;;;;;;1.250,00;;;;;1.250,00;EUR',
  'Kontostand;25.10.2026;;;1.243,20;EUR',
);

const SPARKASSE_TEXT = toText(
  SPARKASSE_HEADER,
  '"Haushalt";"24.10.26";"24.10.26";"KARTENZAHLUNG";"Einkauf; Filiale 12";"";"";"";"";"";"";"Nordwind Markt";"";"";"-86,40";"EUR";"Umsatz gebucht"',
  '"Haushalt";"01.10.26";"01.10.26";"GUTSCHRIFT";"Honorar September";"";"";"";"";"";"";"Seeblick Verlag";"";"";"1250,00";"EUR";"Umsatz gebucht"',
);

const RENAULT_BANK_TEXT = toText(
  RENAULT_BANK_HEADER,
  'Tagesgeld;;;Renault Bank;24.10.2026;24.10.2026;Gärtnerei Süd;;;Überweisung;Rechnung 4471;-86,40;EUR;913,60;;;;',
  'Tagesgeld;;;Renault Bank;01.10.2026;01.10.2026;Seeblick Verlag;;;Gutschrift;Honorar September;1.000,00;EUR;1.000,00;;;;',
);

// The guess for Postbank's columns, by E3.
const POSTBANK_GUESS = {
  date: 0,
  amount: 11,
  merchant: 3,
  purpose: 4,
  balance: null,
};

// A mapping of Postbank's columns a user stored: "Wert" and "Abweichender
// Empfänger" in place of the guess.
const POSTBANK_PROFILE = {
  id: 'profile-invented-b',
  name: 'Invented Household',
  mapping: { date: 1, amount: 11, merchant: 12, purpose: 4, balance: null },
};

// One that is neither the guess nor the stored one: "Umsatzart" as purpose.
const CHOSEN_MAPPING = {
  date: 1,
  amount: 11,
  merchant: 3,
  purpose: 2,
  balance: null,
};

let db: DatabaseSync;
let held: Record<string, unknown>;

// Every row of every table.
function readTables(): Record<string, unknown> {
  const tables = db
    .prepare("SELECT name FROM sqlite_schema WHERE type = 'table'")
    .all()
    .map(({ name }) => name as string);
  return Object.fromEntries(
    tables.map((table) => [
      table,
      db.prepare(`SELECT * FROM "${table}"`).all(),
    ]),
  );
}

// Plans the Import of this content, after noting what the Database holds.
function plan(content: Uint8Array, request: Partial<ImportRequest> = {}) {
  held = readTables();
  return planImport(db, {
    accountId: 'acc-invented-a',
    file: { name: 'invented-october.csv', content },
    mapping: null,
    keptDuplicates: [],
    today: '2026-10-26',
    ...request,
  });
}

function storePostbankProfile(mapping: object = POSTBANK_PROFILE.mapping) {
  storeBankProfile(
    db,
    POSTBANK_PROFILE.id,
    POSTBANK_PROFILE.name,
    JSON.stringify(POSTBANK_COLUMNS),
    JSON.stringify(mapping),
  );
}

// An account with a row in each table that belongs to it, and the Bank profile
// of an invented bank, whose Header row is
// Datum;Empfänger;Verwendungszweck;Betrag;Saldo.
beforeEach(() => {
  db = openDatabase(':memory:', MIGRATIONS);
  storeAccount(db, 'acc-invented-a', 'Invented A');
  storeCorrection(db, 'acc-invented-a', '2026-10-05', toCents(1_000));
  storeImport(db, 'import-invented-a', 'acc-invented-a');
  storeTransaction(
    db,
    'transaction-invented-a',
    'acc-invented-a',
    'import-invented-a',
    '2026-10-24',
    toCents(-680),
    'Bäckerei Morgenrot',
    'Brötchen 0815',
  );
  storeBankProfile(
    db,
    BANK_PROFILE_ROW.id,
    BANK_PROFILE_ROW.name,
    BANK_PROFILE_ROW.columns,
    BANK_PROFILE_ROW.mapping,
  );
});

afterEach(() => {
  try {
    expect(readTables()).toStrictEqual(held);
  } finally {
    db.close();
  }
});

describe('planImport', () => {
  describe('reads the columns and the first row, and guesses the mapping, of an export by', () => {
    it('Postbank, in Windows-1252 and below a preamble', () => {
      expect(plan(toWindows1252(POSTBANK_TEXT))).toMatchObject({
        columns: POSTBANK_COLUMNS,
        firstRow: [
          ...['24.10.2026', '24.10.2026', 'Kartenzahlung'],
          ...['Bäckerei Morgenrot', 'Brötchen 0815', '', '', '', '', '', ''],
          ...['-6,80', '', '', '', '-6,80', '', 'EUR'],
        ],
        profile: null,
        mapping: POSTBANK_GUESS,
      });
    });

    it('the Sparkasse, in quotes', () => {
      expect(plan(toUtf8(SPARKASSE_TEXT))).toMatchObject({
        columns: [
          ...['Auftragskonto', 'Buchungstag', 'Valutadatum', 'Buchungstext'],
          ...['Verwendungszweck', 'Glaeubiger ID', 'Mandatsreferenz'],
          ...['Kundenreferenz (End-to-End)', 'Sammlerreferenz'],
          ...['Lastschrift Ursprungsbetrag', 'Auslagenersatz Ruecklastschrift'],
          ...['Beguenstigter/Zahlungspflichtiger', 'Kontonummer/IBAN'],
          ...['BIC (SWIFT-Code)', 'Betrag', 'Waehrung', 'Info'],
        ],
        firstRow: [
          ...['Haushalt', '24.10.26', '24.10.26', 'KARTENZAHLUNG'],
          ...['Einkauf; Filiale 12', '', '', '', '', '', '', 'Nordwind Markt'],
          ...['', '', '-86,40', 'EUR', 'Umsatz gebucht'],
        ],
        profile: null,
        mapping: {
          date: 1,
          amount: 14,
          merchant: 11,
          purpose: 4,
          balance: null,
        },
      });
    });

    it('Renault Bank, in UTF-8 with a byte-order mark', () => {
      expect(plan(toUtf8(`\uFEFF${RENAULT_BANK_TEXT}`))).toMatchObject({
        columns: RENAULT_BANK_HEADER.split(';'),
        firstRow: [
          ...['Tagesgeld', '', '', 'Renault Bank', '24.10.2026', '24.10.2026'],
          ...['Gärtnerei Süd', '', '', 'Überweisung', 'Rechnung 4471'],
          ...['-86,40', 'EUR', '913,60', '', '', '', ''],
        ],
        profile: null,
        mapping: { date: 4, amount: 11, merchant: 6, purpose: 10, balance: 13 },
      });
    });
  });

  describe('finds the Bank profile of a known bank', () => {
    it('with its id, name and mapping, among others, and holds nothing else', () => {
      storePostbankProfile();
      storeBankProfile(
        db,
        'profile-invented-c',
        'Invented Savings',
        '["Datum","Text","Betrag"]',
        '{"date":0,"amount":2,"merchant":1,"purpose":null,"balance":null}',
      );
      const expected: ImportPlan = {
        columns: POSTBANK_COLUMNS,
        firstRow: [
          ...['24.10.2026', '24.10.2026', 'Kartenzahlung'],
          ...['Bäckerei Morgenrot', 'Brötchen 0815', '', '', '', '', '', ''],
          ...['-6,80', '', '', '', '-6,80', '', 'EUR'],
        ],
        profile: POSTBANK_PROFILE,
        mapping: POSTBANK_PROFILE.mapping,
      };

      expect(plan(toWindows1252(POSTBANK_TEXT))).toStrictEqual(expected);
    });

    it('in the other encoding too', () => {
      storePostbankProfile();

      expect(plan(toUtf8(POSTBANK_TEXT))).toMatchObject({
        profile: POSTBANK_PROFILE,
        mapping: POSTBANK_PROFILE.mapping,
      });
    });
  });

  describe('takes for a New bank format, next to the profile of Datum;Empfänger;Verwendungszweck;Betrag;Saldo,', () => {
    it('the same columns in another order, with a guess of its own', () => {
      const content = toUtf8(
        toText(
          'Datum;Verwendungszweck;Empfänger;Betrag;Saldo',
          '24.10.2026;Einkauf Filiale 12;Nordwind Markt;-86,40;913,60',
        ),
      );

      expect(plan(content)).toMatchObject({
        profile: null,
        mapping: { date: 0, amount: 3, merchant: 2, purpose: 1, balance: 4 },
      });
    });

    it.each([
      {
        difference: 'one column more',
        header: 'Datum;Empfänger;Verwendungszweck;Betrag;Saldo;Info',
        row: '24.10.2026;Nordwind Markt;Einkauf Filiale 12;-86,40;913,60;',
      },
      {
        difference: 'one column less',
        header: 'Datum;Empfänger;Verwendungszweck;Betrag',
        row: '24.10.2026;Nordwind Markt;Einkauf Filiale 12;-86,40',
      },
    ])('$difference', ({ header, row }) => {
      expect(plan(toUtf8(toText(header, row)))).toMatchObject({
        profile: null,
      });
    });
  });

  describe('uses the mapping of the request', () => {
    it('over the guess', () => {
      expect(
        plan(toWindows1252(POSTBANK_TEXT), { mapping: CHOSEN_MAPPING }),
      ).toMatchObject({ profile: null, mapping: CHOSEN_MAPPING });
    });

    it("over the profile's, which the profile keeps", () => {
      storePostbankProfile();

      expect(
        plan(toWindows1252(POSTBANK_TEXT), { mapping: CHOSEN_MAPPING }),
      ).toMatchObject({ profile: POSTBANK_PROFILE, mapping: CHOSEN_MAPPING });
    });

    it('without an amount, and with another field on "Soll"', () => {
      const mapping = { ...CHOSEN_MAPPING, amount: null, balance: 15 };

      expect(plan(toWindows1252(POSTBANK_TEXT), { mapping })).toMatchObject({
        mapping,
      });
    });
  });

  it('is null for content that is no CSV', () => {
    expect(plan(toUtf8('Invented notes, no table.'))).toBeNull();
  });

  it('throws for an account that does not exist', () => {
    expect(() =>
      plan(toWindows1252(POSTBANK_TEXT), { accountId: 'acc-invented-x' }),
    ).toThrow('no such account');
  });

  describe('throws for an amount on', () => {
    const COLUMNS = [
      { column: 'Soll', amount: 15 },
      { column: 'Haben', amount: 16 },
    ];

    it.each(COLUMNS)('"$column" in the request', ({ amount }) => {
      const mapping = { ...POSTBANK_GUESS, amount };

      expect(() => plan(toWindows1252(POSTBANK_TEXT), { mapping })).toThrow(
        /amount/i,
      );
    });

    it.each(COLUMNS)('"$column" in the Bank profile', ({ amount }) => {
      storePostbankProfile({ ...POSTBANK_PROFILE.mapping, amount });

      expect(() => plan(toWindows1252(POSTBANK_TEXT))).toThrow(/amount/i);
    });
  });

  // SQLite checks no value, so the rows are written around the types.
  describe('throws for a stored Bank profile', () => {
    const MALFORMED = 'A stored bank profile is malformed';

    it.each([
      { columns: '{"0":"Datum","1":"Betrag"}', why: 'no list' },
      { columns: '["Datum",3]', why: 'a list with a number' },
    ])('whose Header row is $why', ({ columns }) => {
      storeBankProfile(
        db,
        'profile-invented-x',
        'Invented X',
        columns,
        BANK_PROFILE_ROW.mapping,
      );

      expect(() => plan(toWindows1252(POSTBANK_TEXT))).toThrow(MALFORMED);
    });

    it("whose mapping fails its guard, the file's own", () => {
      storePostbankProfile({ ...POSTBANK_PROFILE.mapping, amount: '11' });

      expect(() => plan(toWindows1252(POSTBANK_TEXT))).toThrow(MALFORMED);
    });

    it("whose mapping fails its guard, another bank's", () => {
      storeBankProfile(
        db,
        'profile-invented-x',
        'Invented X',
        '["Datum","Text","Betrag"]',
        '{"date":0,"amount":2,"merchant":1,"purpose":null}',
      );

      expect(() => plan(toWindows1252(POSTBANK_TEXT))).toThrow(MALFORMED);
    });
  });
});

import type { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { ImportRequest } from '@dashcash/contract';
import { toCents, type Cents } from '@dashcash/domain/money/cents/cents';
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

// What an Import would do, worked out from its file, the stored Bank profiles and
// the account's Transactions (19 design log Q6, Q14 to Q19, Q21, Q28, P4,
// corrections C1 to C6, C13 to C15, C17 and C18, E2 to E5 and E7) in an in-memory
// Database with the committed Migrations. Only the three Header rows are real;
// every other line is invented. No test here may change the Database: afterEach
// compares every table with what it held.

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

// A file of the invented bank whose Bank profile beforeEach stores. The first of
// these lines is line 4 of the file.
const toGiroFile = (...lines: string[]) =>
  toUtf8(
    toText(
      'Umsätze Invented Giro',
      '',
      'Datum;Empfänger;Verwendungszweck;Betrag;Saldo',
      ...lines,
    ),
  );

const planGiro = (...lines: string[]) => plan(toGiroFile(...lines));

const MARKET = '24.10.2026;Nordwind Markt;Einkauf Filiale 12;-86,40;913,60';
const FEE = '28.09.2026;Seeblick Verlag;Honorar September;1.000,00;1.000,00';
const GARDEN = '20.10.2026;Gärtnerei Süd;Pflanzen;-35,20;';
const TRAVEL = '05.10.2026;Möwe Reisen;Fahrkarte;-49,00;';
// Two Unreadable rows: a day September lacks, and a row cut short in its day.
const NO_DAY = '31.09.2026;Möwe Versand;Abo;-9,90;';
const CUT_SHORT = '27.09';

const PENDING_MARK = 'Umsatz vorgemerkt';

const toSparkasseRow = ({
  day,
  merchant = 'Nordwind Markt',
  currency = 'EUR',
  info = 'Umsatz gebucht',
}: {
  day: string;
  merchant?: string;
  currency?: string;
  info?: string;
}) =>
  `"Haushalt";"${day}";"${day}";"KARTENZAHLUNG";"Einkauf";"";"";"";"";"";"";"${merchant}";"";"";"-86,40";"${currency}";"${info}"`;

function storePostbankProfile(mapping: object = POSTBANK_PROFILE.mapping) {
  storeBankProfile(
    db,
    POSTBANK_PROFILE.id,
    POSTBANK_PROFILE.name,
    JSON.stringify(POSTBANK_COLUMNS),
    JSON.stringify(mapping),
  );
}

// Stores a Transaction whose Import is gone.
function storeBooked(
  id: string,
  day: string,
  cents: Cents,
  merchant: string,
  purpose: string,
  accountId = 'acc-invented-a',
) {
  storeTransaction(
    db,
    `transaction-invented-${id}`,
    accountId,
    null,
    day,
    cents,
    merchant,
    purpose,
  );
}

// The Transactions of the rows MARKET and FEE.
function storeMarket(accountId?: string) {
  storeBooked(
    'market',
    '2026-10-24',
    toCents(-8640),
    'Nordwind Markt',
    'Einkauf Filiale 12',
    accountId,
  );
}

function storeFee(accountId?: string) {
  storeBooked(
    'fee',
    '2026-09-28',
    toCents(100_000),
    'Seeblick Verlag',
    'Honorar September',
    accountId,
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
        rows: [
          {
            day: '2026-10-24',
            cents: toCents(-680),
            merchant: '',
            purpose: 'Brötchen 0815',
            place: 0,
            balanceText: '',
          },
          {
            day: '2026-10-01',
            cents: toCents(125_000),
            merchant: '',
            purpose: 'Honorar September',
            place: 1,
            balanceText: '',
          },
        ],
        rowCount: 2,
        unreadableLines: [],
        pendingCount: 0,
        period: { from: '2026-10-01', to: '2026-10-24' },
        duplicates: [],
        newRows: [
          {
            day: '2026-10-24',
            cents: toCents(-680),
            merchant: '',
            purpose: 'Brötchen 0815',
            place: 0,
            balanceText: '',
          },
          {
            day: '2026-10-01',
            cents: toCents(125_000),
            merchant: '',
            purpose: 'Honorar September',
            place: 1,
            balanceText: '',
          },
        ],
        skippedCount: 0,
        totalSpending: toCents(-680),
        balanceCheck: null,
        // The stored Transaction of −6,80 € is no Duplicate of the first row,
        // whose merchant is empty.
        months: {
          current: { spending: toCents(1_360), income: toCents(125_000) },
          previous: { spending: toCents(0), income: toCents(0) },
        },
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

  describe('gives the rows', () => {
    it('that are readable, in file order, and names the others by their lines', () => {
      expect(planGiro(MARKET, NO_DAY, FEE, CUT_SHORT)).toMatchObject({
        rows: [
          {
            day: '2026-10-24',
            cents: -8640,
            merchant: 'Nordwind Markt',
            purpose: 'Einkauf Filiale 12',
            place: 0,
            balanceText: '913,60',
          },
          {
            day: '2026-09-28',
            cents: 100_000,
            merchant: 'Seeblick Verlag',
            purpose: 'Honorar September',
            place: 2,
            balanceText: '1.000,00',
          },
        ],
        rowCount: 4,
        unreadableLines: [5, 7],
        pendingCount: 0,
      });
    });

    it('with the Duplicates among them', () => {
      storeMarket();
      storeFee();

      expect(planGiro(MARKET, GARDEN, FEE)).toMatchObject({
        rows: [{ place: 0 }, { place: 1 }, { place: 2 }],
        duplicates: [{ place: 0 }, { place: 2 }],
      });
    });

    it('without a line "Kontostand", in no field', () => {
      const closingLine = 'Kontostand;31.10.2026;;913,60;EUR';

      expect(planGiro(MARKET, CUT_SHORT, closingLine)).toMatchObject({
        rows: [{ place: 0 }],
        rowCount: 2,
        unreadableLines: [5],
        pendingCount: 0,
        period: { from: '2026-10-24', to: '2026-10-24' },
      });
    });

    it("by the mapping of the request, not the profile's", () => {
      storePostbankProfile();

      expect(
        plan(toWindows1252(POSTBANK_TEXT), { mapping: CHOSEN_MAPPING }),
      ).toMatchObject({
        rows: [
          { merchant: 'Bäckerei Morgenrot', purpose: 'Kartenzahlung' },
          { merchant: 'Seeblick Verlag', purpose: 'Gutschrift' },
        ],
      });
    });
  });

  describe('leaves out and counts the Pending rows', () => {
    // On the lines 2 to 5; the first is the newest, the third has no real day.
    const TEXT = toText(
      SPARKASSE_HEADER,
      toSparkasseRow({ day: '26.10.26', info: PENDING_MARK }),
      toSparkasseRow({ day: '24.10.26', merchant: 'Nordwind Markt' }),
      toSparkasseRow({ day: '31.09.26', info: PENDING_MARK }),
      toSparkasseRow({ day: '01.10.26', merchant: 'Seeblick Verlag' }),
    );

    it('of the Sparkasse, their days not in the period', () => {
      expect(plan(toUtf8(TEXT))).toMatchObject({
        rows: [
          { place: 0, day: '2026-10-24', merchant: 'Nordwind Markt' },
          { place: 1, day: '2026-10-01', merchant: 'Seeblick Verlag' },
        ],
        rowCount: 4,
        unreadableLines: [],
        pendingCount: 2,
        period: { from: '2026-10-01', to: '2026-10-24' },
      });
    });

    it('the same with a mapping that takes the merchant from "Info"', () => {
      const mapping = {
        date: 2,
        amount: 14,
        merchant: 16,
        purpose: 3,
        balance: null,
      };

      expect(plan(toUtf8(TEXT), { mapping })).toMatchObject({
        rows: [
          { place: 0, merchant: 'Umsatz gebucht' },
          { place: 1, merchant: 'Umsatz gebucht' },
        ],
        rowCount: 4,
        unreadableLines: [],
        pendingCount: 2,
      });
    });

    it('the same with a mapping without an amount', () => {
      const mapping = {
        date: 1,
        amount: null,
        merchant: 11,
        purpose: 4,
        balance: null,
      };

      expect(plan(toUtf8(TEXT), { mapping })).toMatchObject({
        rows: [],
        rowCount: 4,
        unreadableLines: [3, 5],
        pendingCount: 2,
        period: null,
      });
    });

    it('when every row is one', () => {
      const text = toText(
        SPARKASSE_HEADER,
        toSparkasseRow({ day: '26.10.26', info: PENDING_MARK }),
        toSparkasseRow({ day: '25.10.26', info: PENDING_MARK }),
      );

      expect(plan(toUtf8(text))).toMatchObject({
        rows: [],
        rowCount: 2,
        unreadableLines: [],
        pendingCount: 2,
        period: null,
      });
    });

    it('also one with a filled cell beyond the columns and no currency code', () => {
      const pendingRow = toSparkasseRow({
        day: '26.10.26',
        currency: '-86,40',
        info: PENDING_MARK,
      });
      const text = toText(
        SPARKASSE_HEADER,
        `${pendingRow};"EUR"`,
        toSparkasseRow({ day: '24.10.26' }),
      );

      expect(plan(toUtf8(text))).toMatchObject({
        rows: [{ place: 0, day: '2026-10-24' }],
        rowCount: 2,
        unreadableLines: [],
        pendingCount: 1,
      });
    });
  });

  describe('gives the period', () => {
    const toRow = (day: string) => `${day};Nordwind Markt;Einkauf;-86,40;`;

    it.each([
      {
        case: 'with the newest row first',
        days: ['24.10.2026', '02.10.2026', '28.09.2026'],
      },
      {
        case: 'with the newest row last',
        days: ['28.09.2026', '02.10.2026', '24.10.2026'],
      },
      {
        case: 'unsorted',
        days: ['02.10.2026', '24.10.2026', '28.09.2026', '05.10.2026'],
      },
    ])('of a file $case', ({ days }) => {
      expect(planGiro(...days.map(toRow))).toMatchObject({
        period: { from: '2026-09-28', to: '2026-10-24' },
      });
    });

    it('of one row, from its day to its day', () => {
      expect(planGiro(MARKET)).toMatchObject({
        period: { from: '2026-10-24', to: '2026-10-24' },
      });
    });

    it('without the days of Unreadable rows', () => {
      const noAmount = '25.10.2026;Möwe Versand;Abo;offen;';
      const shifted = '01.09.2026;Möwe Versand;Abo;-9,90;;x';

      expect(planGiro(noAmount, MARKET, FEE, shifted)).toMatchObject({
        period: { from: '2026-09-28', to: '2026-10-24' },
      });
    });

    it('as null when no row is readable', () => {
      expect(planGiro(NO_DAY, CUT_SHORT)).toMatchObject({
        rows: [],
        rowCount: 2,
        period: null,
      });
    });

    it('over all readable rows, the Duplicates included', () => {
      storeMarket();
      storeFee();

      expect(planGiro(MARKET, GARDEN, FEE)).toMatchObject({
        duplicates: [{ place: 0 }, { place: 2 }],
        newRows: [{ place: 1, day: '2026-10-20' }],
        period: { from: '2026-09-28', to: '2026-10-24' },
      });
    });
  });

  describe('tells the Duplicates from the New rows', () => {
    it('in an account with nothing stored, where all are new', () => {
      storeAccount(db, 'acc-invented-b', 'Invented B');

      expect(
        plan(toGiroFile(MARKET, GARDEN), { accountId: 'acc-invented-b' }),
      ).toMatchObject({
        duplicates: [],
        newRows: [{ place: 0 }, { place: 1 }],
        skippedCount: 0,
        totalSpending: -12_160,
      });
    });

    // From row to row the days of the Duplicates rise and those of the New rows
    // fall, and the Transactions are stored in another order than the file's.
    it('of an overlapping file, each in file order', () => {
      storeMarket();
      storeFee();

      expect(planGiro(FEE, GARDEN, MARKET, TRAVEL)).toMatchObject({
        duplicates: [
          {
            day: '2026-09-28',
            cents: 100_000,
            merchant: 'Seeblick Verlag',
            purpose: 'Honorar September',
            place: 0,
            balanceText: '1.000,00',
          },
          {
            day: '2026-10-24',
            cents: -8640,
            merchant: 'Nordwind Markt',
            purpose: 'Einkauf Filiale 12',
            place: 2,
            balanceText: '913,60',
          },
        ],
        newRows: [
          {
            day: '2026-10-20',
            cents: -3520,
            merchant: 'Gärtnerei Süd',
            purpose: 'Pflanzen',
            place: 1,
            balanceText: '',
          },
          {
            day: '2026-10-05',
            cents: -4900,
            merchant: 'Möwe Reisen',
            purpose: 'Fahrkarte',
            place: 3,
            balanceText: '',
          },
        ],
        skippedCount: 2,
        totalSpending: -8420,
      });
    });

    it('of a file of only Duplicates, which brings and spends nothing', () => {
      storeMarket();
      storeFee();

      expect(planGiro(MARKET, FEE)).toMatchObject({
        duplicates: [{ place: 0 }, { place: 1 }],
        newRows: [],
        skippedCount: 2,
        totalSpending: 0,
      });
    });

    it('with the same rows stored in another account, where all are new', () => {
      storeAccount(db, 'acc-invented-b', 'Invented B');
      storeMarket('acc-invented-b');
      storeFee('acc-invented-b');

      expect(planGiro(MARKET, FEE)).toMatchObject({
        duplicates: [],
        newRows: [{ place: 0 }, { place: 1 }],
        skippedCount: 0,
      });
    });
  });

  it('gives a total spending without the income of the New rows', () => {
    expect(planGiro(MARKET, FEE, GARDEN)).toMatchObject({
      newRows: [{ cents: -8640 }, { cents: 100_000 }, { cents: -3520 }],
      totalSpending: -12_160,
    });
  });

  describe('with a Kept duplicate', () => {
    it('brings and spends it, in file order, and still names it as a Duplicate', () => {
      storeMarket();
      storeFee();

      expect(
        plan(toGiroFile(FEE, GARDEN, MARKET, TRAVEL), { keptDuplicates: [2] }),
      ).toMatchObject({
        duplicates: [{ place: 0 }, { place: 2 }],
        newRows: [{ place: 1 }, { place: 2 }, { place: 3 }],
        skippedCount: 1,
        totalSpending: -17_060,
      });
    });

    // Every row of the file is counted exactly once: 2 new, 1 skipped, 1 pending
    // and 1 unreadable.
    it('counts in "Rows in file" once, as every New, skipped, Pending and Unreadable row does', () => {
      const day = '2026-10-24';
      const cents = toCents(-8640);
      storeBooked('sparkasse-a', day, cents, 'Nordwind Markt', 'Einkauf');
      storeBooked('sparkasse-b', day, cents, 'Möwe Versand', 'Einkauf');
      const text = toText(
        SPARKASSE_HEADER,
        toSparkasseRow({ day: '26.10.26', info: PENDING_MARK }),
        toSparkasseRow({ day: '24.10.26', merchant: 'Nordwind Markt' }),
        toSparkasseRow({ day: '24.10.26', merchant: 'Möwe Versand' }),
        toSparkasseRow({ day: '01.10.26', merchant: 'Seeblick Verlag' }),
        toSparkasseRow({ day: '31.09.26' }),
      );

      expect(plan(toUtf8(text), { keptDuplicates: [0] })).toMatchObject({
        duplicates: [{ place: 0 }, { place: 1 }],
        newRows: [{ place: 0 }, { place: 2 }],
        skippedCount: 1,
        pendingCount: 1,
        unreadableLines: [6],
        rowCount: 5,
      });
    });
  });

  describe('throws for a kept place', () => {
    const NO_DUPLICATE = 'Refused an Import: a kept row is no duplicate';

    // The first place names a Duplicate, so that every place has to be checked.
    it.each([
      { what: 'a New row', place: 1 },
      { what: 'an Unreadable row', place: 2 },
      { what: 'no row', place: 3 },
    ])('of $what', ({ place }) => {
      storeMarket();

      expect(() =>
        plan(toGiroFile(MARKET, GARDEN, NO_DAY), {
          keptDuplicates: [0, place],
        }),
      ).toThrow(NO_DUPLICATE);
    });

    it('of a Duplicate in another account', () => {
      storeAccount(db, 'acc-invented-b', 'Invented B');
      storeMarket();

      expect(() =>
        plan(toGiroFile(MARKET), {
          accountId: 'acc-invented-b',
          keptDuplicates: [0],
        }),
      ).toThrow(NO_DUPLICATE);
    });

    it("of a Duplicate by the profile's mapping, not by the request's", () => {
      storeMarket();
      const mapping = {
        date: 0,
        amount: 3,
        merchant: 1,
        purpose: null,
        balance: 4,
      };

      expect(() =>
        plan(toGiroFile(MARKET), { mapping, keptDuplicates: [0] }),
      ).toThrow(NO_DUPLICATE);
    });
  });

  // On 24 October the account holds 1.532,80 € before the file: its Anchor of
  // 1.529,60 €, the correction of 10,00 € and the Transaction of −6,80 €.
  describe('compares the Stated balance with the calculated one', () => {
    it('of a file that agrees, both numbers with the day', () => {
      const row = '24.10.2026;Nordwind Markt;Einkauf;-86,40;1.446,40';

      expect(planGiro(row)).toMatchObject({
        balanceCheck: {
          day: '2026-10-24',
          stated: 144_640,
          calculated: 144_640,
        },
      });
    });

    it('of a file that differs, both numbers with the day', () => {
      expect(planGiro(MARKET)).toMatchObject({
        balanceCheck: {
          day: '2026-10-24',
          stated: 91_360,
          calculated: 144_640,
        },
      });
    });

    it('with every New row after the Anchor day', () => {
      expect(planGiro(MARKET, GARDEN, FEE)).toMatchObject({
        newRows: [{ place: 0 }, { place: 1 }, { place: 2 }],
        balanceCheck: { stated: 91_360, calculated: 141_120 },
      });
    });

    // The newest row, which states the balance, is the Duplicate.
    it('with the Duplicates of an overlapping file not counted twice', () => {
      storeMarket();

      expect(planGiro(MARKET, GARDEN)).toMatchObject({
        skippedCount: 1,
        balanceCheck: {
          day: '2026-10-24',
          stated: 91_360,
          calculated: 141_120,
        },
      });
    });

    it('with a Kept duplicate counted again', () => {
      storeMarket();

      expect(
        plan(toGiroFile(MARKET, GARDEN), { keptDuplicates: [0] }),
      ).toMatchObject({
        skippedCount: 0,
        balanceCheck: {
          day: '2026-10-24',
          stated: 91_360,
          calculated: 132_480,
        },
      });
    });

    // The Import adds a correction of 86,40 € on that day, against its New row.
    it('with a correction on that day, and without a later one', () => {
      storeCorrection(db, 'acc-invented-a', '2026-10-24', toCents(2_000));
      storeCorrection(db, 'acc-invented-a', '2026-10-25', toCents(4_000));

      expect(planGiro(MARKET)).toMatchObject({
        balanceCheck: { stated: 91_360, calculated: 155_280 },
      });
    });

    it('without what is stored for another account', () => {
      storeAccount(db, 'acc-invented-b', 'Invented B');
      storeCorrection(db, 'acc-invented-b', '2026-10-05', toCents(4_000));
      storeBooked(
        'other',
        '2026-10-20',
        toCents(-700),
        'Möwe Versand',
        'Abo',
        'acc-invented-b',
      );

      expect(planGiro(MARKET)).toMatchObject({
        balanceCheck: { stated: 91_360, calculated: 144_640 },
      });
    });

    // Back from the Anchor: only what was booked after 28 September counts.
    it('on a day before the Anchor day', () => {
      storeBooked('later', '2026-10-01', toCents(10_000), 'Möwe Reisen', '');

      expect(planGiro(FEE)).toMatchObject({
        balanceCheck: {
          day: '2026-09-28',
          stated: 100_000,
          calculated: 142_960,
        },
      });
    });

    it('of an overdrawn account, stated with its sign', () => {
      const row = '24.10.2026;Nordwind Markt;Einkauf;-86,40;-50,00';

      expect(planGiro(row)).toMatchObject({
        balanceCheck: { stated: -5_000, calculated: 144_640 },
      });
    });

    // A payment lowers the Restschuld of 1.529,60 €.
    it.each([
      { sign: 'a minus', balance: '-1.434,10' },
      { sign: 'no sign', balance: '1.434,10' },
    ])(
      'of a mortgage, without the sign: the bank states $sign',
      ({ balance }) => {
        storeAccount(db, 'acc-invented-m', 'Invented M', 'mortgage');
        const row = `24.10.2026;Invented Household;Rate;95,50;${balance}`;

        expect(
          plan(toGiroFile(row), { accountId: 'acc-invented-m' }),
        ).toMatchObject({
          balanceCheck: {
            day: '2026-10-24',
            stated: 143_410,
            calculated: 143_410,
          },
        });
      },
    );

    it('of a Renault Bank file, "Saldo nach Buchung" found by the Header row alone', () => {
      expect(plan(toUtf8(RENAULT_BANK_TEXT), { mapping: null })).toMatchObject({
        profile: null,
        balanceCheck: {
          day: '2026-10-24',
          stated: 91_360,
          calculated: 144_640,
        },
      });
    });

    it('of a Renault Bank file of one day, stated by its last booking', () => {
      const text = toText(
        RENAULT_BANK_HEADER,
        'Tagesgeld;;;Renault Bank;24.10.2026;24.10.2026;Seeblick Verlag;;;Gutschrift;Honorar;200,00;EUR;1.000,00;;;;',
        'Tagesgeld;;;Renault Bank;24.10.2026;24.10.2026;Gärtnerei Süd;;;Überweisung;Pflanzen;-50,00;EUR;950,00;;;;',
      );

      expect(plan(toUtf8(text))).toMatchObject({
        balanceCheck: {
          day: '2026-10-24',
          stated: 95_000,
          calculated: 168_280,
        },
      });
    });
  });

  describe('compares no balance', () => {
    it.each([
      {
        file: 'a Postbank file, with a line "Kontostand" below the table',
        text: POSTBANK_TEXT,
      },
      { file: 'a Sparkasse file', text: SPARKASSE_TEXT },
      {
        file: 'a Sparkasse file with a line "Kontostand" below the table',
        text: toText(SPARKASSE_TEXT, '"Kontostand";"24.10.26";"1163,60";"EUR"'),
      },
    ])('of $file', ({ text }) => {
      expect(plan(toUtf8(text))).toMatchObject({
        rows: [{ place: 0 }, { place: 1 }],
        balanceCheck: null,
      });
    });

    it('of a file whose newest row states none', () => {
      expect(planGiro(GARDEN, FEE)).toMatchObject({ balanceCheck: null });
    });

    it('of a file without a readable row', () => {
      expect(planGiro(NO_DAY, CUT_SHORT)).toMatchObject({ balanceCheck: null });
    });
  });

  // October, with the stored spending of 6,80 €, and September.
  describe('sums the month of Today and the one before', () => {
    it('over the stored Transactions and the New rows together', () => {
      storeBooked('refund', '2026-10-02', toCents(20_000), 'Möwe Versand', '');
      storeBooked('abo', '2026-09-20', toCents(-1_500), 'Möwe Versand', 'Abo');
      storeBooked('credit', '2026-09-21', toCents(3_000), 'Möwe Versand', '');

      expect(
        planGiro(
          MARKET,
          '02.10.2026;Seeblick Verlag;Honorar;250,00;',
          FEE,
          '15.09.2026;Möwe Reisen;Fahrkarte;-49,00;',
        ),
      ).toMatchObject({
        months: {
          current: { spending: 9_320, income: 45_000 },
          previous: { spending: 6_400, income: 103_000 },
        },
      });
    });

    it('with a skipped Duplicate counted once', () => {
      storeMarket();
      storeFee();

      expect(planGiro(MARKET, GARDEN, FEE)).toMatchObject({
        skippedCount: 2,
        months: {
          current: { spending: 12_840, income: 0 },
          previous: { spending: 0, income: 100_000 },
        },
      });
    });

    it('with a Kept duplicate counted twice', () => {
      storeMarket();
      storeFee();

      expect(
        plan(toGiroFile(MARKET, GARDEN, FEE), { keptDuplicates: [0, 2] }),
      ).toMatchObject({
        skippedCount: 0,
        months: {
          current: { spending: 21_480, income: 0 },
          previous: { spending: 0, income: 200_000 },
        },
      });
    });

    it("without another account's Transactions", () => {
      storeAccount(db, 'acc-invented-b', 'Invented B');
      storeMarket('acc-invented-b');
      storeFee('acc-invented-b');

      expect(planGiro(GARDEN)).toMatchObject({
        months: {
          current: { spending: 4_200, income: 0 },
          previous: { spending: 0, income: 0 },
        },
      });
    });

    it('over the New rows alone in an account without Transactions', () => {
      storeAccount(db, 'acc-invented-b', 'Invented B');

      expect(
        plan(toGiroFile(MARKET, FEE), { accountId: 'acc-invented-b' }),
      ).toMatchObject({
        months: {
          current: { spending: 8_640, income: 0 },
          previous: { spending: 0, income: 100_000 },
        },
      });
    });

    it('as 0 when nothing was booked in them', () => {
      storeAccount(db, 'acc-invented-b', 'Invented B');

      expect(
        plan(toGiroFile(NO_DAY), { accountId: 'acc-invented-b' }),
      ).toMatchObject({
        months: {
          current: { spending: 0, income: 0 },
          previous: { spending: 0, income: 0 },
        },
      });
    });

    it.each([
      {
        today: '2026-09-30',
        current: { spending: 0, income: 100_000 },
        previous: { spending: 1_500, income: 0 },
      },
      {
        today: '2026-11-01',
        current: { spending: 0, income: 0 },
        previous: { spending: 9_320, income: 0 },
      },
    ])('by a Today of $today', ({ today, current, previous }) => {
      storeBooked('abo', '2026-08-31', toCents(-1_500), 'Möwe Versand', 'Abo');

      expect(plan(toGiroFile(MARKET, FEE), { today })).toMatchObject({
        months: { current, previous },
      });
    });

    // The Balance check turns a mortgage's amounts round, the months never do.
    it("of a mortgage by the bank's signs, a payment as income", () => {
      storeAccount(db, 'acc-invented-m', 'Invented M', 'mortgage');
      const row = '24.10.2026;Invented Household;Rate;95,50;';

      expect(
        plan(toGiroFile(row), { accountId: 'acc-invented-m' }),
      ).toMatchObject({
        months: {
          current: { spending: 0, income: 9_550 },
          previous: { spending: 0, income: 0 },
        },
      });
    });
  });

  describe('with cells beyond the last column', () => {
    it.each([
      { case: 'one empty', beyond: ';' },
      { case: 'several empty', beyond: ';;;' },
      { case: 'a blank one', beyond: ';  ' },
    ])('reads a row as without them: $case', ({ beyond }) => {
      expect(planGiro(MARKET + beyond, FEE)).toMatchObject({
        rows: [
          { place: 0, cents: -8640, balanceText: '913,60' },
          { place: 1, cents: 100_000 },
        ],
        rowCount: 2,
        unreadableLines: [],
      });
    });

    // The day and the amount of each such row can be read.
    it.each([
      { case: 'a filled one', beyond: ';913,60' },
      { case: 'a filled one behind an empty one', beyond: ';;913,60' },
    ])('takes a row for unreadable: $case', ({ beyond }) => {
      const row = `24.10.2026;Nordwind Markt;Einkauf;-86,40;${beyond}`;

      expect(planGiro(MARKET, row, FEE)).toMatchObject({
        rows: [{ place: 0 }, { place: 2, merchant: 'Seeblick Verlag' }],
        rowCount: 3,
        unreadableLines: [5],
      });
    });
  });

  describe('reads the spending of −86,40 € in a Renault Bank file', () => {
    it('never as an income of 4.471,00 €, though its purpose is "Rechnung; 4471"', () => {
      const text = RENAULT_BANK_TEXT.replace('Rechnung 4471', 'Rechnung; 4471');

      expect(plan(toUtf8(text))).toMatchObject({
        rows: [{ place: 1, cents: 100_000 }],
        rowCount: 2,
        unreadableLines: [2],
      });
    });

    it('as it is without that semicolon', () => {
      expect(plan(toUtf8(RENAULT_BANK_TEXT))).toMatchObject({
        rows: [
          { place: 0, cents: -8640, purpose: 'Rechnung 4471' },
          { place: 1, cents: 100_000 },
        ],
        rowCount: 2,
        unreadableLines: [],
      });
    });
  });

  describe('names by its line in the file', () => {
    it('the first and the last row', () => {
      expect(planGiro(NO_DAY, MARKET, CUT_SHORT)).toMatchObject({
        unreadableLines: [4, 6],
      });
    });

    it('a row below a blank line and a line break in quotes', () => {
      const twoLines = '24.10.2026;"Nordwind\r\nMarkt";Einkauf;-86,40;913,60';

      expect(planGiro(twoLines, '', NO_DAY)).toMatchObject({
        unreadableLines: [7],
      });
    });

    it('a row between and one below Pending rows', () => {
      const text = toText(
        SPARKASSE_HEADER,
        toSparkasseRow({ day: '24.10.26' }),
        toSparkasseRow({ day: '24.10.26', info: PENDING_MARK }),
        toSparkasseRow({ day: '31.09.26' }),
        toSparkasseRow({ day: '23.10.26', info: PENDING_MARK }),
        toSparkasseRow({ day: '31.09.26' }),
      );

      expect(plan(toUtf8(text))).toMatchObject({ unreadableLines: [4, 6] });
    });

    it('every row', () => {
      expect(planGiro(NO_DAY, CUT_SHORT, NO_DAY)).toMatchObject({
        rows: [],
        rowCount: 3,
        unreadableLines: [4, 5, 6],
      });
    });

    it('no row when each is readable', () => {
      expect(planGiro(MARKET, FEE)).toMatchObject({ unreadableLines: [] });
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

  // SQLite keeps each value as it is. Both corrections are after the file's day,
  // so that no sum ever meets them.
  describe('throws for a stored Balance correction', () => {
    it.each([
      { why: 'whose day is no real one', day: '2026-10-32', cents: 1_000 },
      { why: 'with a part of a cent', day: '2026-10-25', cents: 1_000.5 },
    ])('$why', ({ day, cents }) => {
      db.prepare(
        "INSERT INTO balance_corrections (account_id, day, cents) VALUES ('acc-invented-a', ?, ?)",
      ).run(day, cents);

      expect(() => planGiro(MARKET)).toThrow(/stored balance correction/i);
    });
  });

  describe('throws for a stored account', () => {
    it.each([
      {
        why: 'whose Anchor day is no real one',
        column: 'anchor_day',
        value: '2026-09-31',
      },
      {
        why: 'whose Anchor day is written another way',
        column: 'anchor_day',
        value: '01.10.2026',
      },
      {
        why: 'whose Anchor has a part of a cent',
        column: 'anchor_cents',
        value: 152_960.5,
      },
      { why: 'of no known type', column: 'type', value: 'invented' },
    ])('$why', ({ column, value }) => {
      db.prepare(
        `UPDATE accounts SET ${column} = ? WHERE id = 'acc-invented-a'`,
      ).run(value);

      expect(() => planGiro(MARKET)).toThrow(/stored account/i);
    });
  });

  // The stored one is no row of the file, and SQLite keeps each value as it is.
  describe('throws for a stored Transaction', () => {
    it.each([
      { why: 'whose day is no real one', column: 'day', value: '2026-09-31' },
      { why: 'with a part of a cent', column: 'cents', value: -680.5 },
      {
        why: 'whose merchant is no text',
        column: 'merchant',
        value: toUtf8('Bäckerei Morgenrot'),
      },
      {
        why: 'whose purpose is no text',
        column: 'purpose',
        value: toUtf8('Brötchen 0815'),
      },
    ])('$why', ({ column, value }) => {
      db.prepare(
        `UPDATE transactions SET ${column} = ? WHERE id = 'transaction-invented-a'`,
      ).run(value);

      expect(() => planGiro(MARKET)).toThrow(
        'A stored transaction is malformed',
      );
    });
  });
});

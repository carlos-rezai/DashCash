import type { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { ImportCommit } from '@dashcash/contract';
import { toCents, type Cents } from '@dashcash/domain/money/cents/cents';
import { SPARKASSE_HEADER } from '@dashcash/domain/test-support/bankHeaders/bankHeaders';
import { createAccount } from '../createAccount/createAccount.ts';
import { listAccounts } from '../listAccounts/listAccounts.ts';
import { openDatabase } from '../openDatabase/openDatabase.ts';
import { MIGRATIONS } from '../migrations/migrations.ts';
import { previewImport } from '../previewImport/previewImport.ts';
import {
  readAccountRows,
  storeAccount,
  storeCorrection,
} from '../test-support/accountRows/accountRows.ts';
import {
  BANK_PROFILE_ROW,
  GROCERY_TRANSACTION_ROW,
  IMPORT_ROW,
  readStoredBankProfiles,
  readStoredImports,
  readStoredLastAccounts,
  readStoredTransactions,
  storeBankProfile,
  storeImport,
  storeTransaction,
  WAGES_TRANSACTION_ROW,
} from '../test-support/importRows/importRows.ts';
import { updateAccount } from '../updateAccount/updateAccount.ts';
import { commitImport } from './commitImport.ts';

// An Import as stored (19 design log Q6, Q8, Q22, I1, corrections C3 and C6, E5
// and E7) in an in-memory Database with the committed Migrations: its row, one
// Transaction per New row, a Kept duplicate too, a Pending row never, the Bank
// profile of its bank (Q28), and the Balance corrections that keep a corrected
// balance (Q20, Q21); or nothing at all. How the New rows are found is tested
// with planImport, and which corrections they need with
// computeImportCorrections. Only the Sparkasse's Header row is real; every
// other line is invented.

const toFile = (name: string, ...lines: string[]) => ({
  name,
  content: new TextEncoder().encode(lines.join('\r\n')),
});

// A file of the invented bank whose Bank profile is stored.
const toGiroFile = (name: string, ...lines: string[]) =>
  toFile(
    name,
    'Umsätze Invented Giro',
    '',
    'Datum;Empfänger;Verwendungszweck;Betrag;Saldo',
    ...lines,
  );

const TRAVEL = '05.10.2026;Möwe Reisen;Fahrkarte;-49,00;';
const MARKET =
  '24.10.2026;  Nordwind   MARKT 12 ;Einkauf  FILIALE 0815 ;-86,40;913,60';
const FEE = '02.10.2026;Seeblick Verlag;Honorar Oktober;1.200,00;';
const GARDEN = '20.10.2026;Gärtnerei Süd;Pflanzen;-35,20;';
// The rows of the two Transactions that are stored before every test.
const GROCERY =
  '24.10.2026;Invented Grocery 12 GmbH;Invented  purchase 0815;-42,10;';
const WAGES =
  '01.10.2026;Invented Employer AG;Invented wages October;2.500,00;';
// An Unreadable row: a day September lacks.
const NO_DAY = '31.09.2026;Möwe Versand;Abo;-9,90;';

// Four New rows, sorted neither by day nor by amount nor by merchant.
const GIRO_COMMIT: ImportCommit = {
  accountId: 'acc-invented-a',
  file: toGiroFile('Invented October.csv', TRAVEL, MARKET, FEE, GARDEN),
  mapping: { date: 0, amount: 3, merchant: 1, purpose: 2, balance: 4 },
  keptDuplicates: [],
  today: '2026-11-03',
};

// The shape crypto.randomUUID() gives: a version 4 UUID in lower case.
const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

let db: DatabaseSync;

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

// What the test's own Imports stored, in creation order: the Transactions after
// the two of beforeEach, without their ids.
const readAdded = () =>
  readStoredTransactions(db)
    .slice(2)
    .map(({ day, cents, merchant, purpose }) => ({
      day,
      cents,
      merchant,
      purpose,
    }));

// Imports the file, and gives how many New rows the Import preview counted right
// before and how many Transactions were stored.
function importAndCount(request: ImportCommit) {
  const newCount = previewImport(db, request)?.newCount;
  const countBefore = readStoredTransactions(db).length;
  commitImport(db, request);
  return {
    newCount,
    stored: readStoredTransactions(db).length - countBefore,
  };
}

// Has the write of a Transaction with GARDEN's merchant fail, for as long as the
// connection lasts.
function refuseGarden(): void {
  db.exec(`
    CREATE TEMP TRIGGER refuse_garden BEFORE INSERT ON transactions
    WHEN NEW.merchant = 'Gärtnerei Süd'
    BEGIN SELECT RAISE(ABORT, 'Invented write failure'); END
  `);
}

// An account with a row in each table that belongs to it, one without, and one
// Bank profile.
beforeEach(() => {
  db = openDatabase(':memory:', MIGRATIONS);
  storeAccount(db, 'acc-invented-b', 'Invented B');
  storeAccount(db, 'acc-invented-a', 'Invented A');
  storeCorrection(db, 'acc-invented-a', '2026-10-05', toCents(1_000));
  storeImport(db, 'import-invented-a', 'acc-invented-a');
  storeTransaction(
    db,
    'transaction-invented-b',
    'acc-invented-a',
    'import-invented-a',
    '2026-10-24',
    toCents(-4_210),
    'Invented Grocery 12 GmbH',
    'Invented  purchase 0815',
  );
  storeTransaction(
    db,
    'transaction-invented-a',
    'acc-invented-a',
    'import-invented-a',
    '2026-10-01',
    toCents(250_000),
    'Invented Employer AG',
    'Invented wages October',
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
  db.close();
});

describe('commitImport', () => {
  it('stores the Import with its account, its file name and Today, after the stored ones', () => {
    commitImport(db, GIRO_COMMIT);

    expect(readStoredImports(db)).toStrictEqual([
      IMPORT_ROW,
      {
        id: expect.stringMatching(UUID) as unknown,
        account_id: 'acc-invented-a',
        file_name: 'Invented October.csv',
        imported_day: '2026-11-03',
      },
    ]);
  });

  it('stores a Transaction of the Import per New row, in file order, the merchant and the purpose with their spaces and capitals', () => {
    commitImport(db, GIRO_COMMIT);

    const stored = {
      id: expect.stringMatching(UUID) as unknown,
      account_id: 'acc-invented-a',
      import_id: readStoredImports(db)[1]?.['id'],
    };
    expect(readStoredTransactions(db)).toStrictEqual([
      GROCERY_TRANSACTION_ROW,
      WAGES_TRANSACTION_ROW,
      {
        ...stored,
        day: '2026-10-05',
        cents: -4_900,
        merchant: 'Möwe Reisen',
        purpose: 'Fahrkarte',
      },
      {
        ...stored,
        day: '2026-10-24',
        cents: -8_640,
        merchant: '  Nordwind   MARKT 12 ',
        purpose: 'Einkauf  FILIALE 0815 ',
      },
      {
        ...stored,
        day: '2026-10-02',
        cents: 120_000,
        merchant: 'Seeblick Verlag',
        purpose: 'Honorar Oktober',
      },
      {
        ...stored,
        day: '2026-10-20',
        cents: -3_520,
        merchant: 'Gärtnerei Süd',
        purpose: 'Pflanzen',
      },
    ]);
  });

  it('gives the Import and each of its Transactions an id of its own', () => {
    commitImport(db, GIRO_COMMIT);

    const ids = [
      ...readStoredImports(db).slice(1),
      ...readStoredTransactions(db).slice(2),
    ].map(({ id }) => id);
    expect(new Set(ids).size).toBe(5);
  });

  it('stores as many Transactions as the Import preview counted New rows right before', () => {
    expect(importAndCount(GIRO_COMMIT)).toStrictEqual({
      newCount: 4,
      stored: 4,
    });
  });

  it('adds an Import and no Transaction for the same file again', () => {
    commitImport(db, GIRO_COMMIT);
    const importsBefore = readStoredImports(db);
    const transactionsBefore = readStoredTransactions(db);

    expect(
      importAndCount({ ...GIRO_COMMIT, today: '2026-11-04' }),
    ).toStrictEqual({ newCount: 0, stored: 0 });

    expect(readStoredImports(db)).toStrictEqual([
      ...importsBefore,
      {
        id: expect.stringMatching(UUID) as unknown,
        account_id: 'acc-invented-a',
        file_name: 'Invented October.csv',
        imported_day: '2026-11-04',
      },
    ]);
    expect(readStoredTransactions(db)).toStrictEqual(transactionsBefore);
  });

  it('adds only the New rows of an overlapping file', () => {
    commitImport(db, GIRO_COMMIT);
    const transactionsBefore = readStoredTransactions(db);

    expect(
      importAndCount({
        ...GIRO_COMMIT,
        file: toGiroFile(
          'Invented November.csv',
          '26.10.2026;Kiosk Birke;Zeitschrift;-4,20;',
          MARKET,
          '25.10.2026;Teehaus Linde;Grüner Tee;-12,50;',
          GARDEN,
        ),
      }),
    ).toStrictEqual({ newCount: 2, stored: 2 });

    expect(readStoredTransactions(db).slice(0, 6)).toStrictEqual(
      transactionsBefore,
    );
    expect(readAdded().slice(4)).toStrictEqual([
      {
        day: '2026-10-26',
        cents: -420,
        merchant: 'Kiosk Birke',
        purpose: 'Zeitschrift',
      },
      {
        day: '2026-10-25',
        cents: -1_250,
        merchant: 'Teehaus Linde',
        purpose: 'Grüner Tee',
      },
    ]);
  });

  describe('with one of two Duplicates kept', () => {
    // At the places 0 to 2: a New row, the Kept duplicate and the other one.
    const KEPT_COMMIT: ImportCommit = {
      ...GIRO_COMMIT,
      file: toGiroFile('Invented October.csv', TRAVEL, GROCERY, WAGES),
      keptDuplicates: [1],
    };

    it('stores the Kept duplicate like a New row, in file order, and not the other', () => {
      expect(importAndCount(KEPT_COMMIT)).toStrictEqual({
        newCount: 2,
        stored: 2,
      });

      expect(readAdded()).toStrictEqual([
        {
          day: '2026-10-05',
          cents: -4_900,
          merchant: 'Möwe Reisen',
          purpose: 'Fahrkarte',
        },
        {
          day: '2026-10-24',
          cents: -4_210,
          merchant: 'Invented Grocery 12 GmbH',
          purpose: 'Invented  purchase 0815',
        },
      ]);
    });

    it('has both as Duplicates when the same file is imported again', () => {
      commitImport(db, KEPT_COMMIT);

      const again = { ...KEPT_COMMIT, keptDuplicates: [] };
      expect(
        previewImport(db, again)?.duplicates.map(({ place }) => place),
      ).toStrictEqual([0, 1, 2]);
      expect(importAndCount(again)).toStrictEqual({ newCount: 0, stored: 0 });
    });
  });

  it('stores a row with an empty merchant and one with an empty purpose, both Duplicates when the same file is planned again', () => {
    const request: ImportCommit = {
      ...GIRO_COMMIT,
      file: toGiroFile(
        'Invented October.csv',
        '24.10.2026;;Kartenzahlung;-5,00;',
        '05.10.2026;Möwe Reisen;;-49,00;',
      ),
    };

    commitImport(db, request);

    expect(readAdded()).toStrictEqual([
      {
        day: '2026-10-24',
        cents: -500,
        merchant: '',
        purpose: 'Kartenzahlung',
      },
      {
        day: '2026-10-05',
        cents: -4_900,
        merchant: 'Möwe Reisen',
        purpose: '',
      },
    ]);
    expect(
      previewImport(db, request)?.duplicates.map(({ place }) => place),
    ).toStrictEqual([0, 1]);
  });

  // The first and the third row are Pending rows, with a day and an amount.
  it.each([
    {
      case: "the bank's columns",
      mapping: { date: 1, amount: 14, merchant: 11, purpose: 4, balance: null },
      added: [
        {
          day: '2026-10-24',
          cents: -8_640,
          merchant: 'Nordwind Markt',
          purpose: 'Einkauf',
        },
        {
          day: '2026-10-01',
          cents: 125_000,
          merchant: 'Seeblick Verlag',
          purpose: 'Honorar',
        },
      ],
    },
    {
      case: 'a mapping that takes the merchant from "Info"',
      mapping: { date: 2, amount: 14, merchant: 16, purpose: 3, balance: null },
      added: [
        {
          day: '2026-10-25',
          cents: -8_640,
          merchant: 'Umsatz gebucht',
          purpose: 'KARTENZAHLUNG',
        },
        {
          day: '2026-10-02',
          cents: 125_000,
          merchant: 'Umsatz gebucht',
          purpose: 'GUTSCHRIFT',
        },
      ],
    },
  ])(
    "stores no Pending row of a Sparkasse's file, with $case",
    ({ mapping, added }) => {
      commitImport(db, {
        ...GIRO_COMMIT,
        mapping,
        file: toFile(
          'Invented Sparkasse.csv',
          SPARKASSE_HEADER,
          '"Haushalt";"26.10.26";"26.10.26";"KARTENZAHLUNG";"Kaffee";"";"";"";"";"";"";"Kiosk Birke";"";"";"-4,20";"EUR";"Umsatz vorgemerkt"',
          '"Haushalt";"24.10.26";"25.10.26";"KARTENZAHLUNG";"Einkauf";"";"";"";"";"";"";"Nordwind Markt";"";"";"-86,40";"EUR";"Umsatz gebucht"',
          '"Haushalt";"23.10.26";"23.10.26";"KARTENZAHLUNG";"Tee";"";"";"";"";"";"";"Teehaus Linde";"";"";"-12,50";"EUR";"Umsatz vorgemerkt"',
          '"Haushalt";"01.10.26";"02.10.26";"GUTSCHRIFT";"Honorar";"";"";"";"";"";"";"Seeblick Verlag";"";"";"1250,00";"EUR";"Umsatz gebucht"',
        ),
      });

      expect(readAdded()).toStrictEqual(added);
    },
  );

  // Without its one fault, each of these would be stored.
  it.each([
    {
      case: 'a request with null as its mapping',
      request: { ...GIRO_COMMIT, mapping: null },
    },
    {
      case: 'an unknown account',
      request: { ...GIRO_COMMIT, accountId: 'acc-invented-unknown' },
    },
    {
      case: 'content that is no CSV',
      request: {
        ...GIRO_COMMIT,
        file: toFile('Invented October.csv', 'An invented note, no table'),
      },
    },
    {
      case: 'an Unreadable row between two New rows',
      request: {
        ...GIRO_COMMIT,
        file: toGiroFile('Invented October.csv', TRAVEL, NO_DAY, GARDEN),
      },
    },
    {
      case: 'the kept place of a New row beside a Duplicate',
      request: {
        ...GIRO_COMMIT,
        file: toGiroFile('Invented October.csv', TRAVEL, GROCERY),
        keptDuplicates: [0],
      },
    },
  ])('throws for $case, and leaves every table as it was', ({ request }) => {
    const before = readTables();

    expect(() => {
      commitImport(db, request);
    }).toThrow();

    expect(readTables()).toStrictEqual(before);
  });

  it('leaves every table as it was when the last Transaction cannot be written', () => {
    // It lasts as long as the connection, and is in no table of the Database.
    db.exec(`
      CREATE TEMP TRIGGER refuse_garden BEFORE INSERT ON transactions
      WHEN NEW.merchant = 'Gärtnerei Süd'
      BEGIN SELECT RAISE(ABORT, 'Invented write failure'); END
    `);
    const before = readTables();

    expect(() => {
      commitImport(db, GIRO_COMMIT);
    }).toThrow('Invented write failure');

    expect(readTables()).toStrictEqual(before);
  });

  describe('for a New bank format', () => {
    // A file of a bank whose Header row no Bank profile has, and whose column
    // names no guess knows.
    const toCardFile = (name: string, ...lines: string[]) =>
      toFile(
        name,
        'Umsätze Invented Karte',
        '',
        'Kauftag;Notiz;Geschäft;Wert in €',
        ...lines,
      );

    const CARD_COMMIT: ImportCommit = {
      ...GIRO_COMMIT,
      file: toCardFile(
        'Invented card October.csv',
        '05.10.2026;Fahrkarte;Möwe Reisen;-49,00',
        '20.10.2026;Pflanzen;Gärtnerei Süd;-35,20',
      ),
      mapping: { date: 0, amount: 3, merchant: 2, purpose: 1, balance: null },
    };
    const NEXT_CARD_FILE = toCardFile(
      'Invented card November.csv',
      '02.11.2026;Grüner Tee;Teehaus Linde;-12,50',
    );

    // Its Bank profile as stored.
    const CARD_PROFILE_ROW = {
      id: expect.stringMatching(UUID) as unknown,
      name: 'Invented A',
      columns: '["Kauftag","Notiz","Geschäft","Wert in €"]',
      mapping: '{"date":0,"amount":3,"merchant":2,"purpose":1,"balance":null}',
    };

    it("stores a Bank profile with the account's name, the Header row and the mapping, after the stored one", () => {
      commitImport(db, CARD_COMMIT);

      expect(readStoredBankProfiles(db)).toStrictEqual([
        BANK_PROFILE_ROW,
        CARD_PROFILE_ROW,
      ]);
    });

    it('stores the account as the last account of the new Bank profile', () => {
      commitImport(db, CARD_COMMIT);

      expect(readStoredLastAccounts(db)).toStrictEqual([
        { id: BANK_PROFILE_ROW.id, last_account_id: null },
        {
          id: expect.stringMatching(UUID) as unknown,
          last_account_id: 'acc-invented-a',
        },
      ]);
    });

    it("has the Import preview of the bank's next file give the profile's name and its mapping", () => {
      commitImport(db, CARD_COMMIT);

      expect(
        previewImport(db, {
          ...CARD_COMMIT,
          file: NEXT_CARD_FILE,
          mapping: null,
        }),
      ).toMatchObject({
        profileName: 'Invented A',
        mapping: CARD_COMMIT.mapping,
      });
    });

    it('keeps the name and adds no Bank profile when the next file goes into another account', () => {
      commitImport(db, CARD_COMMIT);
      commitImport(db, {
        ...CARD_COMMIT,
        accountId: 'acc-invented-b',
        file: NEXT_CARD_FILE,
      });

      expect(readStoredBankProfiles(db)).toStrictEqual([
        BANK_PROFILE_ROW,
        CARD_PROFILE_ROW,
      ]);
    });

    it('has the account of a second Import as the last account', () => {
      commitImport(db, CARD_COMMIT);
      commitImport(db, {
        ...CARD_COMMIT,
        accountId: 'acc-invented-b',
        file: NEXT_CARD_FILE,
      });

      expect(readStoredLastAccounts(db)).toStrictEqual([
        { id: BANK_PROFILE_ROW.id, last_account_id: null },
        {
          id: expect.stringMatching(UUID) as unknown,
          last_account_id: 'acc-invented-b',
        },
      ]);
    });

    it('stores no Bank profile when a row is unreadable', () => {
      expect(() => {
        commitImport(db, {
          ...CARD_COMMIT,
          file: toCardFile(
            'Invented card October.csv',
            '05.10.2026;Fahrkarte;Möwe Reisen;-49,00',
            '31.09.2026;Abo;Möwe Versand;-9,90',
          ),
        });
      }).toThrow('a row is unreadable');

      expect(readStoredBankProfiles(db)).toStrictEqual([BANK_PROFILE_ROW]);
    });

    it('stores no Bank profile when the last Transaction cannot be written', () => {
      refuseGarden();

      expect(() => {
        commitImport(db, CARD_COMMIT);
      }).toThrow('Invented write failure');

      expect(readStoredBankProfiles(db)).toStrictEqual([BANK_PROFILE_ROW]);
    });
  });

  describe('for a known bank', () => {
    // Another bank's Bank profile, stored after the known one.
    const OTHER_PROFILE_ROW = {
      id: 'profile-invented-b',
      name: 'Invented Depot',
      columns: '["Tag","Text","Name","Umsatz"]',
      mapping: '{"date":0,"amount":3,"merchant":2,"purpose":1,"balance":null}',
    };

    beforeEach(() => {
      storeBankProfile(
        db,
        OTHER_PROFILE_ROW.id,
        OTHER_PROFILE_ROW.name,
        OTHER_PROFILE_ROW.columns,
        OTHER_PROFILE_ROW.mapping,
      );
    });

    // The row can be read with each of these mappings: its merchant is a day, and
    // its balance an amount.
    it.each([
      {
        field: 'date',
        mapping: { date: 1, amount: 3, merchant: 1, purpose: 2, balance: 4 },
        stored: '{"date":1,"amount":3,"merchant":1,"purpose":2,"balance":4}',
      },
      {
        field: 'amount',
        mapping: { date: 0, amount: 4, merchant: 1, purpose: 2, balance: 4 },
        stored: '{"date":0,"amount":4,"merchant":1,"purpose":2,"balance":4}',
      },
      {
        field: 'merchant',
        mapping: { date: 0, amount: 3, merchant: 2, purpose: 2, balance: 4 },
        stored: '{"date":0,"amount":3,"merchant":2,"purpose":2,"balance":4}',
      },
      {
        field: 'purpose',
        mapping: { date: 0, amount: 3, merchant: 1, purpose: 1, balance: 4 },
        stored: '{"date":0,"amount":3,"merchant":1,"purpose":1,"balance":4}',
      },
      {
        field: 'balance',
        mapping: { date: 0, amount: 3, merchant: 1, purpose: 2, balance: null },
        stored: '{"date":0,"amount":3,"merchant":1,"purpose":2,"balance":null}',
      },
    ])(
      "stores a mapping with another $field column for the bank's next file, the rest of its Bank profile and another bank's kept",
      ({ mapping, stored }) => {
        commitImport(db, {
          ...GIRO_COMMIT,
          accountId: 'acc-invented-b',
          file: toGiroFile(
            'Invented October.csv',
            '05.10.2026;06.10.2026;Fahrkarte;-49,00;-12,00',
          ),
          mapping,
        });

        expect(readStoredBankProfiles(db)).toStrictEqual([
          { ...BANK_PROFILE_ROW, mapping: stored },
          OTHER_PROFILE_ROW,
        ]);
        expect(
          previewImport(db, {
            ...GIRO_COMMIT,
            file: toGiroFile('Invented November.csv', MARKET),
            mapping: null,
          }),
        ).toMatchObject({ profileName: 'Invented Giro', mapping });
      },
    );

    it('leaves the Bank profile as it was for the saved mapping, in whatever order its fields come', () => {
      commitImport(db, {
        ...GIRO_COMMIT,
        accountId: 'acc-invented-b',
        mapping: { balance: 4, purpose: 2, merchant: 1, amount: 3, date: 0 },
      });

      expect(readStoredBankProfiles(db)).toStrictEqual([
        BANK_PROFILE_ROW,
        OTHER_PROFILE_ROW,
      ]);
    });

    it.each([
      { case: 'the saved mapping', mapping: GIRO_COMMIT.mapping },
      {
        case: 'another mapping',
        mapping: { ...GIRO_COMMIT.mapping, balance: null },
      },
    ])(
      "stores the account as the last account of the bank's profile for $case, and none for another bank's",
      ({ mapping }) => {
        commitImport(db, {
          ...GIRO_COMMIT,
          accountId: 'acc-invented-b',
          mapping,
        });

        expect(readStoredLastAccounts(db)).toStrictEqual([
          { id: BANK_PROFILE_ROW.id, last_account_id: 'acc-invented-b' },
          { id: OTHER_PROFILE_ROW.id, last_account_id: null },
        ]);
      },
    );

    it('leaves the last account when the last Transaction of a later Import cannot be written', () => {
      commitImport(db, { ...GIRO_COMMIT, accountId: 'acc-invented-b' });
      refuseGarden();

      expect(() => {
        commitImport(db, GIRO_COMMIT);
      }).toThrow('Invented write failure');

      expect(readStoredLastAccounts(db)).toStrictEqual([
        { id: BANK_PROFILE_ROW.id, last_account_id: 'acc-invented-b' },
        { id: OTHER_PROFILE_ROW.id, last_account_id: null },
      ]);
    });

    it('keeps the saved mapping when the last Transaction of an Import with another one cannot be written', () => {
      refuseGarden();

      expect(() => {
        commitImport(db, {
          ...GIRO_COMMIT,
          mapping: { ...GIRO_COMMIT.mapping, balance: null },
        });
      }).toThrow('Invented write failure');

      expect(readStoredBankProfiles(db)).toStrictEqual([
        BANK_PROFILE_ROW,
        OTHER_PROFILE_ROW,
      ]);
    });
  });

  describe('for a corrected balance', () => {
    // The Balance correction stored before every test.
    const STORED_CORRECTION = {
      account_id: 'acc-invented-a',
      day: '2026-10-05',
      cents: 1_000,
    };

    const readCorrections = () => readAccountRows(db).corrections;

    const readBalance = (accountId: string) =>
      listAccounts(db).find(({ id }) => id === accountId)?.balanceToday;

    // Creates an account on 1 October 2026 and corrects its balance on the 26th,
    // both as the page does; gives its id.
    function createCorrected(
      type: string,
      balance: Cents,
      corrected: Cents,
    ): string {
      const draft = {
        name: 'Invented corrected',
        type,
        goal: 0,
        settledFrom: null,
      };
      createAccount(db, {
        ...draft,
        balanceToday: balance,
        today: '2026-10-01',
      });
      const id = String(readAccountRows(db).accounts.at(-1)?.['id']);
      updateAccount(db, {
        ...draft,
        id,
        balanceToday: corrected,
        today: '2026-10-26',
      });
      return id;
    }

    // The example of Q20.
    it('keeps 1.500,00 € when a file brings the missing 20,00 € from before the correction', () => {
      const accountId = createCorrected(
        'income',
        toCents(148_000),
        toCents(150_000),
      );

      commitImport(db, {
        ...GIRO_COMMIT,
        accountId,
        file: toGiroFile(
          'Invented October.csv',
          '20.10.2026;Seeblick Verlag;Honorar Oktober;20,00;',
        ),
      });

      expect(readBalance(accountId)).toBe(150_000);
      expect(readCorrections()).toStrictEqual([
        STORED_CORRECTION,
        { account_id: accountId, day: '2026-10-26', cents: 2_000 },
        { account_id: accountId, day: '2026-10-26', cents: -2_000 },
      ]);
    });

    it('keeps the corrected Restschuld of a mortgage when a file brings a payment and a fee from before the correction', () => {
      const accountId = createCorrected(
        'mortgage',
        toCents(9_000_000),
        toCents(8_904_500),
      );

      commitImport(db, {
        ...GIRO_COMMIT,
        accountId,
        file: toGiroFile(
          'Invented October.csv',
          '15.10.2026;Möwe Hausbank;Rate Oktober;955,00;',
          '20.10.2026;Möwe Hausbank;Gebühr;-12,50;',
        ),
      });

      expect(readBalance(accountId)).toBe(8_904_500);
      expect(readCorrections()).toStrictEqual([
        STORED_CORRECTION,
        { account_id: accountId, day: '2026-10-26', cents: -95_500 },
        { account_id: accountId, day: '2026-10-26', cents: 94_250 },
      ]);
    });

    // FEE and TRAVEL come up to the first correction, GARDEN up to the second,
    // and only MARKET, of -86,40 €, after both. The balance before is
    // 1.472,50 €.
    it('moves the balance by the rows after the last of two corrections, and adds one to the day of each', () => {
      storeCorrection(db, 'acc-invented-a', '2026-10-21', toCents(-2_500));

      commitImport(db, GIRO_COMMIT);

      expect(readBalance('acc-invented-a')).toBe(138_610);
      expect(readCorrections()).toStrictEqual([
        STORED_CORRECTION,
        { account_id: 'acc-invented-a', day: '2026-10-21', cents: -2_500 },
        { account_id: 'acc-invented-a', day: '2026-10-05', cents: -115_100 },
        { account_id: 'acc-invented-a', day: '2026-10-21', cents: 3_520 },
      ]);
    });

    it('adds no Balance correction for the Duplicates of the same file again', () => {
      commitImport(db, GIRO_COMMIT);
      commitImport(db, GIRO_COMMIT);

      expect(readCorrections()).toStrictEqual([
        STORED_CORRECTION,
        { account_id: 'acc-invented-a', day: '2026-10-05', cents: -115_100 },
      ]);
    });

    it("adds none to an account without one, whatever another account has, and moves its balance by every row's amount", () => {
      commitImport(db, { ...GIRO_COMMIT, accountId: 'acc-invented-b' });

      expect(readCorrections()).toStrictEqual([STORED_CORRECTION]);
      expect(readBalance('acc-invented-b')).toBe(255_900);
    });

    // Each file brings a row from before the correction of 26 October, which the
    // corrected balance already holds, and one from after it, which moves it.
    it.each([
      {
        case: 'an account',
        type: 'income',
        balance: 148_000,
        corrected: 150_000,
        rows: [
          '20.10.2026;Seeblick Verlag;Honorar Oktober;20,00;',
          '28.10.2026;Kiosk Birke;Zeitschrift;-10,00;1.490,00',
        ],
        after: 149_000,
      },
      {
        case: 'a mortgage',
        type: 'mortgage',
        balance: 9_000_000,
        corrected: 8_904_500,
        rows: [
          '20.10.2026;Möwe Hausbank;Rate Oktober;955,00;',
          '28.10.2026;Möwe Hausbank;Sondertilgung;500,00;-88.545,00',
        ],
        after: 8_854_500,
      },
    ])(
      'has the Balance check of $case calculate what its balance reads after the Import',
      ({ type, balance, corrected, rows, after }) => {
        const accountId = createCorrected(
          type,
          toCents(balance),
          toCents(corrected),
        );
        const request: ImportCommit = {
          ...GIRO_COMMIT,
          accountId,
          file: toGiroFile('Invented October.csv', ...rows),
        };

        expect(previewImport(db, request)?.balanceCheck).toStrictEqual({
          day: '2026-10-28',
          stated: after,
          calculated: after,
        });
        commitImport(db, request);
        expect(readBalance(accountId)).toBe(after);
      },
    );

    it('adds none when a row is unreadable', () => {
      expect(() => {
        commitImport(db, {
          ...GIRO_COMMIT,
          file: toGiroFile('Invented October.csv', TRAVEL, NO_DAY),
        });
      }).toThrow('a row is unreadable');

      expect(readCorrections()).toStrictEqual([STORED_CORRECTION]);
    });

    it('leaves every table as it was when the Balance correction cannot be written', () => {
      db.exec(`
        CREATE TEMP TRIGGER refuse_correction
        BEFORE INSERT ON balance_corrections
        BEGIN SELECT RAISE(ABORT, 'Invented write failure'); END
      `);
      const before = readTables();

      expect(() => {
        commitImport(db, GIRO_COMMIT);
      }).toThrow('Invented write failure');

      expect(readTables()).toStrictEqual(before);
    });
  });
});

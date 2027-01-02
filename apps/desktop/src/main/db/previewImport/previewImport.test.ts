import type { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { ImportRequest } from '@dashcash/contract';
import { toCents } from '@dashcash/domain/money/cents/cents';
import { SPARKASSE_HEADER } from '@dashcash/domain/test-support/bankHeaders/bankHeaders';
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
import { previewImport } from './previewImport.ts';

// What the page reads of an Import before it is made (19 design log Q7, Q10, E5,
// E7 and C18) from an in-memory Database with the committed Migrations. How the
// figures come about is tested with planImport; here it is which of them cross to
// the page. Only the Sparkasse's Header row is real; every other line is invented.
// No test here may change the Database: afterEach compares every table with what
// it held.

const toFile = (...lines: string[]) => ({
  name: 'invented-october.csv',
  content: new TextEncoder().encode(lines.join('\r\n')),
});

// A file of the invented bank whose Bank profile is stored. Its first and last
// rows are stored as Transactions; line 7 has a day September lacks.
const GIRO_FILE = toFile(
  'Umsätze Invented Giro',
  '',
  'Datum;Empfänger;Verwendungszweck;Betrag;Saldo',
  '24.10.2026;Nordwind Markt;Einkauf Filiale 12;-86,40;913,60',
  '20.10.2026;Gärtnerei Süd;Pflanzen;-35,20;',
  '05.10.2026;Möwe Reisen;Fahrkarte;-49,00;',
  '31.09.2026;Möwe Versand;Abo;-9,90;',
  '02.10.2026;Seeblick Verlag;Honorar Oktober;1.200,00;',
  '28.09.2026;Seeblick Verlag;Honorar September;1.000,00;1.000,00',
);

const GIRO_REQUEST: ImportRequest = {
  accountId: 'acc-invented-a',
  file: GIRO_FILE,
  mapping: null,
  keptDuplicates: [],
  today: '2026-10-26',
};

// The answer for GIRO_REQUEST.
const GIRO_PREVIEW = {
  columns: ['Datum', 'Empfänger', 'Verwendungszweck', 'Betrag', 'Saldo'],
  firstRow: [
    '24.10.2026',
    'Nordwind Markt',
    'Einkauf Filiale 12',
    '-86,40',
    '913,60',
  ],
  profileName: 'Invented Giro',
  mapping: { date: 0, amount: 3, merchant: 1, purpose: 2, balance: 4 },
  rowCount: 6,
  unreadableLines: [7],
  pendingCount: 0,
  period: { from: '2026-09-28', to: '2026-10-24' },
  newCount: 3,
  duplicates: [
    {
      place: 0,
      day: '2026-10-24',
      cents: -8_640,
      merchant: 'Nordwind Markt',
      purpose: 'Einkauf Filiale 12',
    },
    {
      place: 5,
      day: '2026-09-28',
      cents: 100_000,
      merchant: 'Seeblick Verlag',
      purpose: 'Honorar September',
    },
  ],
  skippedCount: 2,
  totalSpending: -8_420,
  // With the correction of −1.151,00 € the Import adds on 5 October, against its
  // New rows of 2 and 5 October.
  balanceCheck: { day: '2026-10-24', stated: 91_360, calculated: 141_800 },
  months: {
    current: { spending: 17_060, income: 120_000 },
    previous: { spending: 0, income: 100_000 },
  },
};

const toSparkasseRow = (day: string, merchant: string, info: string) =>
  `"Haushalt";"${day}";"${day}";"KARTENZAHLUNG";"Einkauf";"";"";"";"";"";"";"${merchant}";"";"";"-86,40";"EUR";"${info}"`;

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

// An account with a row in each table that belongs to it, and one Bank profile.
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
    toCents(-8_640),
    'Nordwind Markt',
    'Einkauf Filiale 12',
  );
  storeTransaction(
    db,
    'transaction-invented-b',
    'acc-invented-a',
    'import-invented-a',
    '2026-09-28',
    toCents(100_000),
    'Seeblick Verlag',
    'Honorar September',
  );
  storeBankProfile(
    db,
    BANK_PROFILE_ROW.id,
    BANK_PROFILE_ROW.name,
    BANK_PROFILE_ROW.columns,
    BANK_PROFILE_ROW.mapping,
  );
  held = readTables();
});

afterEach(() => {
  try {
    expect(readTables()).toStrictEqual(held);
  } finally {
    db.close();
  }
});

describe('previewImport', () => {
  // toStrictEqual: a field too many fails, in the answer and in each Duplicate.
  it('answers for the file of a known bank with exactly the fields of an Import preview, the Duplicates without their balance text', () => {
    expect(previewImport(db, GIRO_REQUEST)).toStrictEqual(GIRO_PREVIEW);
  });

  it('counts a Kept duplicate as new in every figure, and still lists it as a Duplicate', () => {
    expect(
      previewImport(db, { ...GIRO_REQUEST, keptDuplicates: [0] }),
    ).toStrictEqual({
      ...GIRO_PREVIEW,
      newCount: 4,
      skippedCount: 1,
      totalSpending: -17_060,
      balanceCheck: { day: '2026-10-24', stated: 91_360, calculated: 133_160 },
      months: {
        current: { spending: 25_700, income: 120_000 },
        previous: { spending: 0, income: 100_000 },
      },
    });
  });

  it('answers for a Sparkasse file, a New bank format, with no profile name and its Pending rows counted', () => {
    const file = toFile(
      SPARKASSE_HEADER,
      toSparkasseRow('26.10.26', 'Möwe Reisen', 'Umsatz vorgemerkt'),
      toSparkasseRow('25.10.26', 'Möwe Versand', 'Umsatz vorgemerkt'),
      toSparkasseRow('22.10.26', 'Gärtnerei Süd', 'Umsatz gebucht'),
    );

    expect(previewImport(db, { ...GIRO_REQUEST, file })).toStrictEqual({
      columns: SPARKASSE_HEADER.slice(1, -1).split('";"'),
      firstRow: [
        ...['Haushalt', '26.10.26', '26.10.26', 'KARTENZAHLUNG', 'Einkauf'],
        ...['', '', '', '', '', '', 'Möwe Reisen', '', '', '-86,40', 'EUR'],
        'Umsatz vorgemerkt',
      ],
      profileName: null,
      mapping: { date: 1, amount: 14, merchant: 11, purpose: 4, balance: null },
      rowCount: 3,
      unreadableLines: [],
      pendingCount: 2,
      period: { from: '2026-10-22', to: '2026-10-22' },
      newCount: 1,
      duplicates: [],
      skippedCount: 0,
      totalSpending: -8_640,
      balanceCheck: null,
      months: {
        current: { spending: 17_280, income: 0 },
        previous: { spending: 0, income: 100_000 },
      },
    });
  });

  it("answers with the mapping of the request, not the profile's, under the profile's name", () => {
    const mapping = {
      date: 0,
      amount: 3,
      merchant: 2,
      purpose: 1,
      balance: null,
    };

    expect(previewImport(db, { ...GIRO_REQUEST, mapping })).toMatchObject({
      profileName: 'Invented Giro',
      mapping,
      newCount: 5,
      duplicates: [],
      balanceCheck: null,
    });
  });

  it('answers null for content that is no CSV', () => {
    const file = toFile('Invented notes on the garden');

    expect(previewImport(db, { ...GIRO_REQUEST, file })).toBeNull();
  });

  // Without the guard, each of these would be answered.
  it.each([
    {
      case: 'a file without a name',
      request: { ...GIRO_REQUEST, file: { ...GIRO_FILE, name: '' } },
    },
    {
      case: 'a Today that is no calendar day',
      request: { ...GIRO_REQUEST, today: '2026-10-32' },
    },
    {
      case: 'the same kept place twice',
      request: { ...GIRO_REQUEST, keptDuplicates: [0, 0] },
    },
  ])('throws for a refused request: $case', ({ request }) => {
    expect(() => previewImport(db, request)).toThrow();
  });

  it('throws for an account that does not exist', () => {
    expect(() =>
      previewImport(db, { ...GIRO_REQUEST, accountId: 'acc-invented-z' }),
    ).toThrow();
  });

  it('throws for a kept place that names no Duplicate', () => {
    expect(() =>
      previewImport(db, { ...GIRO_REQUEST, keptDuplicates: [0, 1] }),
    ).toThrow();
  });
});

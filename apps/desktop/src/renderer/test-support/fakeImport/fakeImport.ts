import type { ImportPreview } from '@dashcash/contract';
import { sumSpending } from '@dashcash/domain/import/sumSpending/sumSpending';
import { toCents } from '@dashcash/domain/money/cents/cents';
import type { FakeBridgeHandlers } from '../fakeBridge/fakeBridge.ts';

// The prototype's import sample: store.js's importSample with the mapping table
// of ImportWizard.dc.html. The Duplicates are invented, the oldest rows of the
// file.
export const SAMPLE_PREVIEW: ImportPreview = {
  columns: [
    'Buchungstag',
    'Valutadatum',
    'Betrag',
    'Beguenstigter/Zahlungspflichtiger',
    'Verwendungszweck',
    'Saldo',
  ],
  firstRow: [
    '25.10.2026',
    '25.10.2026',
    '-6,80',
    'Bäckerei Kamps',
    'Kartenzahlung',
    '1.529,60',
  ],
  profileName: null,
  mapping: { date: 0, amount: 2, merchant: 3, purpose: 4, balance: 5 },
  rowCount: 25,
  unreadableLines: [],
  pendingCount: 0,
  period: { from: '2026-09-15', to: '2026-10-25' },
  newCount: 20,
  duplicates: [
    {
      place: 20,
      day: '2026-09-19',
      cents: toCents(-680),
      merchant: 'Bäckerei Kamps',
      purpose: 'Kartenzahlung',
    },
    {
      place: 21,
      day: '2026-09-18',
      cents: toCents(-4_215),
      merchant: 'REWE Markt',
      purpose: 'Kartenzahlung',
    },
    {
      place: 22,
      day: '2026-09-17',
      cents: toCents(2_000),
      merchant: 'Sample Person',
      purpose: 'Rückzahlung Kino',
    },
    {
      place: 23,
      day: '2026-09-16',
      cents: toCents(-1_299),
      merchant: 'Spotify',
      purpose: 'Abo September',
    },
    {
      place: 24,
      day: '2026-09-15',
      cents: toCents(-3_500),
      merchant: 'Tankstelle Nord',
      purpose: 'Kartenzahlung',
    },
  ],
  skippedCount: 5,
  totalSpending: toCents(-55_783),
  balanceCheck: {
    day: '2026-10-25',
    stated: toCents(152_960),
    calculated: toCents(153_110),
  },
  months: {
    current: { spending: toCents(38_240), income: toCents(50_000) },
    previous: { spending: toCents(44_120), income: toCents(50_000) },
  },
};

export const KNOWN_BANK_PREVIEW: ImportPreview = {
  ...SAMPLE_PREVIEW,
  profileName: 'Sparkasse CSV-CAMT V2',
};

export const PENDING_PREVIEW: ImportPreview = {
  ...SAMPLE_PREVIEW,
  rowCount: 27,
  pendingCount: 2,
};

// 8.602 bytes are the prototype's "8,4 KB".
export function createSampleFile(): File {
  return new File(
    [new Uint8Array(8_602)],
    'Umsaetze_Sparkasse_Giro_2026-10-25.csv',
  );
}

// The handlers of import:detect, import:preview and import:commit. A detection
// answers with the preview's profile name and the account the file selects
// (null: none). Each preview answer is a copy of the preview, with the
// request's mapping when it has one and its Kept duplicates counted as new; the
// months and the Balance check stay the preview's. A place that names no
// Duplicate throws, as main does. A preview of null: the file's content is no
// CSV, so a detection and a preview answer null. A commit resolves with nothing
// and keeps nothing, whatever the preview.
export function answerImport(
  preview: ImportPreview | null = SAMPLE_PREVIEW,
  selectedAccountId: string | null = null,
): FakeBridgeHandlers {
  return {
    'import:detect': () =>
      preview === null
        ? null
        : { profileName: preview.profileName, accountId: selectedAccountId },
    'import:preview': (request) => {
      if (preview === null) return null;
      const answer = structuredClone({
        ...preview,
        mapping: request.mapping ?? preview.mapping,
      });
      const places = new Set(request.keptDuplicates);
      const kept = answer.duplicates.filter(({ place }) => places.has(place));
      // A place kept twice finds one row, so it is refused too.
      if (kept.length !== request.keptDuplicates.length) {
        throw new Error('Refused an Import: a kept row is no duplicate');
      }
      answer.newCount += kept.length;
      answer.skippedCount -= kept.length;
      // The total is never above 0, so it sums as one more row of spending.
      answer.totalSpending = sumSpending([
        { cents: answer.totalSpending },
        ...kept,
      ]);
      return answer;
    },
    'import:commit': () => undefined,
  };
}

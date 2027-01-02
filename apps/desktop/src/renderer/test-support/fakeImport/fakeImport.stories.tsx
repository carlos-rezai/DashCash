import type {
  DashCashBridge,
  ImportCommit,
  ImportPreview,
  ImportRequest,
} from '@dashcash/contract';
import { toCents } from '@dashcash/domain/money/cents/cents';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import {
  installFakeAccounts,
  SAMPLE_ACCOUNTS,
} from '../fakeAccounts/fakeAccounts.ts';
import {
  answerImport,
  createSampleFile,
  KNOWN_BANK_PREVIEW,
  PENDING_PREVIEW,
  SAMPLE_PREVIEW,
} from './fakeImport.ts';

// The proof of the fake import helper: it renders nothing, and its Play
// functions install the handler through installFakeAccounts and send requests
// through window.dashcash, as the Renderer does.

// The sample preview, written out again, so a change to the helper's values
// cannot hide from the comparison.
const EXPECTED_PREVIEW: ImportPreview = {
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

// An invented preview of a story's own, with one Duplicate at a place that is
// none in the sample.
const OWN_PREVIEW: ImportPreview = {
  ...EXPECTED_PREVIEW,
  profileName: 'Invented Bank',
  mapping: { date: 1, amount: 2, merchant: 3, purpose: null, balance: null },
  rowCount: 4,
  newCount: 3,
  duplicates: [
    {
      place: 3,
      day: '2026-10-02',
      cents: toCents(-150),
      merchant: 'Invented Kiosk',
      purpose: '',
    },
  ],
  skippedCount: 1,
  totalSpending: toCents(-1_000),
  balanceCheck: null,
};

// An invented import:preview request, without a mapping and with nothing kept.
const REQUEST: ImportRequest = {
  accountId: 'sparkasse',
  file: { name: 'invented.csv', content: new Uint8Array([68, 97, 121]) },
  mapping: null,
  keptDuplicates: [],
  today: '2026-10-26',
};

// An invented import:commit request that keeps two Duplicates of the sample.
const COMMIT: ImportCommit = {
  accountId: 'postbank',
  file: { name: 'stored.csv', content: new Uint8Array([84, 97, 103]) },
  mapping: { date: 1, amount: 2, merchant: 3, purpose: 4, balance: null },
  keptDuplicates: [24, 21],
  today: '2026-10-26',
};

// The Bridge the helper put on the page.
function bridge(): DashCashBridge {
  return (window as unknown as { dashcash: DashCashBridge }).dashcash;
}

// Asks for a preview with REQUEST, changed as given.
function ask(changes: Partial<ImportRequest> = {}) {
  return bridge().invoke('import:preview', { ...REQUEST, ...changes });
}

// Whether a call has settled once the page has had time to answer it.
async function settles(call: Promise<unknown>): Promise<boolean> {
  const settled = call.then(
    () => true,
    () => true,
  );
  const pending = new Promise<boolean>((resolve) => {
    setTimeout(() => {
      resolve(false);
    }, 50);
  });
  return Promise.race([settled, pending]);
}

const meta = {
  title: 'Test support/fakeImport',
  render: () => <div />,
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const HoldsTheSamplePreview: Story = {
  play: async () => {
    await expect(SAMPLE_PREVIEW).toEqual(EXPECTED_PREVIEW);
  },
};

export const HoldsAKnownBankPreview: Story = {
  play: async () => {
    await expect(KNOWN_BANK_PREVIEW).toEqual({
      ...EXPECTED_PREVIEW,
      profileName: 'Sparkasse CSV-CAMT V2',
    });
  },
};

export const HoldsAPreviewWithPendingRows: Story = {
  play: async () => {
    await expect(PENDING_PREVIEW).toEqual({
      ...EXPECTED_PREVIEW,
      pendingCount: 2,
      rowCount: 27,
    });
  },
};

// 8.602 bytes are the prototype's "8,4 KB".
export const CreatesTheSampleFile: Story = {
  play: async () => {
    const file = createSampleFile();

    await expect(file).toBeInstanceOf(File);
    await expect(file.name).toBe('Umsaetze_Sparkasse_Giro_2026-10-25.csv');
    await expect(file.size).toBe(8_602);
  },
};

export const AnswersTheSamplePreview: Story = {
  play: async () => {
    installFakeAccounts(SAMPLE_ACCOUNTS, { handlers: answerImport() });

    await expect(ask()).resolves.toEqual(EXPECTED_PREVIEW);
  },
};

// Everything the first answer holds is changed, down to its lists and their
// rows; the next answer and the sample are as they were.
export const AnswersACopy: Story = {
  play: async () => {
    installFakeAccounts(SAMPLE_ACCOUNTS, { handlers: answerImport() });

    const first = await ask();
    if (first === null) {
      throw new Error('the first answer is null');
    }
    await expect(first).toEqual(EXPECTED_PREVIEW);
    const [duplicate] = first.duplicates;
    if (duplicate === undefined) {
      throw new Error('the first answer holds no Duplicate');
    }
    duplicate.merchant = 'Changed by the story';
    first.duplicates.pop();
    first.columns.reverse();
    first.firstRow.pop();
    first.unreadableLines.push(17);
    first.mapping.date = null;
    first.months.current.spending = toCents(1);
    first.months.previous.income = toCents(1);
    if (first.balanceCheck !== null) {
      first.balanceCheck.stated = toCents(1);
    }
    if (first.period !== null) {
      first.period.from = '2026-01-01';
    }
    first.newCount = 0;

    await expect(ask()).resolves.toEqual(EXPECTED_PREVIEW);
    await expect(SAMPLE_PREVIEW).toEqual(EXPECTED_PREVIEW);
  },
};

// The request's mapping changes nothing else in the answer, which holds a copy
// of it, and a request without one gets the sample's again.
export const AnswersWithTheMappingOfTheRequest: Story = {
  play: async () => {
    installFakeAccounts(SAMPLE_ACCOUNTS, { handlers: answerImport() });
    const mapping = {
      date: 1,
      amount: 2,
      merchant: 4,
      purpose: null,
      balance: null,
    };

    const call = ask({ mapping });
    await expect(call).resolves.toEqual({
      ...EXPECTED_PREVIEW,
      mapping: {
        date: 1,
        amount: 2,
        merchant: 4,
        purpose: null,
        balance: null,
      },
    });
    const answer = await call;
    if (answer === null) {
      throw new Error('the answer is null');
    }
    answer.mapping.date = 0;
    await expect(mapping.date).toBe(1);

    await expect(ask()).resolves.toEqual(EXPECTED_PREVIEW);
  },
};

export const AnswersNullWhenAskedFor: Story = {
  play: async () => {
    installFakeAccounts(SAMPLE_ACCOUNTS, { handlers: answerImport(null) });

    await expect(ask()).resolves.toBeNull();
  },
};

// The given preview comes with its own mapping and its own Duplicates: the
// place it names is kept, and one that only the sample names rejects.
export const AnswersAGivenPreview: Story = {
  play: async () => {
    installFakeAccounts(SAMPLE_ACCOUNTS, {
      handlers: answerImport(OWN_PREVIEW),
    });

    await expect(ask()).resolves.toEqual(OWN_PREVIEW);
    await expect(ask({ keptDuplicates: [3] })).resolves.toEqual({
      ...OWN_PREVIEW,
      newCount: 4,
      skippedCount: 0,
      totalSpending: toCents(-1_150),
    });
    await expect(ask({ keptDuplicates: [20] })).rejects.toThrow();
    // Written out: the kept Duplicate has not changed the given preview.
    await expect(ask()).resolves.toMatchObject({
      newCount: 3,
      skippedCount: 1,
      totalSpending: toCents(-1_000),
    });
  },
};

// The REWE Markt row, −42,15 €: it stays in the list, and the months and the
// Balance check stay the sample's.
export const KeepsADuplicateThatSpends: Story = {
  play: async () => {
    installFakeAccounts(SAMPLE_ACCOUNTS, { handlers: answerImport() });

    await expect(ask({ keptDuplicates: [21] })).resolves.toEqual({
      ...EXPECTED_PREVIEW,
      newCount: 21,
      skippedCount: 4,
      totalSpending: toCents(-59_998),
    });
  },
};

// The row of 20,00 €: money that comes in is no spending.
export const KeepsADuplicateThatEarns: Story = {
  play: async () => {
    installFakeAccounts(SAMPLE_ACCOUNTS, { handlers: answerImport() });

    await expect(ask({ keptDuplicates: [22] })).resolves.toEqual({
      ...EXPECTED_PREVIEW,
      newCount: 21,
      skippedCount: 4,
      totalSpending: toCents(-55_783),
    });
  },
};

// Every kept Duplicate counts, and the next request starts from the sample.
export const KeepsSeveralDuplicates: Story = {
  play: async () => {
    installFakeAccounts(SAMPLE_ACCOUNTS, { handlers: answerImport() });

    await expect(ask({ keptDuplicates: [24, 20, 22] })).resolves.toEqual({
      ...EXPECTED_PREVIEW,
      newCount: 23,
      skippedCount: 2,
      totalSpending: toCents(-59_963),
    });
    await expect(ask()).resolves.toEqual(EXPECTED_PREVIEW);
  },
};

// Main refuses such a request too: the place of a New row, one below the
// file's last row, and one of them beside a Duplicate. The same handler answers
// a request that names a Duplicate, so the rejection comes from the place.
export const RefusesAPlaceThatNamesNoDuplicate: Story = {
  play: async () => {
    installFakeAccounts(SAMPLE_ACCOUNTS, { handlers: answerImport() });
    await expect(ask({ keptDuplicates: [20] })).resolves.toMatchObject({
      newCount: 21,
    });

    await expect(ask({ keptDuplicates: [0] })).rejects.toThrow();
    await expect(ask({ keptDuplicates: [25] })).rejects.toThrow();
    await expect(ask({ keptDuplicates: [20, 19] })).rejects.toThrow();
  },
};

// Main refuses such a request too: the place names a Duplicate, and kept once
// it is answered, so the rejection comes from the repeat.
export const RefusesAPlaceKeptTwice: Story = {
  play: async () => {
    installFakeAccounts(SAMPLE_ACCOUNTS, { handlers: answerImport() });
    await expect(ask({ keptDuplicates: [20] })).resolves.toMatchObject({
      newCount: 21,
    });

    await expect(ask({ keptDuplicates: [20, 20] })).rejects.toThrow();
  },
};

export const KeepsAPendingImportPreview: Story = {
  play: async () => {
    const fake = installFakeAccounts(SAMPLE_ACCOUNTS, {
      handlers: answerImport(),
      pending: ['import:preview'],
    });

    const call = ask();
    await expect(await settles(call)).toBe(false);

    fake.release('import:preview');
    await expect(call).resolves.toEqual(EXPECTED_PREVIEW);
  },
};

// The same request answers without the option and rejects with it, so the
// rejection comes from the option and not from a Channel left unanswered.
export const RejectsAFailingImportPreview: Story = {
  play: async () => {
    installFakeAccounts(SAMPLE_ACCOUNTS, { handlers: answerImport() });
    await expect(ask()).resolves.toEqual(EXPECTED_PREVIEW);

    installFakeAccounts(SAMPLE_ACCOUNTS, {
      handlers: answerImport(),
      failing: ['import:preview'],
    });

    await expect(ask()).rejects.toThrow();
  },
};

// The request is recorded as it was sent, its kept places in their order.
export const RecordsTheImportRequest: Story = {
  play: async () => {
    const fake = installFakeAccounts(SAMPLE_ACCOUNTS, {
      handlers: answerImport(),
    });

    await expect(ask({ keptDuplicates: [24, 21] })).resolves.toMatchObject({
      newCount: 22,
    });

    await expect(fake.requests).toEqual([
      {
        channel: 'import:preview',
        request: {
          accountId: 'sparkasse',
          file: {
            name: 'invented.csv',
            content: new Uint8Array([68, 97, 121]),
          },
          mapping: null,
          keptDuplicates: [24, 21],
          today: '2026-10-26',
        },
      },
    ]);
  },
};

// The commit is recorded as it was sent: its account, bytes, mapping, kept
// places in their order and day.
export const AnswersACommitWithNothing: Story = {
  play: async () => {
    const fake = installFakeAccounts(SAMPLE_ACCOUNTS, {
      handlers: answerImport(),
    });

    await expect(
      bridge().invoke('import:commit', COMMIT),
    ).resolves.toBeUndefined();

    await expect(fake.requests).toEqual([
      {
        channel: 'import:commit',
        request: {
          accountId: 'postbank',
          file: {
            name: 'stored.csv',
            content: new Uint8Array([84, 97, 103]),
          },
          mapping: {
            date: 1,
            amount: 2,
            merchant: 3,
            purpose: 4,
            balance: null,
          },
          keptDuplicates: [24, 21],
          today: '2026-10-26',
        },
      },
    ]);
  },
};

// Asks for a Bank detection of REQUEST's file.
function detect() {
  return bridge().invoke('import:detect', { file: REQUEST.file });
}

// Without an account to select, the answer holds the preview's profile name,
// none for the sample, and no account.
export const AnswersADetectionWithoutAnAccount: Story = {
  play: async () => {
    installFakeAccounts(SAMPLE_ACCOUNTS, { handlers: answerImport() });
    await expect(detect()).resolves.toStrictEqual({
      profileName: null,
      accountId: null,
    });

    installFakeAccounts(SAMPLE_ACCOUNTS, {
      handlers: answerImport(KNOWN_BANK_PREVIEW),
    });
    await expect(detect()).resolves.toStrictEqual({
      profileName: 'Sparkasse CSV-CAMT V2',
      accountId: null,
    });
  },
};

export const AnswersADetectionWithTheAccountTheFileSelects: Story = {
  play: async () => {
    installFakeAccounts(SAMPLE_ACCOUNTS, {
      handlers: answerImport(OWN_PREVIEW, 'postbank'),
    });

    await expect(detect()).resolves.toStrictEqual({
      profileName: 'Invented Bank',
      accountId: 'postbank',
    });
  },
};

// The preview null is content that is no CSV: there is nothing to detect, also
// when an account is given.
export const AnswersNoDetectionForNoCsv: Story = {
  play: async () => {
    installFakeAccounts(SAMPLE_ACCOUNTS, {
      handlers: answerImport(null, 'postbank'),
    });

    await expect(detect()).resolves.toBeNull();
  },
};

// Only the commit waits: a preview asked for meanwhile is answered.
export const KeepsACommitPending: Story = {
  play: async () => {
    const fake = installFakeAccounts(SAMPLE_ACCOUNTS, {
      handlers: answerImport(),
      pending: ['import:commit'],
    });

    const call = bridge().invoke('import:commit', COMMIT);
    await expect(await settles(call)).toBe(false);
    await expect(ask()).resolves.toEqual(EXPECTED_PREVIEW);

    fake.release('import:commit');
    await expect(call).resolves.toBeUndefined();
  },
};

// The same commit is answered without the option and rejects with it, so the
// rejection comes from the option and not from a Channel left unanswered. The
// preview is still answered.
export const RejectsAFailingCommit: Story = {
  play: async () => {
    installFakeAccounts(SAMPLE_ACCOUNTS, { handlers: answerImport() });
    await expect(
      bridge().invoke('import:commit', COMMIT),
    ).resolves.toBeUndefined();

    installFakeAccounts(SAMPLE_ACCOUNTS, {
      handlers: answerImport(),
      failing: ['import:commit'],
    });

    await expect(bridge().invoke('import:commit', COMMIT)).rejects.toThrow();
    await expect(ask()).resolves.toEqual(EXPECTED_PREVIEW);
  },
};

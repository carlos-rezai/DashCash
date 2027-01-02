import { MAX_IMPORT_BYTES, type ImportPreview } from '@dashcash/contract';
import type { ColumnMapping } from '@dashcash/domain/import/columnMapping/columnMapping';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { SnackbarHost } from '../../../components/SnackbarHost/SnackbarHost.tsx';
import { SnackbarsProvider } from '../../../hooks/useSnackbars/useSnackbars.tsx';
import { TodayProvider } from '../../../hooks/useToday/useToday.ts';
import {
  installFakeBridge,
  type FakeBridge,
} from '../../../test-support/fakeBridge/fakeBridge.ts';
import {
  answerImport,
  KNOWN_BANK_PREVIEW,
  PENDING_PREVIEW,
  SAMPLE_PREVIEW,
} from '../../../test-support/fakeImport/fakeImport.ts';
import { findNotifications } from '../../../test-support/findNotifications/findNotifications.ts';
import { findReference } from '../../../test-support/findReference/findReference.ts';
import {
  holdAnswer,
  type Hold,
} from '../../../test-support/holdAnswer/holdAnswer.ts';
import { Notifications } from '../../../test-support/Notifications/Notifications.tsx';
import {
  EARLIER_TITLE,
  OTHER_KEYED_TITLE,
  OTHER_TITLE,
  OtherSnackbars,
  SHOW_OTHERS,
} from '../../../test-support/OtherSnackbars/OtherSnackbars.tsx';
import { readTexts } from '../../../test-support/readTexts/readTexts.ts';
import { waitForSnackbars } from '../../../test-support/waitForSnackbars/waitForSnackbars.ts';
import { useImportPreview } from './useImportPreview.ts';

// The proof of the hook behind the wizard: a small consumer shows the hook's
// choice, its preview and whether that is current as text and has one button per
// invented file, account and change, beside the snackbars. A story that needs
// another answer for a later change installs the Fake bridge anew, so its
// requests are those of that change alone. A story that starts with no account
// has the file select one, or none.

const TODAY = new Date(2026, 9, 26);
const ACCOUNT_ID = 'sparkasse';
const OTHER_ACCOUNT_ID = 'tagesgeld';
const ACCOUNT_IDS = [ACCOUNT_ID, OTHER_ACCOUNT_ID];

// The user's choice, and what another account's answer guesses: each names other
// columns than the sample's answer.
const CHOSEN_MAPPING: ColumnMapping = {
  date: 1,
  amount: 2,
  merchant: 4,
  purpose: 3,
  balance: null,
};
const OTHER_PREVIEW: ImportPreview = {
  ...PENDING_PREVIEW,
  mapping: { date: 0, amount: 5, merchant: 3, purpose: null, balance: 2 },
};

// Every byte value once, so reading the file as text would change it.
const GIRO_BYTES = Uint8Array.from({ length: 256 }, (_, index) => index);
const SAVINGS_BYTES = Uint8Array.from([83, 252, 0, 255, 13, 10, 7]);

const GIRO_FILE = new File([GIRO_BYTES], 'Invented_Giro.csv');
const SAVINGS_FILE = new File([SAVINGS_BYTES], 'Invented_Savings.CSV');
// Two names that hold "csv" without ending in ".csv".
const PDF_FILE = new File([SAVINGS_BYTES], 'Invented_Giro.csv.pdf');
const NO_EXTENSION_FILE = new File([SAVINGS_BYTES], 'Invented_csv');
const UNREADABLE_FILE = createUnreadableFile('Invented_Unreadable.csv', 12);
const LARGEST_FILE = new File(
  [new Uint8Array(MAX_IMPORT_BYTES)],
  'Invented_Largest.csv',
);
const TOO_LARGE_FILE = new File(
  [new Uint8Array(MAX_IMPORT_BYTES + 1)],
  'Invented_Too_Large.csv',
);
// Too large as well, but trying to read them fails.
const UNREAD_LARGE_FILE = createUnreadableFile(
  'Invented_Unread.csv',
  MAX_IMPORT_BYTES + 1,
);
const UNREAD_LARGE_PDF_FILE = createUnreadableFile(
  'Invented_Unread.pdf',
  MAX_IMPORT_BYTES + 1,
);
const HELD_FILE = createHeldFile('Invented_Held.csv', SAVINGS_BYTES);

const FILES = [
  GIRO_FILE,
  SAVINGS_FILE,
  PDF_FILE,
  NO_EXTENSION_FILE,
  UNREADABLE_FILE,
  LARGEST_FILE,
  TOO_LARGE_FILE,
  UNREAD_LARGE_FILE,
  UNREAD_LARGE_PDF_FILE,
  HELD_FILE,
];

const IMPORT_ERROR_KEY = 'import-error';
const NOT_CSV_MESSAGE =
  "This isn't a CSV export. Download the CSV from your bank's online banking and try again.";
const TOO_LARGE_MESSAGE =
  'This file is larger than 5 MB, the limit for an import.';

// The error a refused file shows; without a message, its title alone.
type ImportError = { id: string; title: string; message?: string };

const PDF_ERROR: ImportError = {
  id: 'pdf-error',
  title: "Couldn't read Invented_Giro.csv.pdf",
  message: NOT_CSV_MESSAGE,
};
const NULL_ANSWER_ERROR: ImportError = {
  id: 'null-answer-error',
  title: "Couldn't read Invented_Savings.CSV",
  message: NOT_CSV_MESSAGE,
};
const TOO_LARGE_ERROR: ImportError = {
  id: 'too-large-error',
  title: "Couldn't read Invented_Too_Large.csv",
  message: TOO_LARGE_MESSAGE,
};
const UNREAD_LARGE_ERROR: ImportError = {
  id: 'unread-large-error',
  title: "Couldn't read Invented_Unread.csv",
  message: TOO_LARGE_MESSAGE,
};
const UNREAD_LARGE_PDF_ERROR: ImportError = {
  id: 'unread-large-pdf-error',
  title: "Couldn't read Invented_Unread.pdf",
  message: NOT_CSV_MESSAGE,
};
const FAILED_REQUEST_ERROR: ImportError = {
  id: 'failed-request-error',
  title: "Couldn't read Invented_Savings.CSV",
};
const UNREADABLE_ERROR: ImportError = {
  id: 'unreadable-error',
  title: "Couldn't read Invented_Unreadable.csv",
};
const FAILED_CHANGE_ERROR: ImportError = {
  id: 'failed-change-error',
  title: "Couldn't read Invented_Giro.csv",
};
const FAILED_HELD_FILE_ERROR: ImportError = {
  id: 'failed-held-file-error',
  title: "Couldn't read Invented_Held.csv",
};

const ERRORS = [
  PDF_ERROR,
  NULL_ANSWER_ERROR,
  TOO_LARGE_ERROR,
  UNREAD_LARGE_ERROR,
  UNREAD_LARGE_PDF_ERROR,
  FAILED_REQUEST_ERROR,
  UNREADABLE_ERROR,
  FAILED_CHANGE_ERROR,
  FAILED_HELD_FILE_ERROR,
];

// What the consumer calls the hook's values, and shows for null.
const ACCOUNT = 'Account';
const FILE = 'File';
const PREVIEW = 'Preview';
const MAPPING = 'Mapping';
const CURRENT = 'Current';
const KEPT = 'Kept duplicates';
const FIGURES = 'Figures';
const PROFILE = 'Bank profile';
const NONE = 'none';

// The consumer's buttons for what is no file and no account.
const CHOOSE_MAPPING = 'Choose the mapping';
const REMOVE_FILE = 'Remove the file';
const START_AGAIN = 'Start again';
const UNMOUNT = 'Unmount the hook';

// The columns of date, amount, merchant, purpose and balance, as the consumer
// shows them.
const SAMPLE_COLUMNS = '0, 2, 3, 4, 5';
const CHOSEN_COLUMNS = '1, 2, 4, 3, none';
const OTHER_COLUMNS = '0, 5, 3, none, 2';

// The places of two Duplicates of the sample. The button of each keeps it, or
// gives it back once it is kept.
const PLACE = 20;
const OTHER_PLACE = 21;
const PLACES = [PLACE, OTHER_PLACE];

// The Kept duplicates as the consumer shows them, in the order chosen, and the
// sample's New rows and skipped Duplicates with none, one and two of them.
const NONE_KEPT = '[]';
const PLACE_KEPT = '[20]';
const BOTH_KEPT = '[21,20]';
const OTHER_PLACE_JOINED = '[20,21]';
const FIGURES_NONE_KEPT = '20 new, 5 skipped';
const FIGURES_ONE_KEPT = '21 new, 4 skipped';
const FIGURES_BOTH_KEPT = '22 new, 3 skipped';

type Shown = { file: string; preview: string };

const NOTHING: Shown = { file: NONE, preview: NONE };
const GIRO_SHOWN: Shown = {
  file: 'Invented_Giro.csv, 256 bytes',
  preview: '25 rows',
};
const SAVINGS_SHOWN: Shown = {
  file: 'Invented_Savings.CSV, 7 bytes',
  preview: '27 rows',
};
// The first file with the answer to a later change of its choice.
const GIRO_ASKED_AGAIN: Shown = {
  file: 'Invented_Giro.csv, 256 bytes',
  preview: '27 rows',
};

// A file with a name and a size whose bytes the browser cannot read: every way
// to read it fails, as it is no real Blob.
function createUnreadableFile(name: string, size: number): File {
  return Object.create(File.prototype, {
    name: { value: name },
    size: { value: size },
  }) as File;
}

// What holds back the bytes of HELD_FILE in the running story.
let reading: Hold;

// A file whose bytes arrive only once the running story releases them.
function createHeldFile(name: string, content: Uint8Array<ArrayBuffer>): File {
  return Object.assign(new File([content], name), {
    arrayBuffer: async () => {
      await reading.released;
      return content.slice().buffer;
    },
  });
}

function formatMapping(mapping: ColumnMapping): string {
  const { date, amount, merchant, purpose, balance } = mapping;
  return [date, amount, merchant, purpose, balance]
    .map((column) => (column === null ? NONE : String(column)))
    .join(', ');
}

function formatFigures({ newCount, skippedCount }: ImportPreview): string {
  return `${String(newCount)} new, ${String(skippedCount)} skipped`;
}

function nameKeepButton(place: number): string {
  return `Import row ${String(place)} anyway`;
}

function togglePlace(places: readonly number[], place: number): number[] {
  return places.includes(place)
    ? places.filter((kept) => kept !== place)
    : [...places, place];
}

type FileChooserProps = { startAccountId: string | null };

function FileChooser({ startAccountId }: FileChooserProps) {
  const {
    accountId,
    file,
    mapping,
    preview,
    profileName,
    isCurrent,
    keptDuplicates,
    chooseFile,
    chooseAccount,
    chooseMapping,
    chooseDuplicates,
    removeFile,
    startAgain,
  } = useImportPreview(startAccountId);
  return (
    <div>
      {FILES.map((choice) => (
        <button
          key={choice.name}
          type="button"
          onClick={() => {
            chooseFile(choice);
          }}
        >
          {choice.name}
        </button>
      ))}
      {ACCOUNT_IDS.map((id) => (
        <button
          key={id}
          type="button"
          onClick={() => {
            chooseAccount(id);
          }}
        >
          {id}
        </button>
      ))}
      <button
        type="button"
        onClick={() => {
          chooseMapping(CHOSEN_MAPPING);
        }}
      >
        {CHOOSE_MAPPING}
      </button>
      {PLACES.map((place) => (
        <button
          key={place}
          type="button"
          onClick={() => {
            chooseDuplicates(togglePlace(keptDuplicates, place));
          }}
        >
          {nameKeepButton(place)}
        </button>
      ))}
      <button type="button" onClick={removeFile}>
        {REMOVE_FILE}
      </button>
      <button type="button" onClick={startAgain}>
        {START_AGAIN}
      </button>
      <p role="status" aria-label={ACCOUNT}>
        {accountId ?? NONE}
      </p>
      <p role="status" aria-label={PROFILE}>
        {profileName ?? NONE}
      </p>
      <p role="status" aria-label={FILE}>
        {file === null ? NONE : `${file.name}, ${String(file.size)} bytes`}
      </p>
      <p role="status" aria-label={PREVIEW}>
        {preview === null ? NONE : `${String(preview.rowCount)} rows`}
      </p>
      <p role="status" aria-label={MAPPING}>
        {mapping ? formatMapping(mapping) : NONE}
      </p>
      <p role="status" aria-label={CURRENT}>
        {String(isCurrent)}
      </p>
      <p role="status" aria-label={KEPT}>
        {JSON.stringify(keptDuplicates)}
      </p>
      <p role="status" aria-label={FIGURES}>
        {preview === null ? NONE : formatFigures(preview)}
      </p>
    </div>
  );
}

// The consumer, which its button takes away; the snackbars stay.
function UnmountableChooser(props: FileChooserProps) {
  const [isShown, setIsShown] = useState(true);
  return isShown ? (
    <>
      <button
        type="button"
        onClick={() => {
          setIsShown(false);
        }}
      >
        {UNMOUNT}
      </button>
      <FileChooser {...props} />
    </>
  ) : null;
}

const noop = (): void => undefined;

// Each error alone in the snackbar stack, hidden, in the tone it has to have.
function References() {
  return (
    <>
      {ERRORS.map(({ id, title, message }) => (
        <div hidden key={id} data-testid={id}>
          <SnackbarHost
            items={[{ id, tone: 'error', title, message }]}
            onDismiss={noop}
          />
        </div>
      ))}
    </>
  );
}

function shownText(canvasElement: HTMLElement, name: string): string | null {
  return within(canvasElement).getByRole('status', { name }).textContent;
}

async function expectShown(
  canvasElement: HTMLElement,
  { file, preview }: Shown,
): Promise<void> {
  await expect(shownText(canvasElement, FILE)).toBe(file);
  await expect(shownText(canvasElement, PREVIEW)).toBe(preview);
}

async function waitForShown(
  canvasElement: HTMLElement,
  shown: Shown,
): Promise<void> {
  await waitFor(async () => {
    await expectShown(canvasElement, shown);
  });
}

async function chooseFile(
  canvasElement: HTMLElement,
  file: File,
): Promise<void> {
  await userEvent.click(
    within(canvasElement).getByRole('button', { name: file.name }),
  );
}

// The Fake bridge of the running story; a story replaces it for a second file.
let bridge: FakeBridge;

async function waitForOneRequest(): Promise<void> {
  await waitFor(async () => {
    await expect(bridge.requests).toHaveLength(1);
  });
}

// The one request sent is the file's: its account, its name and bytes, the
// mapping and the Kept duplicates, none of either unless given, and Today.
async function expectOneRequest(
  accountId: string,
  name: string,
  content: Uint8Array,
  mapping: ColumnMapping | null = null,
  keptDuplicates: number[] = [],
): Promise<void> {
  await expectRequests(
    askedPreview(accountId, name, content, mapping, keptDuplicates),
  );
}

type Sent = { channel: string; request: unknown };

function askedDetection(name: string, content: Uint8Array): Sent {
  return { channel: 'import:detect', request: { file: { name, content } } };
}

function askedPreview(
  accountId: string,
  name: string,
  content: Uint8Array,
  mapping: ColumnMapping | null = null,
  keptDuplicates: number[] = [],
): Sent {
  return {
    channel: 'import:preview',
    request: {
      accountId,
      file: { name, content },
      mapping,
      keptDuplicates,
      today: '2026-10-26',
    },
  };
}

// The requests of the installed Fake bridge, these alone and in this order.
async function expectRequests(...sent: Sent[]): Promise<void> {
  await expect(bridge.requests).toStrictEqual(sent);
}

async function clickButton(
  canvasElement: HTMLElement,
  name: string,
): Promise<void> {
  await userEvent.click(within(canvasElement).getByRole('button', { name }));
}

// From here on a request is answered with the preview, or with null, once the
// story releases it.
function holdNextAnswer(preview: ImportPreview | null): void {
  bridge = installFakeBridge(answerImport(preview), {
    pending: ['import:preview'],
  });
}

// From here on a request fails, once the story releases it.
function holdNextFailure(): void {
  bridge = installFakeBridge(
    {
      'import:preview': () => {
        throw new Error('the held request fails');
      },
    },
    { pending: ['import:preview'] },
  );
}

async function waitForCurrent(canvasElement: HTMLElement): Promise<void> {
  await waitFor(async () => {
    await expect(shownText(canvasElement, CURRENT), CURRENT).toBe('true');
  });
}

// Rejections nobody handled while the running story was open.
const unhandledRejections: unknown[] = [];

// Records every rejection nobody handled from now on; the returned cleanup
// stops it.
function recordUnhandledRejections(): () => void {
  unhandledRejections.length = 0;
  const record = (event: PromiseRejectionEvent): void => {
    unhandledRejections.push(event.reason);
  };
  window.addEventListener('unhandledrejection', record);
  return () => {
    window.removeEventListener('unhandledrejection', record);
  };
}

// Two tasks: a rejection nobody handled has been reported, and any update React
// made has rendered.
async function settle(): Promise<void> {
  for (let task = 0; task < 2; task += 1) {
    await new Promise((resolve) => {
      setTimeout(resolve, 0);
    });
  }
}

// Shows the first file with its answer: the good file a bad one must not
// replace.
async function showGiroFile(canvasElement: HTMLElement): Promise<void> {
  await chooseFile(canvasElement, GIRO_FILE);
  await waitForShown(canvasElement, GIRO_SHOWN);
}

// The first file and its answer still stand, and no rejection went unhandled.
async function expectGiroFileKept(canvasElement: HTMLElement): Promise<void> {
  await settle();
  await expectShown(canvasElement, GIRO_SHOWN);
  await expect(unhandledRejections).toEqual([]);
}

function listTexts({ title, message }: ImportError): string[] {
  return message === undefined ? [title] : [title, message];
}

// The error is the only snackbar, with its texts and in its tone.
async function waitForOnlyError(
  canvasElement: HTMLElement,
  error: ImportError,
): Promise<void> {
  await waitForSnackbars(canvasElement, listTexts(error));
  await expect(
    findNotifications(canvasElement).isEqualNode(
      findReference(canvasElement, error.id),
    ),
    'the error as SnackbarHost shows it',
  ).toBe(true);
}

// Counted, never compared: a request may hold the bytes of a large file.
async function expectNoRequest(): Promise<void> {
  await expect(bridge.requests.length, 'the requests sent').toBe(0);
}

// The first file chosen is refused for good: once anything it started has
// ended, its error is the only snackbar and no file shows.
async function expectFirstFileRefused(
  canvasElement: HTMLElement,
  error: ImportError,
): Promise<void> {
  await settle();
  await waitForOnlyError(canvasElement, error);
  await expectShown(canvasElement, NOTHING);
  await expect(unhandledRejections).toEqual([]);
}

// Shows two snackbars of others and an earlier error under the hook's key.
async function showOthers(canvasElement: HTMLElement): Promise<void> {
  await userEvent.click(
    within(canvasElement).getByRole('button', { name: SHOW_OTHERS }),
  );
  await waitForSnackbars(canvasElement, [
    OTHER_TITLE,
    OTHER_KEYED_TITLE,
    EARLIER_TITLE,
  ]);
}

const meta = {
  title: 'Hooks/useImportPreview',
  args: { startAccountId: ACCOUNT_ID },
  beforeEach: () => {
    bridge = installFakeBridge(answerImport(SAMPLE_PREVIEW));
    reading = holdAnswer();
    return recordUnhandledRejections();
  },
  render: (args) => (
    <TodayProvider today={TODAY}>
      <SnackbarsProvider>
        <UnmountableChooser {...args} />
        <OtherSnackbars earlierKey={IMPORT_ERROR_KEY} />
        <Notifications />
      </SnackbarsProvider>
      <References />
    </TodayProvider>
  ),
} satisfies Meta<FileChooserProps>;

export default meta;

type Story = StoryObj<typeof meta>;

// Before the first file: the account it started with, and nothing asked.
export const NoFile: Story = {
  play: async ({ canvasElement }) => {
    await settle();

    await expect(shownText(canvasElement, ACCOUNT)).toBe(ACCOUNT_ID);
    await expectShown(canvasElement, NOTHING);
    await expect(bridge.requests).toEqual([]);
  },
};

// One request with the file's own bytes, then its name and size with its
// answer.
export const FileAnswered: Story = {
  play: async ({ canvasElement }) => {
    await chooseFile(canvasElement, GIRO_FILE);

    await waitForShown(canvasElement, GIRO_SHOWN);
    await expect(shownText(canvasElement, ACCOUNT)).toBe(ACCOUNT_ID);
    await expectOneRequest(ACCOUNT_ID, 'Invented_Giro.csv', GIRO_BYTES);
  },
};

// Neither the file nor a preview shows until the answer has arrived.
export const AnswerPending: Story = {
  beforeEach: () => {
    bridge = installFakeBridge(answerImport(SAMPLE_PREVIEW), {
      pending: ['import:preview'],
    });
  },
  play: async ({ canvasElement }) => {
    await chooseFile(canvasElement, GIRO_FILE);
    await waitForOneRequest();
    await settle();

    await expectShown(canvasElement, NOTHING);

    bridge.release('import:preview');

    await waitForShown(canvasElement, GIRO_SHOWN);
  },
};

// The first file and its preview stay until the second file's answer has
// arrived, then both change.
export const SecondAnswerPending: Story = {
  play: async ({ canvasElement }) => {
    await showGiroFile(canvasElement);

    bridge = installFakeBridge(answerImport(PENDING_PREVIEW), {
      pending: ['import:preview'],
    });
    await chooseFile(canvasElement, SAVINGS_FILE);
    await waitForOneRequest();
    await settle();

    await expectShown(canvasElement, GIRO_SHOWN);

    bridge.release('import:preview');

    await waitForShown(canvasElement, SAVINGS_SHOWN);
  },
};

// A name in ".CSV" is asked for like any other, and sent as it is written.
export const UpperCaseName: Story = {
  beforeEach: () => {
    bridge = installFakeBridge(answerImport(PENDING_PREVIEW));
  },
  play: async ({ canvasElement }) => {
    await chooseFile(canvasElement, SAVINGS_FILE);

    await waitForShown(canvasElement, SAVINGS_SHOWN);
    await expectOneRequest(ACCOUNT_ID, 'Invented_Savings.CSV', SAVINGS_BYTES);
  },
};

// Chooses a file whose name does not end in ".csv" after a good one: nothing is
// asked, and the good one stays.
async function expectRefused(
  canvasElement: HTMLElement,
  file: File,
): Promise<void> {
  await showGiroFile(canvasElement);

  bridge = installFakeBridge(answerImport(PENDING_PREVIEW));
  await chooseFile(canvasElement, file);
  // As long as reading the file would take.
  await file.arrayBuffer();

  await expectGiroFileKept(canvasElement);
  await expect(bridge.requests).toEqual([]);
}

export const OtherExtensionRefused: Story = {
  play: async ({ canvasElement }) => {
    await expectRefused(canvasElement, PDF_FILE);
  },
};

export const NoExtensionRefused: Story = {
  play: async ({ canvasElement }) => {
    await expectRefused(canvasElement, NO_EXTENSION_FILE);
  },
};

// The answer null, for content that is no CSV, keeps the file before it.
export const NullAnswer: Story = {
  play: async ({ canvasElement }) => {
    await showGiroFile(canvasElement);

    bridge = installFakeBridge(answerImport(null));
    await chooseFile(canvasElement, SAVINGS_FILE);
    await waitForOneRequest();

    await expectGiroFileKept(canvasElement);
  },
};

export const FailedRequest: Story = {
  play: async ({ canvasElement }) => {
    await showGiroFile(canvasElement);

    bridge = installFakeBridge({}, { failing: ['import:preview'] });
    await chooseFile(canvasElement, SAVINGS_FILE);
    await waitForOneRequest();

    await expectGiroFileKept(canvasElement);
  },
};

// A file whose bytes cannot be read is never asked for and keeps the one before
// it.
export const UnreadableFile: Story = {
  play: async ({ canvasElement }) => {
    await showGiroFile(canvasElement);

    bridge = installFakeBridge(answerImport(PENDING_PREVIEW));
    await chooseFile(canvasElement, UNREADABLE_FILE);

    await expectGiroFileKept(canvasElement);
    await expect(bridge.requests).toEqual([]);
  },
};

// Without any account the hook asks all the same, and main's refusal is a
// failure like any other.
export const NoAccount: Story = {
  args: { startAccountId: '' },
  beforeEach: () => {
    bridge = installFakeBridge({}, { failing: ['import:preview'] });
  },
  play: async ({ canvasElement }) => {
    await chooseFile(canvasElement, GIRO_FILE);
    await waitForOneRequest();
    await settle();

    await expectOneRequest('', 'Invented_Giro.csv', GIRO_BYTES);
    await expect(shownText(canvasElement, ACCOUNT)).toBe('');
    await expectShown(canvasElement, NOTHING);
    await expect(unhandledRejections).toEqual([]);
  },
};

export const OtherExtensionError: Story = {
  play: async ({ canvasElement }) => {
    await chooseFile(canvasElement, PDF_FILE);
    // As long as reading the file would take.
    await PDF_FILE.arrayBuffer();

    await expectFirstFileRefused(canvasElement, PDF_ERROR);
    await expectNoRequest();
  },
};

export const NullAnswerError: Story = {
  beforeEach: () => {
    bridge = installFakeBridge(answerImport(null));
  },
  play: async ({ canvasElement }) => {
    await chooseFile(canvasElement, SAVINGS_FILE);
    await waitForOneRequest();

    await expectFirstFileRefused(canvasElement, NULL_ANSWER_ERROR);
  },
};

// One byte over the limit.
export const TooLargeError: Story = {
  play: async ({ canvasElement }) => {
    await chooseFile(canvasElement, TOO_LARGE_FILE);
    // As long as reading the file would take.
    await TOO_LARGE_FILE.arrayBuffer();

    await expectFirstFileRefused(canvasElement, TOO_LARGE_ERROR);
    await expectNoRequest();
  },
};

// Reading this one would fail and show the title alone.
export const TooLargeNeverRead: Story = {
  play: async ({ canvasElement }) => {
    await chooseFile(canvasElement, UNREAD_LARGE_FILE);

    await expectFirstFileRefused(canvasElement, UNREAD_LARGE_ERROR);
  },
};

// Too large and no ".csv": the error is that of a file that is no CSV.
export const TooLargeOtherExtension: Story = {
  play: async ({ canvasElement }) => {
    await chooseFile(canvasElement, UNREAD_LARGE_PDF_FILE);

    await expectFirstFileRefused(canvasElement, UNREAD_LARGE_PDF_ERROR);
  },
};

// A file of exactly the limit is asked about like any other.
export const LargestFileAnswered: Story = {
  play: async ({ canvasElement }) => {
    await chooseFile(canvasElement, LARGEST_FILE);

    await waitForShown(canvasElement, {
      file: 'Invented_Largest.csv, 5242880 bytes',
      preview: '25 rows',
    });
    await expect(bridge.requests.length, 'the requests sent').toBe(1);
  },
};

export const FailedRequestError: Story = {
  beforeEach: () => {
    bridge = installFakeBridge({}, { failing: ['import:preview'] });
  },
  play: async ({ canvasElement }) => {
    await chooseFile(canvasElement, SAVINGS_FILE);
    await waitForOneRequest();

    await expectFirstFileRefused(canvasElement, FAILED_REQUEST_ERROR);
  },
};

export const UnreadableFileError: Story = {
  play: async ({ canvasElement }) => {
    await chooseFile(canvasElement, UNREADABLE_FILE);

    await expectFirstFileRefused(canvasElement, UNREADABLE_ERROR);
    await expectNoRequest();
  },
};

// The error shows beside the good file and its preview, which stay.
export const BadFileAfterGoodFile: Story = {
  play: async ({ canvasElement }) => {
    await showGiroFile(canvasElement);
    await chooseFile(canvasElement, UNREAD_LARGE_FILE);
    await settle();

    await waitForOnlyError(canvasElement, UNREAD_LARGE_ERROR);
    await expectGiroFileKept(canvasElement);
  },
};

// Each bad file's error takes the place of the one before it, whoever showed
// that, and leaves the snackbars of others.
export const SecondBadFile: Story = {
  beforeEach: () => {
    bridge = installFakeBridge({}, { failing: ['import:preview'] });
  },
  play: async ({ canvasElement }) => {
    await showOthers(canvasElement);
    await chooseFile(canvasElement, PDF_FILE);
    await waitForSnackbars(canvasElement, [
      OTHER_TITLE,
      OTHER_KEYED_TITLE,
      ...listTexts(PDF_ERROR),
    ]);
    await chooseFile(canvasElement, SAVINGS_FILE);

    await waitForSnackbars(canvasElement, [
      OTHER_TITLE,
      OTHER_KEYED_TITLE,
      ...listTexts(FAILED_REQUEST_ERROR),
    ]);
  },
};

// The error is found by its key, and the snackbars of others stay.
export const GoodFileRemovesError: Story = {
  play: async ({ canvasElement }) => {
    await showOthers(canvasElement);
    await showGiroFile(canvasElement);

    await waitForSnackbars(canvasElement, [OTHER_TITLE, OTHER_KEYED_TITLE]);
  },
};

// A file is read well once it is answered: until then the error stays.
export const ErrorUntilAnswered: Story = {
  beforeEach: () => {
    bridge = installFakeBridge(answerImport(SAMPLE_PREVIEW), {
      pending: ['import:preview'],
    });
  },
  play: async ({ canvasElement }) => {
    await chooseFile(canvasElement, PDF_FILE);
    await waitForOnlyError(canvasElement, PDF_ERROR);
    await chooseFile(canvasElement, GIRO_FILE);
    await waitForOneRequest();
    await settle();

    await expect(readTexts(findNotifications(canvasElement))).toEqual(
      listTexts(PDF_ERROR),
    );

    bridge.release('import:preview');

    await waitForShown(canvasElement, GIRO_SHOWN);
    await waitForSnackbars(canvasElement, []);
  },
};

async function expectText(
  canvasElement: HTMLElement,
  name: string,
  text: string,
): Promise<void> {
  await expect(shownText(canvasElement, name), name).toBe(text);
}

// Shows the first file with the answer to the mapping the user chose for it.
async function showChosenMapping(canvasElement: HTMLElement): Promise<void> {
  await showGiroFile(canvasElement);
  await clickButton(canvasElement, CHOOSE_MAPPING);
  await waitForCurrent(canvasElement);
  await expectText(canvasElement, MAPPING, CHOSEN_COLUMNS);
}

// Nothing is asked without a file; the file chosen later is asked about for the
// account chosen before it.
export const OtherAccountWithoutFile: Story = {
  play: async ({ canvasElement }) => {
    await clickButton(canvasElement, OTHER_ACCOUNT_ID);

    await expectText(canvasElement, ACCOUNT, OTHER_ACCOUNT_ID);
    await settle();
    await expectShown(canvasElement, NOTHING);
    await expect(bridge.requests).toEqual([]);

    await chooseFile(canvasElement, GIRO_FILE);
    await waitForShown(canvasElement, GIRO_SHOWN);
    await expectOneRequest(OTHER_ACCOUNT_ID, 'Invented_Giro.csv', GIRO_BYTES);
  },
};

// The account changes at once, the preview and its mapping with the answer.
export const OtherAccountWithFile: Story = {
  play: async ({ canvasElement }) => {
    await showGiroFile(canvasElement);
    await expectText(canvasElement, CURRENT, 'true');

    holdNextAnswer(OTHER_PREVIEW);
    await clickButton(canvasElement, OTHER_ACCOUNT_ID);

    await expectText(canvasElement, ACCOUNT, OTHER_ACCOUNT_ID);
    await expectText(canvasElement, CURRENT, 'false');
    await waitForOneRequest();
    await settle();
    await expectOneRequest(OTHER_ACCOUNT_ID, 'Invented_Giro.csv', GIRO_BYTES);
    await expectShown(canvasElement, GIRO_SHOWN);
    await expectText(canvasElement, MAPPING, SAMPLE_COLUMNS);
    await expectText(canvasElement, CURRENT, 'false');

    bridge.release('import:preview');

    await waitForCurrent(canvasElement);
    await expectShown(canvasElement, GIRO_ASKED_AGAIN);
    await expectText(canvasElement, MAPPING, OTHER_COLUMNS);
    await expectText(canvasElement, ACCOUNT, OTHER_ACCOUNT_ID);
  },
};

export const OtherAccountKeepsMapping: Story = {
  play: async ({ canvasElement }) => {
    await showChosenMapping(canvasElement);

    holdNextAnswer(OTHER_PREVIEW);
    await clickButton(canvasElement, OTHER_ACCOUNT_ID);

    await expectText(canvasElement, MAPPING, CHOSEN_COLUMNS);
    await waitForOneRequest();
    await settle();
    await expectOneRequest(
      OTHER_ACCOUNT_ID,
      'Invented_Giro.csv',
      GIRO_BYTES,
      CHOSEN_MAPPING,
    );

    bridge.release('import:preview');

    await waitForCurrent(canvasElement);
    await expectShown(canvasElement, GIRO_ASKED_AGAIN);
    await expectText(canvasElement, MAPPING, CHOSEN_COLUMNS);
  },
};

// The answer's mapping at first; the chosen one at once, its figures with the
// answer.
export const MappingWithFile: Story = {
  play: async ({ canvasElement }) => {
    await expectText(canvasElement, MAPPING, NONE);
    await showGiroFile(canvasElement);
    await expectText(canvasElement, MAPPING, SAMPLE_COLUMNS);

    holdNextAnswer(OTHER_PREVIEW);
    await clickButton(canvasElement, CHOOSE_MAPPING);

    await expectText(canvasElement, MAPPING, CHOSEN_COLUMNS);
    await expectText(canvasElement, CURRENT, 'false');
    await waitForOneRequest();
    await settle();
    await expectOneRequest(
      ACCOUNT_ID,
      'Invented_Giro.csv',
      GIRO_BYTES,
      CHOSEN_MAPPING,
    );
    await expectShown(canvasElement, GIRO_SHOWN);
    await expectText(canvasElement, CURRENT, 'false');

    bridge.release('import:preview');

    await waitForCurrent(canvasElement);
    await expectShown(canvasElement, GIRO_ASKED_AGAIN);
    await expectText(canvasElement, MAPPING, CHOSEN_COLUMNS);
  },
};

// The mapping is asked about for the account chosen before it.
export const MappingAfterOtherAccount: Story = {
  play: async ({ canvasElement }) => {
    await showGiroFile(canvasElement);
    await clickButton(canvasElement, OTHER_ACCOUNT_ID);
    await waitForCurrent(canvasElement);

    bridge = installFakeBridge(answerImport(OTHER_PREVIEW));
    await clickButton(canvasElement, CHOOSE_MAPPING);

    await waitForShown(canvasElement, GIRO_ASKED_AGAIN);
    await expectText(canvasElement, ACCOUNT, OTHER_ACCOUNT_ID);
    await expectOneRequest(
      OTHER_ACCOUNT_ID,
      'Invented_Giro.csv',
      GIRO_BYTES,
      CHOSEN_MAPPING,
    );
  },
};

// Without a file a mapping shows at once and is sent neither then nor with the
// first file, which has none of its own.
export const MappingWithoutFile: Story = {
  play: async ({ canvasElement }) => {
    await clickButton(canvasElement, CHOOSE_MAPPING);

    await expectText(canvasElement, MAPPING, CHOSEN_COLUMNS);
    await settle();
    await expect(bridge.requests).toEqual([]);

    await chooseFile(canvasElement, GIRO_FILE);
    await waitForShown(canvasElement, GIRO_SHOWN);
    await expectOneRequest(ACCOUNT_ID, 'Invented_Giro.csv', GIRO_BYTES);
    await expectText(canvasElement, MAPPING, SAMPLE_COLUMNS);
  },
};

export const FirstFileCurrent: Story = {
  beforeEach: () => {
    holdNextAnswer(SAMPLE_PREVIEW);
  },
  play: async ({ canvasElement }) => {
    await chooseFile(canvasElement, GIRO_FILE);
    await waitForOneRequest();
    await settle();

    await expectText(canvasElement, CURRENT, 'false');

    bridge.release('import:preview');

    await waitForCurrent(canvasElement);
    await expectShown(canvasElement, GIRO_SHOWN);
  },
};

// Another file is asked about without the mapping chosen for the one before it.
export const NewFileWithoutOldMapping: Story = {
  play: async ({ canvasElement }) => {
    await showChosenMapping(canvasElement);

    holdNextAnswer(OTHER_PREVIEW);
    await chooseFile(canvasElement, SAVINGS_FILE);
    await waitForOneRequest();
    await settle();

    await expectOneRequest(ACCOUNT_ID, 'Invented_Savings.CSV', SAVINGS_BYTES);
    await expectText(canvasElement, CURRENT, 'false');

    bridge.release('import:preview');

    await waitForCurrent(canvasElement);
    await expectShown(canvasElement, SAVINGS_SHOWN);
    await expectText(canvasElement, MAPPING, OTHER_COLUMNS);
  },
};

// A later change asks about the newest file, not the first one.
export const OtherAccountAfterSecondFile: Story = {
  play: async ({ canvasElement }) => {
    await showChosenMapping(canvasElement);
    await chooseFile(canvasElement, SAVINGS_FILE);
    await waitForCurrent(canvasElement);

    bridge = installFakeBridge(answerImport(OTHER_PREVIEW));
    await clickButton(canvasElement, OTHER_ACCOUNT_ID);

    await waitForShown(canvasElement, SAVINGS_SHOWN);
    await expectOneRequest(
      OTHER_ACCOUNT_ID,
      'Invented_Savings.CSV',
      SAVINGS_BYTES,
    );
  },
};

// The file is the one chosen, also while its own answer is still missing.
export const OtherAccountWhileFilePending: Story = {
  play: async ({ canvasElement }) => {
    await showChosenMapping(canvasElement);

    holdNextAnswer(OTHER_PREVIEW);
    await chooseFile(canvasElement, SAVINGS_FILE);
    await waitForOneRequest();
    await clickButton(canvasElement, OTHER_ACCOUNT_ID);

    await waitFor(async () => {
      await expect(bridge.requests).toHaveLength(2);
    });
    await expect(bridge.requests[1]?.request).toStrictEqual({
      accountId: OTHER_ACCOUNT_ID,
      file: { name: 'Invented_Savings.CSV', content: SAVINGS_BYTES },
      mapping: null,
      keptDuplicates: [],
      today: '2026-10-26',
    });
  },
};

// The preview is out of date from the choice on, before anything is asked.
export const FileBeingRead: Story = {
  play: async ({ canvasElement }) => {
    await showGiroFile(canvasElement);
    await expectText(canvasElement, CURRENT, 'true');

    bridge = installFakeBridge(answerImport(OTHER_PREVIEW));
    await chooseFile(canvasElement, HELD_FILE);
    await settle();

    await expectText(canvasElement, CURRENT, 'false');
    await expect(bridge.requests).toEqual([]);

    reading.release();

    await waitForCurrent(canvasElement);
    await expectShown(canvasElement, {
      file: 'Invented_Held.csv, 7 bytes',
      preview: '27 rows',
    });
  },
};

// Shows the first file with another account and a mapping, both chosen, then
// clicks the button that drops the file: only the account given is left.
async function dropFile(
  canvasElement: HTMLElement,
  button: string,
  accountId: string,
): Promise<void> {
  await showChosenMapping(canvasElement);
  await clickButton(canvasElement, OTHER_ACCOUNT_ID);
  await waitForCurrent(canvasElement);
  await expectText(canvasElement, ACCOUNT, OTHER_ACCOUNT_ID);

  bridge = installFakeBridge(answerImport(OTHER_PREVIEW));
  await clickButton(canvasElement, button);
  await settle();

  await expectShown(canvasElement, NOTHING);
  await expectText(canvasElement, MAPPING, NONE);
  await expectText(canvasElement, ACCOUNT, accountId);
}

// The next file is asked about for the account left, without a mapping.
async function expectAskedAfresh(
  canvasElement: HTMLElement,
  accountId: string,
): Promise<void> {
  await chooseFile(canvasElement, SAVINGS_FILE);
  await waitForShown(canvasElement, SAVINGS_SHOWN);
  await expectOneRequest(accountId, 'Invented_Savings.CSV', SAVINGS_BYTES);
  await expectText(canvasElement, MAPPING, OTHER_COLUMNS);
}

export const FileRemoved: Story = {
  play: async ({ canvasElement }) => {
    await dropFile(canvasElement, REMOVE_FILE, OTHER_ACCOUNT_ID);

    await expectAskedAfresh(canvasElement, OTHER_ACCOUNT_ID);
  },
};

export const StartedAgain: Story = {
  play: async ({ canvasElement }) => {
    await dropFile(canvasElement, START_AGAIN, ACCOUNT_ID);

    await expectAskedAfresh(canvasElement, ACCOUNT_ID);
  },
};

// No file is left behind for a later account to be asked about.
export const OtherAccountAfterRemoval: Story = {
  play: async ({ canvasElement }) => {
    await dropFile(canvasElement, REMOVE_FILE, OTHER_ACCOUNT_ID);
    await clickButton(canvasElement, ACCOUNT_ID);
    await settle();

    await expectText(canvasElement, ACCOUNT, ACCOUNT_ID);
    await expectShown(canvasElement, NOTHING);
    await expect(bridge.requests).toEqual([]);
  },
};

export const OtherAccountAfterStart: Story = {
  play: async ({ canvasElement }) => {
    await dropFile(canvasElement, START_AGAIN, ACCOUNT_ID);
    await clickButton(canvasElement, OTHER_ACCOUNT_ID);
    await settle();

    await expectText(canvasElement, ACCOUNT, OTHER_ACCOUNT_ID);
    await expectShown(canvasElement, NOTHING);
    await expect(bridge.requests).toEqual([]);
  },
};

async function clickKeep(
  canvasElement: HTMLElement,
  place: number,
): Promise<void> {
  await clickButton(canvasElement, nameKeepButton(place));
}

// Shows the first file with one Kept duplicate and the answer to it.
async function showKeptDuplicate(canvasElement: HTMLElement): Promise<void> {
  await showGiroFile(canvasElement);
  await expectText(canvasElement, KEPT, NONE_KEPT);
  await clickKeep(canvasElement, PLACE);
  await waitForCurrent(canvasElement);
  await expectText(canvasElement, KEPT, PLACE_KEPT);
  await expectText(canvasElement, FIGURES, FIGURES_ONE_KEPT);
}

// Every Duplicate is skipped until the user says otherwise.
export const NoneKeptAtFirst: Story = {
  play: async ({ canvasElement }) => {
    await expectText(canvasElement, KEPT, NONE_KEPT);

    await showGiroFile(canvasElement);

    await expectText(canvasElement, KEPT, NONE_KEPT);
    await expectText(canvasElement, FIGURES, FIGURES_NONE_KEPT);
  },
};

// The Kept duplicate shows at once and is asked about with everything chosen
// before it; its figures come with the answer.
export const DuplicateKept: Story = {
  play: async ({ canvasElement }) => {
    await showChosenMapping(canvasElement);
    await clickButton(canvasElement, OTHER_ACCOUNT_ID);
    await waitForCurrent(canvasElement);
    await expectText(canvasElement, KEPT, NONE_KEPT);

    holdNextAnswer(SAMPLE_PREVIEW);
    await clickKeep(canvasElement, PLACE);

    await expectText(canvasElement, KEPT, PLACE_KEPT);
    await expectText(canvasElement, CURRENT, 'false');
    await waitForOneRequest();
    await settle();
    await expectOneRequest(
      OTHER_ACCOUNT_ID,
      'Invented_Giro.csv',
      GIRO_BYTES,
      CHOSEN_MAPPING,
      [PLACE],
    );
    await expectText(canvasElement, FIGURES, FIGURES_NONE_KEPT);
    await expectText(canvasElement, CURRENT, 'false');

    bridge.release('import:preview');

    await waitForCurrent(canvasElement);
    await expectText(canvasElement, FIGURES, FIGURES_ONE_KEPT);
    await expectText(canvasElement, KEPT, PLACE_KEPT);
  },
};

// The second choice starts from the first one, which has no answer yet.
export const SecondDuplicateKept: Story = {
  play: async ({ canvasElement }) => {
    await showGiroFile(canvasElement);
    await expectText(canvasElement, KEPT, NONE_KEPT);

    holdNextAnswer(SAMPLE_PREVIEW);
    await clickKeep(canvasElement, OTHER_PLACE);
    await waitForOneRequest();
    await clickKeep(canvasElement, PLACE);

    await expectText(canvasElement, KEPT, BOTH_KEPT);
    await waitFor(async () => {
      await expect(bridge.requests).toHaveLength(2);
    });
    await expect(bridge.requests[1]?.request).toStrictEqual({
      accountId: ACCOUNT_ID,
      file: { name: 'Invented_Giro.csv', content: GIRO_BYTES },
      mapping: null,
      keptDuplicates: [OTHER_PLACE, PLACE],
      today: '2026-10-26',
    });
    await expectText(canvasElement, CURRENT, 'false');

    bridge.release('import:preview');

    await waitForCurrent(canvasElement);
    await expectText(canvasElement, FIGURES, FIGURES_BOTH_KEPT);
    await expectText(canvasElement, KEPT, BOTH_KEPT);
  },
};

export const KeptDuplicateGivenBack: Story = {
  play: async ({ canvasElement }) => {
    await showKeptDuplicate(canvasElement);

    holdNextAnswer(SAMPLE_PREVIEW);
    await clickKeep(canvasElement, PLACE);

    await expectText(canvasElement, KEPT, NONE_KEPT);
    await expectText(canvasElement, CURRENT, 'false');
    await waitForOneRequest();
    await settle();
    await expectOneRequest(ACCOUNT_ID, 'Invented_Giro.csv', GIRO_BYTES);
    await expectText(canvasElement, FIGURES, FIGURES_ONE_KEPT);

    bridge.release('import:preview');

    await waitForCurrent(canvasElement);
    await expectText(canvasElement, FIGURES, FIGURES_NONE_KEPT);
    await expectText(canvasElement, KEPT, NONE_KEPT);
  },
};

// Another account and another column: no Duplicate is kept from the choice on,
// and none comes back with the answer.
async function expectKeptResetAtOnce(
  canvasElement: HTMLElement,
  button: string,
  accountId: string,
  mapping: ColumnMapping | null,
): Promise<void> {
  await showKeptDuplicate(canvasElement);

  holdNextAnswer(SAMPLE_PREVIEW);
  await clickButton(canvasElement, button);

  await expectText(canvasElement, KEPT, NONE_KEPT);
  await waitForOneRequest();
  await settle();
  await expectOneRequest(accountId, 'Invented_Giro.csv', GIRO_BYTES, mapping);
  await expectText(canvasElement, KEPT, NONE_KEPT);

  bridge.release('import:preview');

  await waitForCurrent(canvasElement);
  await expectText(canvasElement, KEPT, NONE_KEPT);
  await expectText(canvasElement, FIGURES, FIGURES_NONE_KEPT);
}

export const OtherAccountResetsKept: Story = {
  play: async ({ canvasElement }) => {
    await expectKeptResetAtOnce(
      canvasElement,
      OTHER_ACCOUNT_ID,
      OTHER_ACCOUNT_ID,
      null,
    );
  },
};

export const OtherColumnResetsKept: Story = {
  play: async ({ canvasElement }) => {
    await expectKeptResetAtOnce(
      canvasElement,
      CHOOSE_MAPPING,
      ACCOUNT_ID,
      CHOSEN_MAPPING,
    );
  },
};

// The old file still shows with its Kept duplicate until the new one is
// answered, which is asked about without it.
export const OtherFileResetsKept: Story = {
  play: async ({ canvasElement }) => {
    await showKeptDuplicate(canvasElement);

    holdNextAnswer(PENDING_PREVIEW);
    await chooseFile(canvasElement, SAVINGS_FILE);
    await waitForOneRequest();
    await settle();

    await expectOneRequest(ACCOUNT_ID, 'Invented_Savings.CSV', SAVINGS_BYTES);
    await expectText(canvasElement, KEPT, PLACE_KEPT);
    await expectText(canvasElement, FIGURES, FIGURES_ONE_KEPT);

    bridge.release('import:preview');

    await waitForShown(canvasElement, SAVINGS_SHOWN);
    await expectText(canvasElement, KEPT, NONE_KEPT);
    await expectText(canvasElement, FIGURES, FIGURES_NONE_KEPT);
  },
};

// Another account resets them at once, also while another file is still to do
// so with its answer.
export const OtherAccountResetsKeptWhileFilePending: Story = {
  play: async ({ canvasElement }) => {
    await showKeptDuplicate(canvasElement);

    holdNextAnswer(PENDING_PREVIEW);
    await chooseFile(canvasElement, SAVINGS_FILE);
    await waitForOneRequest();
    await expectText(canvasElement, KEPT, PLACE_KEPT);
    await clickButton(canvasElement, OTHER_ACCOUNT_ID);

    await expectText(canvasElement, KEPT, NONE_KEPT);
  },
};

// Drops the file with its Kept duplicate: none is left, and none is sent with
// the next file.
async function expectKeptDropped(
  canvasElement: HTMLElement,
  button: string,
): Promise<void> {
  await showKeptDuplicate(canvasElement);

  bridge = installFakeBridge(answerImport(PENDING_PREVIEW));
  await clickButton(canvasElement, button);

  await expectText(canvasElement, KEPT, NONE_KEPT);
  await settle();
  await expect(bridge.requests).toEqual([]);

  await chooseFile(canvasElement, SAVINGS_FILE);
  await waitForShown(canvasElement, SAVINGS_SHOWN);
  await expectOneRequest(ACCOUNT_ID, 'Invented_Savings.CSV', SAVINGS_BYTES);
  await expectText(canvasElement, KEPT, NONE_KEPT);
}

export const FileRemovedWithKept: Story = {
  play: async ({ canvasElement }) => {
    await expectKeptDropped(canvasElement, REMOVE_FILE);
  },
};

export const StartedAgainWithKept: Story = {
  play: async ({ canvasElement }) => {
    await expectKeptDropped(canvasElement, START_AGAIN);
  },
};

// The request a story waits for, and the Kept duplicates shown meanwhile.
type Asked = {
  accountId: string;
  name: string;
  content: Uint8Array;
  mapping: ColumnMapping | null;
  keptMeanwhile: string;
};

// While the request just sent has no answer, a place names a row of an old list
// or of none: choosing it changes and sends nothing, then or with the answer.
// One chosen from the answer's list is sent.
async function expectChoiceIgnoredUntilAnswered(
  canvasElement: HTMLElement,
  { accountId, name, content, mapping, keptMeanwhile }: Asked,
): Promise<void> {
  await waitForOneRequest();
  await clickKeep(canvasElement, OTHER_PLACE);

  await expectText(canvasElement, KEPT, keptMeanwhile);
  await settle();
  await expectOneRequest(accountId, name, content, mapping);

  bridge.release('import:preview');

  await waitForCurrent(canvasElement);
  await expectText(canvasElement, KEPT, NONE_KEPT);

  bridge = installFakeBridge(answerImport(SAMPLE_PREVIEW));
  await clickKeep(canvasElement, PLACE);

  await expectText(canvasElement, KEPT, PLACE_KEPT);
  await waitForCurrent(canvasElement);
  await expectOneRequest(accountId, name, content, mapping, [PLACE]);
}

export const DuplicateWhileAccountPending: Story = {
  play: async ({ canvasElement }) => {
    await showKeptDuplicate(canvasElement);

    holdNextAnswer(SAMPLE_PREVIEW);
    await clickButton(canvasElement, OTHER_ACCOUNT_ID);

    await expectChoiceIgnoredUntilAnswered(canvasElement, {
      accountId: OTHER_ACCOUNT_ID,
      name: 'Invented_Giro.csv',
      content: GIRO_BYTES,
      mapping: null,
      keptMeanwhile: NONE_KEPT,
    });
  },
};

export const DuplicateWhileColumnPending: Story = {
  play: async ({ canvasElement }) => {
    await showKeptDuplicate(canvasElement);

    holdNextAnswer(SAMPLE_PREVIEW);
    await clickButton(canvasElement, CHOOSE_MAPPING);

    await expectChoiceIgnoredUntilAnswered(canvasElement, {
      accountId: ACCOUNT_ID,
      name: 'Invented_Giro.csv',
      content: GIRO_BYTES,
      mapping: CHOSEN_MAPPING,
      keptMeanwhile: NONE_KEPT,
    });
  },
};

// The old file's Kept duplicate still shows, but no other joins it.
export const DuplicateWhileFilePending: Story = {
  play: async ({ canvasElement }) => {
    await showKeptDuplicate(canvasElement);

    holdNextAnswer(SAMPLE_PREVIEW);
    await chooseFile(canvasElement, SAVINGS_FILE);

    await expectChoiceIgnoredUntilAnswered(canvasElement, {
      accountId: ACCOUNT_ID,
      name: 'Invented_Savings.CSV',
      content: SAVINGS_BYTES,
      mapping: null,
      keptMeanwhile: PLACE_KEPT,
    });
  },
};

export const DuplicateWhileFirstFilePending: Story = {
  play: async ({ canvasElement }) => {
    await expectText(canvasElement, KEPT, NONE_KEPT);

    holdNextAnswer(SAMPLE_PREVIEW);
    await chooseFile(canvasElement, GIRO_FILE);

    await expectChoiceIgnoredUntilAnswered(canvasElement, {
      accountId: ACCOUNT_ID,
      name: 'Invented_Giro.csv',
      content: GIRO_BYTES,
      mapping: null,
      keptMeanwhile: NONE_KEPT,
    });
  },
};

// Without a file nothing is kept, neither at once nor with the first file.
export const DuplicateWithoutFile: Story = {
  play: async ({ canvasElement }) => {
    await expectText(canvasElement, KEPT, NONE_KEPT);
    await clickKeep(canvasElement, PLACE);

    await expectText(canvasElement, KEPT, NONE_KEPT);

    await showGiroFile(canvasElement);
    await expectOneRequest(ACCOUNT_ID, 'Invented_Giro.csv', GIRO_BYTES);
    await expectText(canvasElement, KEPT, NONE_KEPT);
  },
};

// Once anything still on its way has arrived.
async function expectNoError(canvasElement: HTMLElement): Promise<void> {
  await settle();
  await expect(
    readTexts(findNotifications(canvasElement)),
    'the snackbars',
  ).toEqual([]);
  await expect(unhandledRejections).toEqual([]);
}

// Changes the account and then the mapping. The mapping is answered first, and
// what the story holds back for the account after it changes nothing.
async function expectNewerChangeStays(
  canvasElement: HTMLElement,
  holdOlder: () => void,
): Promise<void> {
  await showGiroFile(canvasElement);
  holdOlder();
  await clickButton(canvasElement, OTHER_ACCOUNT_ID);
  await waitForOneRequest();
  const older = bridge;

  bridge = installFakeBridge(answerImport(OTHER_PREVIEW));
  await clickButton(canvasElement, CHOOSE_MAPPING);
  await waitForShown(canvasElement, GIRO_ASKED_AGAIN);

  older.release('import:preview');

  await expectNoError(canvasElement);
  await expectShown(canvasElement, GIRO_ASKED_AGAIN);
  await expectText(canvasElement, CURRENT, 'true');
  await expectText(canvasElement, ACCOUNT, OTHER_ACCOUNT_ID);
  await expectText(canvasElement, MAPPING, CHOSEN_COLUMNS);
}

export const OlderAnswerLast: Story = {
  play: async ({ canvasElement }) => {
    await expectNewerChangeStays(canvasElement, () => {
      holdNextAnswer(SAMPLE_PREVIEW);
    });
  },
};

export const OlderFailureLast: Story = {
  play: async ({ canvasElement }) => {
    await expectNewerChangeStays(canvasElement, holdNextFailure);
  },
};

// The older file is no CSV, which its answer says only after the newer file's.
export const OlderNullAnswerLast: Story = {
  play: async ({ canvasElement }) => {
    holdNextAnswer(null);
    await chooseFile(canvasElement, SAVINGS_FILE);
    await waitForOneRequest();
    const older = bridge;

    bridge = installFakeBridge(answerImport(SAMPLE_PREVIEW));
    await showGiroFile(canvasElement);

    older.release('import:preview');

    await expectNoError(canvasElement);
    await expectShown(canvasElement, GIRO_SHOWN);
    await expectText(canvasElement, CURRENT, 'true');
  },
};

// The older file is asked about last, as its bytes arrive after the newer file's
// answer: the order is that of the choices, not of the requests.
export const OlderFileReadLast: Story = {
  play: async ({ canvasElement }) => {
    await chooseFile(canvasElement, HELD_FILE);

    bridge = installFakeBridge(answerImport(PENDING_PREVIEW));
    await chooseFile(canvasElement, SAVINGS_FILE);
    await waitForShown(canvasElement, SAVINGS_SHOWN);

    bridge = installFakeBridge(answerImport(SAMPLE_PREVIEW));
    reading.release();

    await expectNoError(canvasElement);
    await expectShown(canvasElement, SAVINGS_SHOWN);
    await expectText(canvasElement, CURRENT, 'true');
  },
};

// The answer for another account arrives while the bytes of a newer file are
// read. It is not the last answer either: the newer file fails, and the choice
// goes back to the one before both.
export const OlderAnswerWhileFileBeingRead: Story = {
  play: async ({ canvasElement }) => {
    await showGiroFile(canvasElement);
    holdNextAnswer(OTHER_PREVIEW);
    await clickButton(canvasElement, OTHER_ACCOUNT_ID);
    await waitForOneRequest();
    const older = bridge;

    bridge = installFakeBridge({}, { failing: ['import:preview'] });
    await chooseFile(canvasElement, HELD_FILE);
    older.release('import:preview');
    await settle();

    await expectShown(canvasElement, GIRO_SHOWN);
    await expectText(canvasElement, MAPPING, SAMPLE_COLUMNS);
    await expectText(canvasElement, CURRENT, 'false');

    reading.release();

    await waitForOnlyError(canvasElement, FAILED_HELD_FILE_ERROR);
    await settle();
    await expectShown(canvasElement, GIRO_SHOWN);
    await expectText(canvasElement, ACCOUNT, ACCOUNT_ID);
    await expectText(canvasElement, CURRENT, 'true');
  },
};

// The newer file is still the choice, for the account that failed before it.
export const OlderFailureWhileFileBeingRead: Story = {
  play: async ({ canvasElement }) => {
    await showGiroFile(canvasElement);
    holdNextFailure();
    await clickButton(canvasElement, OTHER_ACCOUNT_ID);
    await waitForOneRequest();
    const older = bridge;

    bridge = installFakeBridge(answerImport(OTHER_PREVIEW));
    await chooseFile(canvasElement, HELD_FILE);
    older.release('import:preview');

    await expectNoError(canvasElement);
    await expectText(canvasElement, ACCOUNT, OTHER_ACCOUNT_ID);
    await expectText(canvasElement, CURRENT, 'false');

    reading.release();

    await waitForShown(canvasElement, {
      file: 'Invented_Held.csv, 7 bytes',
      preview: '27 rows',
    });
    await expectOneRequest(
      OTHER_ACCOUNT_ID,
      'Invented_Held.csv',
      SAVINGS_BYTES,
    );
    await expectText(canvasElement, ACCOUNT, OTHER_ACCOUNT_ID);
    await expectText(canvasElement, CURRENT, 'true');
  },
};

// No file is chosen: the account given shows as chosen, but asks about nothing.
async function expectNoFileChosen(
  canvasElement: HTMLElement,
  accountId: string,
): Promise<void> {
  bridge = installFakeBridge(answerImport(SAMPLE_PREVIEW));
  await clickButton(canvasElement, accountId);
  await settle();

  await expectText(canvasElement, ACCOUNT, accountId);
  await expectNoRequest();
  await expectShown(canvasElement, NOTHING);
}

// Refused at once by its name, while the first file has no answer yet: the late
// answer neither shows that file nor removes the error.
export const OtherExtensionWhileFilePending: Story = {
  play: async ({ canvasElement }) => {
    holdNextAnswer(SAMPLE_PREVIEW);
    await chooseFile(canvasElement, GIRO_FILE);
    await waitForOneRequest();
    await chooseFile(canvasElement, PDF_FILE);
    await waitForOnlyError(canvasElement, PDF_ERROR);

    bridge.release('import:preview');

    await expectFirstFileRefused(canvasElement, PDF_ERROR);
    await expectNoFileChosen(canvasElement, OTHER_ACCOUNT_ID);
  },
};

// Has another account and one Duplicate chosen and answered.
async function chooseAccountAndDuplicate(
  canvasElement: HTMLElement,
): Promise<void> {
  await clickButton(canvasElement, OTHER_ACCOUNT_ID);
  await waitForCurrent(canvasElement);
  await clickKeep(canvasElement, PLACE);
  await waitForCurrent(canvasElement);
}

// The first file with that account, that Duplicate and these columns.
async function expectLastAnswer(
  canvasElement: HTMLElement,
  columns: string,
): Promise<void> {
  await expectShown(canvasElement, GIRO_SHOWN);
  await expectText(canvasElement, ACCOUNT, OTHER_ACCOUNT_ID);
  await expectText(canvasElement, MAPPING, columns);
  await expectText(canvasElement, KEPT, PLACE_KEPT);
  await expectText(canvasElement, FIGURES, FIGURES_ONE_KEPT);
  await expectText(canvasElement, CURRENT, 'true');
}

// Shows the first file with a mapping, an account and a Duplicate, all chosen
// and answered.
async function showAllChosen(canvasElement: HTMLElement): Promise<void> {
  await showChosenMapping(canvasElement);
  await chooseAccountAndDuplicate(canvasElement);
  await expectLastAnswer(canvasElement, CHOSEN_COLUMNS);
}

// The newest change failed with the error, and all of the last answer is back.
async function expectWentBack(
  canvasElement: HTMLElement,
  error: ImportError,
  columns: string = CHOSEN_COLUMNS,
): Promise<void> {
  await settle();
  await waitForOnlyError(canvasElement, error);
  await expectLastAnswer(canvasElement, columns);
  await expect(unhandledRejections).toEqual([]);
}

// The list shown is that of the choice again: another Duplicate joins the one
// kept, and is asked about with the account, the file and the mapping.
async function expectDuplicateJoins(
  canvasElement: HTMLElement,
  mapping: ColumnMapping | null,
): Promise<void> {
  bridge = installFakeBridge(answerImport(SAMPLE_PREVIEW));
  await clickKeep(canvasElement, OTHER_PLACE);

  await expectText(canvasElement, KEPT, OTHER_PLACE_JOINED);
  await waitForCurrent(canvasElement);
  await expectOneRequest(
    OTHER_ACCOUNT_ID,
    'Invented_Giro.csv',
    GIRO_BYTES,
    mapping,
    PLACES,
  );
}

// Refused at once by its size, while another account has no answer yet: that
// account goes as well, and its late failure does not replace the error.
export const TooLargeWhileAccountPending: Story = {
  play: async ({ canvasElement }) => {
    await showAllChosen(canvasElement);
    holdNextFailure();
    await clickButton(canvasElement, ACCOUNT_ID);
    await waitForOneRequest();
    await chooseFile(canvasElement, TOO_LARGE_FILE);

    await expectWentBack(canvasElement, TOO_LARGE_ERROR);

    bridge.release('import:preview');

    await expectWentBack(canvasElement, TOO_LARGE_ERROR);
  },
};

// The Kept duplicate the account had reset is back.
export const FailedAccountGoesBack: Story = {
  play: async ({ canvasElement }) => {
    await showAllChosen(canvasElement);

    holdNextFailure();
    await clickButton(canvasElement, ACCOUNT_ID);
    await waitForOneRequest();
    await expectText(canvasElement, ACCOUNT, ACCOUNT_ID);
    await expectText(canvasElement, KEPT, NONE_KEPT);
    await expectText(canvasElement, CURRENT, 'false');
    bridge.release('import:preview');

    await expectWentBack(canvasElement, FAILED_CHANGE_ERROR);
    await expectDuplicateJoins(canvasElement, CHOSEN_MAPPING);
  },
};

// The mapping before it was the answer's: it shows again and is not sent.
export const FailedMappingGoesBack: Story = {
  play: async ({ canvasElement }) => {
    await showGiroFile(canvasElement);
    await chooseAccountAndDuplicate(canvasElement);
    await expectLastAnswer(canvasElement, SAMPLE_COLUMNS);

    holdNextFailure();
    await clickButton(canvasElement, CHOOSE_MAPPING);
    await waitForOneRequest();
    await expectText(canvasElement, MAPPING, CHOSEN_COLUMNS);
    await expectText(canvasElement, KEPT, NONE_KEPT);
    await expectText(canvasElement, CURRENT, 'false');
    bridge.release('import:preview');

    await expectWentBack(canvasElement, FAILED_CHANGE_ERROR, SAMPLE_COLUMNS);
    await expectDuplicateJoins(canvasElement, null);
  },
};

export const FailedDuplicateGoesBack: Story = {
  play: async ({ canvasElement }) => {
    await showAllChosen(canvasElement);

    holdNextFailure();
    await clickKeep(canvasElement, OTHER_PLACE);
    await waitForOneRequest();
    await expectText(canvasElement, KEPT, OTHER_PLACE_JOINED);
    await expectText(canvasElement, CURRENT, 'false');
    bridge.release('import:preview');

    await expectWentBack(canvasElement, FAILED_CHANGE_ERROR);
    await expectDuplicateJoins(canvasElement, CHOSEN_MAPPING);
  },
};

// The file just chosen fails. Another account then asks about the last answered
// file, with its mapping.
async function expectFileGoesBack(
  canvasElement: HTMLElement,
  error: ImportError,
): Promise<void> {
  await expectWentBack(canvasElement, error);

  bridge = installFakeBridge(answerImport(SAMPLE_PREVIEW));
  await clickButton(canvasElement, ACCOUNT_ID);

  await waitForCurrent(canvasElement);
  await expectOneRequest(
    ACCOUNT_ID,
    'Invented_Giro.csv',
    GIRO_BYTES,
    CHOSEN_MAPPING,
  );
}

export const FailedFileGoesBack: Story = {
  play: async ({ canvasElement }) => {
    await showAllChosen(canvasElement);

    holdNextFailure();
    await chooseFile(canvasElement, SAVINGS_FILE);
    await waitForOneRequest();
    await expectText(canvasElement, CURRENT, 'false');
    bridge.release('import:preview');

    await expectFileGoesBack(canvasElement, FAILED_REQUEST_ERROR);
  },
};

export const NullAnswerGoesBack: Story = {
  play: async ({ canvasElement }) => {
    await showAllChosen(canvasElement);

    holdNextAnswer(null);
    await chooseFile(canvasElement, SAVINGS_FILE);
    await waitForOneRequest();
    await expectText(canvasElement, CURRENT, 'false');
    bridge.release('import:preview');

    await expectFileGoesBack(canvasElement, NULL_ANSWER_ERROR);
  },
};

export const UnreadableFileGoesBack: Story = {
  play: async ({ canvasElement }) => {
    await showAllChosen(canvasElement);
    await chooseFile(canvasElement, UNREADABLE_FILE);

    await expectFileGoesBack(canvasElement, UNREADABLE_ERROR);
  },
};

// There is no answer to go back to: no file is left, and the account stays.
export const FirstFileFailsAfterOtherAccount: Story = {
  play: async ({ canvasElement }) => {
    await clickButton(canvasElement, OTHER_ACCOUNT_ID);
    holdNextFailure();
    await chooseFile(canvasElement, SAVINGS_FILE);
    await waitForOneRequest();
    bridge.release('import:preview');

    await expectFirstFileRefused(canvasElement, FAILED_REQUEST_ERROR);
    await expectText(canvasElement, ACCOUNT, OTHER_ACCOUNT_ID);
    await expectNoFileChosen(canvasElement, ACCOUNT_ID);
  },
};

// The account and the mapping are chosen while the first file has no answer: all
// three requests fail, and only the account stays.
export const FirstFileFailsWithMapping: Story = {
  play: async ({ canvasElement }) => {
    holdNextFailure();
    await chooseFile(canvasElement, SAVINGS_FILE);
    await clickButton(canvasElement, OTHER_ACCOUNT_ID);
    await clickButton(canvasElement, CHOOSE_MAPPING);
    await waitFor(async () => {
      await expect(bridge.requests).toHaveLength(3);
    });
    await expectText(canvasElement, MAPPING, CHOSEN_COLUMNS);
    bridge.release('import:preview');

    await expectFirstFileRefused(canvasElement, FAILED_REQUEST_ERROR);
    await expectText(canvasElement, MAPPING, NONE);
    await expectText(canvasElement, KEPT, NONE_KEPT);
    await expectText(canvasElement, ACCOUNT, OTHER_ACCOUNT_ID);
    await expectNoFileChosen(canvasElement, ACCOUNT_ID);
  },
};

// The account is chosen while the first file has no answer, and nothing after
// it: both requests fail, and it stays.
export const FirstFileFailsWithAccountPending: Story = {
  play: async ({ canvasElement }) => {
    holdNextFailure();
    await chooseFile(canvasElement, SAVINGS_FILE);
    await waitForOneRequest();
    await clickButton(canvasElement, OTHER_ACCOUNT_ID);
    await waitFor(async () => {
      await expect(bridge.requests).toHaveLength(2);
    });
    bridge.release('import:preview');

    await expectFirstFileRefused(canvasElement, FAILED_REQUEST_ERROR);
    await expectText(canvasElement, ACCOUNT, OTHER_ACCOUNT_ID);
  },
};

// A dropped file is not gone back to: the file refused after it leaves no file
// and no mapping, and the account chosen then asks about nothing.
async function expectDroppedForGood(
  canvasElement: HTMLElement,
  button: string,
  accountLeft: string,
  nextAccountId: string,
): Promise<void> {
  await dropFile(canvasElement, button, accountLeft);
  await chooseFile(canvasElement, PDF_FILE);

  await expectFirstFileRefused(canvasElement, PDF_ERROR);
  await expectText(canvasElement, MAPPING, NONE);
  await expectNoFileChosen(canvasElement, nextAccountId);
}

export const RefusedAfterRemoval: Story = {
  play: async ({ canvasElement }) => {
    await expectDroppedForGood(
      canvasElement,
      REMOVE_FILE,
      OTHER_ACCOUNT_ID,
      ACCOUNT_ID,
    );
  },
};

export const RefusedAfterStart: Story = {
  play: async ({ canvasElement }) => {
    await expectDroppedForGood(
      canvasElement,
      START_AGAIN,
      ACCOUNT_ID,
      OTHER_ACCOUNT_ID,
    );
  },
};

// Drops the first file and a second one on its way: what the story holds back
// for the second brings neither of them and no error.
async function expectPendingDropped(
  canvasElement: HTMLElement,
  button: string,
  holdLate: () => void,
): Promise<void> {
  await showGiroFile(canvasElement);
  holdLate();
  await chooseFile(canvasElement, SAVINGS_FILE);
  await waitForOneRequest();
  await clickButton(canvasElement, button);

  bridge.release('import:preview');

  await expectNoError(canvasElement);
  await expectShown(canvasElement, NOTHING);
}

export const RemovedBeforeAnswer: Story = {
  play: async ({ canvasElement }) => {
    await expectPendingDropped(canvasElement, REMOVE_FILE, () => {
      holdNextAnswer(PENDING_PREVIEW);
    });
  },
};

export const RemovedBeforeFailure: Story = {
  play: async ({ canvasElement }) => {
    await expectPendingDropped(canvasElement, REMOVE_FILE, holdNextFailure);
  },
};

export const StartedAgainBeforeAnswer: Story = {
  play: async ({ canvasElement }) => {
    await expectPendingDropped(canvasElement, START_AGAIN, () => {
      holdNextAnswer(PENDING_PREVIEW);
    });
  },
};

export const StartedAgainBeforeFailure: Story = {
  play: async ({ canvasElement }) => {
    await expectPendingDropped(canvasElement, START_AGAIN, holdNextFailure);
  },
};

// The same while the bytes of the file are still being read.
async function expectReadingDropped(
  canvasElement: HTMLElement,
  button: string,
): Promise<void> {
  await chooseFile(canvasElement, HELD_FILE);
  await clickButton(canvasElement, button);

  reading.release();

  await expectNoError(canvasElement);
  await expectShown(canvasElement, NOTHING);
}

export const RemovedWhileFileBeingRead: Story = {
  play: async ({ canvasElement }) => {
    await expectReadingDropped(canvasElement, REMOVE_FILE);
  },
};

export const StartedAgainWhileFileBeingRead: Story = {
  play: async ({ canvasElement }) => {
    await expectReadingDropped(canvasElement, START_AGAIN);
  },
};

// With no account to start with, the stories below let the file select one.
const NO_START = { startAccountId: null };
const KNOWN_PROFILE = 'Sparkasse CSV-CAMT V2';
// Another bank's file, told apart by its name and its rows.
const OTHER_PROFILE = 'Tagesgeld CSV';
const OTHER_BANK_PREVIEW: ImportPreview = {
  ...PENDING_PREVIEW,
  profileName: OTHER_PROFILE,
};
const GIRO_WITHOUT_PREVIEW: Shown = { file: GIRO_SHOWN.file, preview: NONE };
const SAVINGS_WITHOUT_PREVIEW: Shown = {
  file: SAVINGS_SHOWN.file,
  preview: NONE,
};

// From here on a detection names this account (null: none) for the preview's
// bank.
function answerByFile(
  accountId: string | null,
  preview: ImportPreview = KNOWN_BANK_PREVIEW,
): void {
  bridge = installFakeBridge(answerImport(preview, accountId));
}

// The same, with the Channel's requests held until the story releases them.
function holdByFile(
  channel: 'import:detect' | 'import:preview',
  accountId: string | null,
  preview: ImportPreview | null = KNOWN_BANK_PREVIEW,
): void {
  bridge = installFakeBridge(answerImport(preview, accountId), {
    pending: [channel],
  });
}

// From here on a detection fails, once the story releases it.
function holdDetectionFailure(): void {
  bridge = installFakeBridge(
    {
      'import:detect': () => {
        throw new Error('the held detection fails');
      },
    },
    { pending: ['import:detect'] },
  );
}

// From here on a detection names the account, and the preview for it fails.
function failAfterDetection(accountId: string): void {
  bridge = installFakeBridge(answerImport(KNOWN_BANK_PREVIEW, accountId), {
    failing: ['import:preview'],
  });
}

async function waitForRequests(count: number): Promise<void> {
  await waitFor(async () => {
    await expect(bridge.requests).toHaveLength(count);
  });
}

// The account shown, the bank's name and whether the preview is current.
async function expectChosen(
  canvasElement: HTMLElement,
  account: string,
  profile: string,
  current: boolean,
): Promise<void> {
  await expectText(canvasElement, ACCOUNT, account);
  await expectText(canvasElement, PROFILE, profile);
  await expectText(canvasElement, CURRENT, String(current));
}

// The first file, whose bank selects the account, with its preview.
async function showSelectedAccount(canvasElement: HTMLElement): Promise<void> {
  answerByFile(OTHER_ACCOUNT_ID);
  await showGiroFile(canvasElement);
  await expectChosen(canvasElement, OTHER_ACCOUNT_ID, KNOWN_PROFILE, true);
}

// The first file, whose bank has no account: it shows without a preview.
async function showFileWithoutAccount(
  canvasElement: HTMLElement,
): Promise<void> {
  answerByFile(null);
  await chooseFile(canvasElement, GIRO_FILE);
  await waitForShown(canvasElement, GIRO_WITHOUT_PREVIEW);
  await expectChosen(canvasElement, NONE, KNOWN_PROFILE, false);
}

// The name of a known bank comes with the preview.
export const ProfileNamed: Story = {
  beforeEach: () => {
    answerByFile(null);
  },
  play: async ({ canvasElement }) => {
    await expectText(canvasElement, PROFILE, NONE);

    await showGiroFile(canvasElement);

    await expectChosen(canvasElement, ACCOUNT_ID, KNOWN_PROFILE, true);
  },
};

// The file is detected, then previewed for the account of its bank.
export const AccountSelectedByFile: Story = {
  args: NO_START,
  play: async ({ canvasElement }) => {
    await expectText(canvasElement, ACCOUNT, NONE);

    await showSelectedAccount(canvasElement);

    await expectRequests(
      askedDetection('Invented_Giro.csv', GIRO_BYTES),
      askedPreview(OTHER_ACCOUNT_ID, 'Invented_Giro.csv', GIRO_BYTES),
    );
  },
};

// Neither file, account nor name shows until the preview that follows the
// detection has answered.
export const SelectedAccountPreviewPending: Story = {
  args: NO_START,
  play: async ({ canvasElement }) => {
    holdByFile('import:preview', OTHER_ACCOUNT_ID);
    await chooseFile(canvasElement, GIRO_FILE);
    await waitForRequests(2);
    await settle();

    await expectShown(canvasElement, NOTHING);
    await expectChosen(canvasElement, NONE, NONE, false);

    bridge.release('import:preview');

    await waitForShown(canvasElement, GIRO_SHOWN);
    await expectChosen(canvasElement, OTHER_ACCOUNT_ID, KNOWN_PROFILE, true);
  },
};

export const FileWithoutAccount: Story = {
  args: NO_START,
  play: async ({ canvasElement }) => {
    await showFileWithoutAccount(canvasElement);
    await settle();

    await expectRequests(askedDetection('Invented_Giro.csv', GIRO_BYTES));
    await expectText(canvasElement, MAPPING, NONE);
    await expectText(canvasElement, KEPT, NONE_KEPT);
    await expectText(canvasElement, FIGURES, NONE);
  },
};

// A New bank format has no name. The file is read well, so the error of the one
// before it goes.
export const NewBankWithoutAccount: Story = {
  args: NO_START,
  play: async ({ canvasElement }) => {
    answerByFile(null, SAMPLE_PREVIEW);
    await chooseFile(canvasElement, PDF_FILE);
    await waitForOnlyError(canvasElement, PDF_ERROR);

    await chooseFile(canvasElement, GIRO_FILE);

    await waitForShown(canvasElement, GIRO_WITHOUT_PREVIEW);
    await expectChosen(canvasElement, NONE, NONE, false);
    await waitForSnackbars(canvasElement, []);
  },
};

// A pick asks for the preview, and stays with a file of another account's bank.
export const PickAfterFileWithoutAccount: Story = {
  args: NO_START,
  play: async ({ canvasElement }) => {
    await showFileWithoutAccount(canvasElement);

    await clickButton(canvasElement, OTHER_ACCOUNT_ID);

    await waitForShown(canvasElement, GIRO_SHOWN);
    await expectChosen(canvasElement, OTHER_ACCOUNT_ID, KNOWN_PROFILE, true);
    await expectRequests(
      askedDetection('Invented_Giro.csv', GIRO_BYTES),
      askedPreview(OTHER_ACCOUNT_ID, 'Invented_Giro.csv', GIRO_BYTES),
    );

    answerByFile(ACCOUNT_ID, OTHER_BANK_PREVIEW);
    await chooseFile(canvasElement, SAVINGS_FILE);

    await waitForShown(canvasElement, SAVINGS_SHOWN);
    await expectChosen(canvasElement, OTHER_ACCOUNT_ID, OTHER_PROFILE, true);
    await expectOneRequest(
      OTHER_ACCOUNT_ID,
      'Invented_Savings.CSV',
      SAVINGS_BYTES,
    );
  },
};

// With an account picked before the file nothing is detected, also not after
// Remove, which the pick outlasts.
export const PickedBeforeFile: Story = {
  args: NO_START,
  play: async ({ canvasElement }) => {
    answerByFile(ACCOUNT_ID);
    await clickButton(canvasElement, OTHER_ACCOUNT_ID);
    await showGiroFile(canvasElement);

    await expectText(canvasElement, ACCOUNT, OTHER_ACCOUNT_ID);
    await expectOneRequest(OTHER_ACCOUNT_ID, 'Invented_Giro.csv', GIRO_BYTES);

    answerByFile(ACCOUNT_ID, OTHER_BANK_PREVIEW);
    await clickButton(canvasElement, REMOVE_FILE);

    await expectShown(canvasElement, NOTHING);
    await expectText(canvasElement, ACCOUNT, OTHER_ACCOUNT_ID);

    await chooseFile(canvasElement, SAVINGS_FILE);

    await waitForShown(canvasElement, SAVINGS_SHOWN);
    await expectOneRequest(
      OTHER_ACCOUNT_ID,
      'Invented_Savings.CSV',
      SAVINGS_BYTES,
    );
  },
};

// A click on the tile the file had selected is a pick.
export const SelectedTileClicked: Story = {
  args: NO_START,
  play: async ({ canvasElement }) => {
    await showSelectedAccount(canvasElement);

    answerByFile(ACCOUNT_ID, OTHER_BANK_PREVIEW);
    await clickButton(canvasElement, OTHER_ACCOUNT_ID);
    await waitForCurrent(canvasElement);
    await chooseFile(canvasElement, SAVINGS_FILE);

    await waitForShown(canvasElement, SAVINGS_SHOWN);
    await waitForCurrent(canvasElement);
    await expectText(canvasElement, ACCOUNT, OTHER_ACCOUNT_ID);
    await expectRequests(
      askedPreview(OTHER_ACCOUNT_ID, 'Invented_Giro.csv', GIRO_BYTES),
      askedPreview(OTHER_ACCOUNT_ID, 'Invented_Savings.CSV', SAVINGS_BYTES),
    );
  },
};

// The account a file selected stays for another mapping and another choice of
// Duplicates, and is not asked for again.
export const SelectedAccountKeptForSameFile: Story = {
  args: NO_START,
  play: async ({ canvasElement }) => {
    await showSelectedAccount(canvasElement);

    answerByFile(ACCOUNT_ID);
    await clickButton(canvasElement, CHOOSE_MAPPING);
    await waitForCurrent(canvasElement);

    await expectText(canvasElement, ACCOUNT, OTHER_ACCOUNT_ID);
    await expectOneRequest(
      OTHER_ACCOUNT_ID,
      'Invented_Giro.csv',
      GIRO_BYTES,
      CHOSEN_MAPPING,
    );

    answerByFile(ACCOUNT_ID);
    await clickKeep(canvasElement, PLACE);
    await waitForCurrent(canvasElement);

    await expectText(canvasElement, ACCOUNT, OTHER_ACCOUNT_ID);
    await expectOneRequest(
      OTHER_ACCOUNT_ID,
      'Invented_Giro.csv',
      GIRO_BYTES,
      CHOSEN_MAPPING,
      [PLACE],
    );
  },
};

// Another file is detected anew; until it is previewed, the file before it
// shows with its account.
export const SelectedAccountPerFile: Story = {
  args: NO_START,
  play: async ({ canvasElement }) => {
    await showSelectedAccount(canvasElement);

    holdByFile('import:detect', ACCOUNT_ID, OTHER_BANK_PREVIEW);
    await chooseFile(canvasElement, SAVINGS_FILE);
    await waitForOneRequest();
    await settle();

    await expectShown(canvasElement, GIRO_SHOWN);
    await expectChosen(canvasElement, OTHER_ACCOUNT_ID, KNOWN_PROFILE, false);

    bridge.release('import:detect');

    await waitForShown(canvasElement, SAVINGS_SHOWN);
    await expectChosen(canvasElement, ACCOUNT_ID, OTHER_PROFILE, true);
    await expectRequests(
      askedDetection('Invented_Savings.CSV', SAVINGS_BYTES),
      askedPreview(ACCOUNT_ID, 'Invented_Savings.CSV', SAVINGS_BYTES),
    );
  },
};

// A file of a bank without an account takes the account and preview with it.
export const NextFileWithoutAccount: Story = {
  args: NO_START,
  play: async ({ canvasElement }) => {
    await showSelectedAccount(canvasElement);
    await clickKeep(canvasElement, PLACE);
    await waitForCurrent(canvasElement);

    answerByFile(null, OTHER_BANK_PREVIEW);
    await chooseFile(canvasElement, SAVINGS_FILE);

    await waitForShown(canvasElement, SAVINGS_WITHOUT_PREVIEW);
    await settle();
    await expectChosen(canvasElement, NONE, OTHER_PROFILE, false);
    await expectText(canvasElement, MAPPING, NONE);
    await expectText(canvasElement, KEPT, NONE_KEPT);
    await expectRequests(askedDetection('Invented_Savings.CSV', SAVINGS_BYTES));
  },
};

// The account the file selected goes with it, and the next file is detected.
async function expectSelectedAccountDropped(
  canvasElement: HTMLElement,
  button: string,
): Promise<void> {
  await showSelectedAccount(canvasElement);

  answerByFile(ACCOUNT_ID, OTHER_BANK_PREVIEW);
  await clickButton(canvasElement, button);
  await settle();

  await expectShown(canvasElement, NOTHING);
  await expectChosen(canvasElement, NONE, NONE, false);
  await expectRequests();

  await chooseFile(canvasElement, SAVINGS_FILE);

  await waitForShown(canvasElement, SAVINGS_SHOWN);
  await expectText(canvasElement, ACCOUNT, ACCOUNT_ID);
  await expectRequests(
    askedDetection('Invented_Savings.CSV', SAVINGS_BYTES),
    askedPreview(ACCOUNT_ID, 'Invented_Savings.CSV', SAVINGS_BYTES),
  );
}

export const SelectedAccountRemoved: Story = {
  args: NO_START,
  play: async ({ canvasElement }) => {
    await expectSelectedAccountDropped(canvasElement, REMOVE_FILE);
  },
};

export const SelectedAccountStartedAgain: Story = {
  args: NO_START,
  play: async ({ canvasElement }) => {
    await expectSelectedAccountDropped(canvasElement, START_AGAIN);
  },
};

// Without a preview there is no list, so no place names a row.
export const DuplicateWithoutPreview: Story = {
  args: NO_START,
  play: async ({ canvasElement }) => {
    await showFileWithoutAccount(canvasElement);

    await clickKeep(canvasElement, PLACE);

    await expectText(canvasElement, KEPT, NONE_KEPT);
    await settle();
    await expectRequests(askedDetection('Invented_Giro.csv', GIRO_BYTES));
  },
};

export const DetectionNullAnswer: Story = {
  args: NO_START,
  play: async ({ canvasElement }) => {
    bridge = installFakeBridge(answerImport(null));
    await chooseFile(canvasElement, SAVINGS_FILE);
    await waitForOneRequest();

    await expectFirstFileRefused(canvasElement, NULL_ANSWER_ERROR);
    await expectRequests(askedDetection('Invented_Savings.CSV', SAVINGS_BYTES));
  },
};

export const DetectionFails: Story = {
  args: NO_START,
  play: async ({ canvasElement }) => {
    bridge = installFakeBridge(answerImport(SAMPLE_PREVIEW, ACCOUNT_ID), {
      failing: ['import:detect'],
    });
    await chooseFile(canvasElement, SAVINGS_FILE);
    await waitForOneRequest();

    await expectFirstFileRefused(canvasElement, FAILED_REQUEST_ERROR);
    await expectRequests(askedDetection('Invented_Savings.CSV', SAVINGS_BYTES));
  },
};

// Back to the file before it, which keeps the account it selected.
export const DetectionNullGoesBack: Story = {
  args: NO_START,
  play: async ({ canvasElement }) => {
    await showSelectedAccount(canvasElement);

    bridge = installFakeBridge(answerImport(null));
    await chooseFile(canvasElement, SAVINGS_FILE);

    await waitForOnlyError(canvasElement, NULL_ANSWER_ERROR);
    await settle();
    await expectShown(canvasElement, GIRO_SHOWN);
    await expectChosen(canvasElement, OTHER_ACCOUNT_ID, KNOWN_PROFILE, true);

    answerByFile(ACCOUNT_ID);
    await clickButton(canvasElement, CHOOSE_MAPPING);
    await waitForCurrent(canvasElement);
    await expectOneRequest(
      OTHER_ACCOUNT_ID,
      'Invented_Giro.csv',
      GIRO_BYTES,
      CHOSEN_MAPPING,
    );
  },
};

// Back to a file shown without a preview: a pick then asks about that file.
export const DetectionFailureGoesBackToFileWithoutPreview: Story = {
  args: NO_START,
  play: async ({ canvasElement }) => {
    await showFileWithoutAccount(canvasElement);

    bridge = installFakeBridge({}, { failing: ['import:detect'] });
    await chooseFile(canvasElement, SAVINGS_FILE);

    await waitForOnlyError(canvasElement, FAILED_REQUEST_ERROR);
    await settle();
    await expectShown(canvasElement, GIRO_WITHOUT_PREVIEW);
    await expectChosen(canvasElement, NONE, KNOWN_PROFILE, false);

    answerByFile(null);
    await clickButton(canvasElement, OTHER_ACCOUNT_ID);
    await waitForShown(canvasElement, GIRO_SHOWN);
    await expectOneRequest(OTHER_ACCOUNT_ID, 'Invented_Giro.csv', GIRO_BYTES);
  },
};

// The pick fails, so it is undone, and the file stays without a preview.
export const PickFailsOnFileWithoutPreview: Story = {
  args: NO_START,
  play: async ({ canvasElement }) => {
    await showFileWithoutAccount(canvasElement);

    holdNextFailure();
    await clickButton(canvasElement, OTHER_ACCOUNT_ID);
    await waitForOneRequest();
    await expectChosen(canvasElement, OTHER_ACCOUNT_ID, KNOWN_PROFILE, false);
    bridge.release('import:preview');

    await waitForOnlyError(canvasElement, FAILED_CHANGE_ERROR);
    await settle();
    await expectShown(canvasElement, GIRO_WITHOUT_PREVIEW);
    await expectChosen(canvasElement, NONE, KNOWN_PROFILE, false);
  },
};

export const SelectedAccountPreviewFails: Story = {
  args: NO_START,
  play: async ({ canvasElement }) => {
    failAfterDetection(OTHER_ACCOUNT_ID);
    await chooseFile(canvasElement, SAVINGS_FILE);
    await waitForRequests(2);

    await expectFirstFileRefused(canvasElement, FAILED_REQUEST_ERROR);
    await expectChosen(canvasElement, NONE, NONE, false);
  },
};

export const SelectedAccountPreviewFailsGoesBack: Story = {
  args: NO_START,
  play: async ({ canvasElement }) => {
    await showSelectedAccount(canvasElement);

    failAfterDetection(ACCOUNT_ID);
    await chooseFile(canvasElement, SAVINGS_FILE);
    await waitForRequests(2);

    await waitForOnlyError(canvasElement, FAILED_REQUEST_ERROR);
    await settle();
    await expectShown(canvasElement, GIRO_SHOWN);
    await expectChosen(canvasElement, OTHER_ACCOUNT_ID, KNOWN_PROFILE, true);
  },
};

// The first file's detection is held back while another file is chosen and
// previewed. Once released it asks for no preview, shows nothing and changes
// nothing.
async function expectOlderDetectionIgnored(
  canvasElement: HTMLElement,
  holdOlder: () => void,
): Promise<void> {
  holdOlder();
  await chooseFile(canvasElement, GIRO_FILE);
  await waitForOneRequest();
  const older = bridge;

  answerByFile(OTHER_ACCOUNT_ID, OTHER_BANK_PREVIEW);
  await chooseFile(canvasElement, SAVINGS_FILE);
  await waitForShown(canvasElement, SAVINGS_SHOWN);

  older.release('import:detect');

  await expectNoError(canvasElement);
  await expectShown(canvasElement, SAVINGS_SHOWN);
  await expectChosen(canvasElement, OTHER_ACCOUNT_ID, OTHER_PROFILE, true);
  await expectRequests(
    askedDetection('Invented_Savings.CSV', SAVINGS_BYTES),
    askedPreview(OTHER_ACCOUNT_ID, 'Invented_Savings.CSV', SAVINGS_BYTES),
  );
}

export const DetectionAfterOtherFile: Story = {
  args: NO_START,
  play: async ({ canvasElement }) => {
    await expectOlderDetectionIgnored(canvasElement, () => {
      holdByFile('import:detect', ACCOUNT_ID);
    });
  },
};

export const NoAccountDetectionAfterOtherFile: Story = {
  args: NO_START,
  play: async ({ canvasElement }) => {
    await expectOlderDetectionIgnored(canvasElement, () => {
      holdByFile('import:detect', null);
    });
  },
};

export const NullDetectionAfterOtherFile: Story = {
  args: NO_START,
  play: async ({ canvasElement }) => {
    await expectOlderDetectionIgnored(canvasElement, () => {
      holdByFile('import:detect', null, null);
    });
  },
};

export const DetectionFailureAfterOtherFile: Story = {
  args: NO_START,
  play: async ({ canvasElement }) => {
    await expectOlderDetectionIgnored(canvasElement, holdDetectionFailure);
  },
};

// The account is picked while the file is still detected: what the detection
// then names, an account or none, changes nothing.
async function expectDetectionAfterPickIgnored(
  canvasElement: HTMLElement,
  named: string | null,
): Promise<void> {
  holdByFile('import:detect', named);
  await chooseFile(canvasElement, GIRO_FILE);
  await waitForOneRequest();
  const older = bridge;

  answerByFile(ACCOUNT_ID);
  await clickButton(canvasElement, OTHER_ACCOUNT_ID);
  await waitForShown(canvasElement, GIRO_SHOWN);

  older.release('import:detect');

  await expectNoError(canvasElement);
  await expectShown(canvasElement, GIRO_SHOWN);
  await expectChosen(canvasElement, OTHER_ACCOUNT_ID, KNOWN_PROFILE, true);
  await expectOneRequest(OTHER_ACCOUNT_ID, 'Invented_Giro.csv', GIRO_BYTES);
}

export const DetectionAfterPick: Story = {
  args: NO_START,
  play: async ({ canvasElement }) => {
    await expectDetectionAfterPickIgnored(canvasElement, ACCOUNT_ID);
  },
};

export const NoAccountDetectionAfterPick: Story = {
  args: NO_START,
  play: async ({ canvasElement }) => {
    await expectDetectionAfterPickIgnored(canvasElement, null);
  },
};

// The file is dropped while it is detected: no file, account or preview shows.
async function expectDetectionDropped(
  canvasElement: HTMLElement,
  button: string,
  named: string | null,
): Promise<void> {
  holdByFile('import:detect', named);
  await chooseFile(canvasElement, GIRO_FILE);
  await waitForOneRequest();
  await clickButton(canvasElement, button);

  bridge.release('import:detect');

  await expectNoError(canvasElement);
  await expectShown(canvasElement, NOTHING);
  await expectChosen(canvasElement, NONE, NONE, false);
  await expectRequests(askedDetection('Invented_Giro.csv', GIRO_BYTES));
}

export const RemovedBeforeDetection: Story = {
  args: NO_START,
  play: async ({ canvasElement }) => {
    await expectDetectionDropped(canvasElement, REMOVE_FILE, ACCOUNT_ID);
  },
};

export const RemovedBeforeNoAccountDetection: Story = {
  args: NO_START,
  play: async ({ canvasElement }) => {
    await expectDetectionDropped(canvasElement, REMOVE_FILE, null);
  },
};

export const StartedAgainBeforeDetection: Story = {
  args: NO_START,
  play: async ({ canvasElement }) => {
    await expectDetectionDropped(canvasElement, START_AGAIN, ACCOUNT_ID);
  },
};

// The hook is unmounted while a file is detected: what arrives then sends
// nothing and shows nothing.
async function expectDetectionAfterUnmountIgnored(
  canvasElement: HTMLElement,
  holdLate: () => void,
): Promise<void> {
  holdLate();
  await chooseFile(canvasElement, GIRO_FILE);
  await waitForOneRequest();
  await clickButton(canvasElement, UNMOUNT);

  bridge.release('import:detect');

  await expectNoError(canvasElement);
  await expectRequests(askedDetection('Invented_Giro.csv', GIRO_BYTES));
}

export const UnmountedBeforeDetection: Story = {
  args: NO_START,
  play: async ({ canvasElement }) => {
    await expectDetectionAfterUnmountIgnored(canvasElement, () => {
      holdByFile('import:detect', ACCOUNT_ID);
    });
  },
};

export const UnmountedBeforeNullDetection: Story = {
  args: NO_START,
  play: async ({ canvasElement }) => {
    await expectDetectionAfterUnmountIgnored(canvasElement, () => {
      holdByFile('import:detect', null, null);
    });
  },
};

export const UnmountedBeforeDetectionFailure: Story = {
  args: NO_START,
  play: async ({ canvasElement }) => {
    await expectDetectionAfterUnmountIgnored(
      canvasElement,
      holdDetectionFailure,
    );
  },
};

// An answer that names no account would show its file and so take the error of
// the file before it; after unmounting the error stays.
export const UnmountedBeforeNoAccountDetection: Story = {
  args: NO_START,
  play: async ({ canvasElement }) => {
    holdByFile('import:detect', null);
    await chooseFile(canvasElement, PDF_FILE);
    await waitForOnlyError(canvasElement, PDF_ERROR);
    await chooseFile(canvasElement, GIRO_FILE);
    await waitForOneRequest();
    await clickButton(canvasElement, UNMOUNT);

    bridge.release('import:detect');

    await settle();
    await waitForOnlyError(canvasElement, PDF_ERROR);
    await expect(unhandledRejections).toEqual([]);
  },
};

// Another account is picked while the preview that followed a detection has no
// answer: that answer changes nothing.
export const PickWhileSelectedPreviewPending: Story = {
  args: NO_START,
  play: async ({ canvasElement }) => {
    holdByFile('import:preview', ACCOUNT_ID);
    await chooseFile(canvasElement, GIRO_FILE);
    await waitForRequests(2);
    const older = bridge;

    answerByFile(ACCOUNT_ID, OTHER_BANK_PREVIEW);
    await clickButton(canvasElement, OTHER_ACCOUNT_ID);
    await waitForShown(canvasElement, GIRO_ASKED_AGAIN);

    older.release('import:preview');

    await expectNoError(canvasElement);
    await expectShown(canvasElement, GIRO_ASKED_AGAIN);
    await expectChosen(canvasElement, OTHER_ACCOUNT_ID, OTHER_PROFILE, true);
    await expectOneRequest(OTHER_ACCOUNT_ID, 'Invented_Giro.csv', GIRO_BYTES);
  },
};

export const RemovedBeforeSelectedPreview: Story = {
  args: NO_START,
  play: async ({ canvasElement }) => {
    holdByFile('import:preview', ACCOUNT_ID);
    await chooseFile(canvasElement, GIRO_FILE);
    await waitForRequests(2);
    await clickButton(canvasElement, REMOVE_FILE);

    bridge.release('import:preview');

    await expectNoError(canvasElement);
    await expectShown(canvasElement, NOTHING);
    await expectChosen(canvasElement, NONE, NONE, false);
  },
};

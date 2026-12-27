import { MAX_IMPORT_BYTES } from '@dashcash/contract';
import type { Meta, StoryObj } from '@storybook/react-vite';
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
  PENDING_PREVIEW,
  SAMPLE_PREVIEW,
} from '../../../test-support/fakeImport/fakeImport.ts';
import { findNotifications } from '../../../test-support/findNotifications/findNotifications.ts';
import { findReference } from '../../../test-support/findReference/findReference.ts';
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
// account, file and preview as text and has one button per invented file,
// beside the snackbars. A story that needs another answer for its second file
// installs the Fake bridge anew, so its requests are the second file's alone.

const TODAY = new Date(2026, 9, 26);
const ACCOUNT_ID = 'sparkasse';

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

const ERRORS = [
  PDF_ERROR,
  NULL_ANSWER_ERROR,
  TOO_LARGE_ERROR,
  UNREAD_LARGE_ERROR,
  UNREAD_LARGE_PDF_ERROR,
  FAILED_REQUEST_ERROR,
  UNREADABLE_ERROR,
];

// What the consumer calls the hook's three values, and shows for null.
const ACCOUNT = 'Account';
const FILE = 'File';
const PREVIEW = 'Preview';
const NONE = 'none';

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

// A file with a name and a size whose bytes the browser cannot read: every way
// to read it fails, as it is no real Blob.
function createUnreadableFile(name: string, size: number): File {
  return Object.create(File.prototype, {
    name: { value: name },
    size: { value: size },
  }) as File;
}

type FileChooserProps = { startAccountId: string };

function FileChooser({ startAccountId }: FileChooserProps) {
  const { accountId, file, preview, chooseFile } =
    useImportPreview(startAccountId);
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
      <p role="status" aria-label={ACCOUNT}>
        {accountId}
      </p>
      <p role="status" aria-label={FILE}>
        {file === null ? NONE : `${file.name}, ${String(file.size)} bytes`}
      </p>
      <p role="status" aria-label={PREVIEW}>
        {preview === null ? NONE : `${String(preview.rowCount)} rows`}
      </p>
    </div>
  );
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

// The one request sent is the file's: its account, its name and bytes, no
// mapping, no Kept duplicates and Today.
async function expectOneRequest(
  accountId: string,
  name: string,
  content: Uint8Array,
): Promise<void> {
  await expect(bridge.requests).toStrictEqual([
    {
      channel: 'import:preview',
      request: {
        accountId,
        file: { name, content },
        mapping: null,
        keptDuplicates: [],
        today: '2026-10-26',
      },
    },
  ]);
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
    return recordUnhandledRejections();
  },
  render: (args) => (
    <TodayProvider today={TODAY}>
      <SnackbarsProvider>
        <FileChooser {...args} />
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

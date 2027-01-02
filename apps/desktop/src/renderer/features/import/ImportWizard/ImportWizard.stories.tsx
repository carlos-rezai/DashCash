import { useState, type ComponentProps, type ReactNode } from 'react';
import type {
  Account,
  ColumnMapping,
  ImportCommit,
  ImportPreview,
  PageId,
} from '@dashcash/contract';
import { toCents } from '@dashcash/domain/money/cents/cents';
import type { Meta, StoryObj } from '@storybook/react-vite';
import styled from 'styled-components';
import {
  expect,
  fireEvent,
  fn,
  mocked,
  userEvent,
  waitFor,
  within,
} from 'storybook/test';
import { Snackbar } from '../../../components/Snackbar/Snackbar.tsx';
import { SnackbarHost } from '../../../components/SnackbarHost/SnackbarHost.tsx';
import { Stepper } from '../../../components/Stepper/Stepper.tsx';
import { SnackbarsProvider } from '../../../hooks/useSnackbars/useSnackbars.tsx';
import { TodayProvider } from '../../../hooks/useToday/useToday.ts';
import { Button } from '../../../primitives/Button/Button.tsx';
import { chooseOption } from '../../../test-support/chooseOption/chooseOption.ts';
import { expectRestingColour } from '../../../test-support/expectRestingColour/expectRestingColour.ts';
import {
  installFakeAccounts,
  SAMPLE_ACCOUNTS,
} from '../../../test-support/fakeAccounts/fakeAccounts.ts';
import type {
  FakeBridge,
  FakeBridgeOptions,
} from '../../../test-support/fakeBridge/fakeBridge.ts';
import {
  answerImport,
  createSampleFile,
  KNOWN_BANK_PREVIEW,
  SAMPLE_PREVIEW,
} from '../../../test-support/fakeImport/fakeImport.ts';
import { findNotifications } from '../../../test-support/findNotifications/findNotifications.ts';
import { findReference } from '../../../test-support/findReference/findReference.ts';
import {
  holdTimers,
  type HeldTimer,
  type HeldTimers,
} from '../../../test-support/holdTimers/holdTimers.ts';
import { Notifications } from '../../../test-support/Notifications/Notifications.tsx';
import {
  EARLIER_TITLE,
  OTHER_KEYED_TITLE,
  OTHER_TITLE,
  OtherSnackbars,
  SHOW_OTHERS,
} from '../../../test-support/OtherSnackbars/OtherSnackbars.tsx';
import { readComputedColour } from '../../../test-support/readComputedColour/readComputedColour.ts';
import { readTextBox } from '../../../test-support/readTextBox/readTextBox.ts';
import { readTexts } from '../../../test-support/readTexts/readTexts.ts';
import { setViewport } from '../../../test-support/setViewport/setViewport.ts';
import { waitForSnackbars } from '../../../test-support/waitForSnackbars/waitForSnackbars.ts';
import { waitTwoFrames } from '../../../test-support/waitTwoFrames/waitTwoFrames.ts';
import { AccountsProvider } from '../../accounts/index.ts';
import { FileStep } from '../FileStep/FileStep.tsx';
import { ImportDoneCard } from '../ImportDoneCard/ImportDoneCard.tsx';
import { PreviewStep } from '../PreviewStep/PreviewStep.tsx';
import { ImportWizard } from './ImportWizard.tsx';

// ImportWizard.dc.html, the outer div: --space-6 between the Stepper, the step
// and the footer.
const PART_GAP = 20.4;
// Its footer: --space-4 below the hairline in --color-divider, --space-3
// between the line and the button; the line at 13 px in --sb-text-faint.
const FOOTER_PADDING = 13.6;
const FOOTER_GAP = 10.2;
const HAIRLINE = 1;
const LINE_FONT_SIZE = '13px';
const DIVIDER = 'color-mix(in srgb, #e9f1fa 16%, transparent)';
const TEXT_FAINT = 'color-mix(in srgb, #e9f1fa 60%, transparent)';

const WIDE = { width: 1160, height: 1000 };

const TODAY = new Date(2026, 9, 26);

const STEPS = ['File', 'Preview', 'Summary'];
const STEP_LINE = 'Step 1 of 3';
const NEXT = 'Preview';
const SECOND_STEP_LINE = 'Step 2 of 3';
const SECOND_NEXT = 'Summary';
const THIRD_STEP_LINE = 'Step 3 of 3';
const BACK = 'Back';
const IMPORT = 'Import 20 rows';
const IMPORT_NOTHING = 'Import 0 rows';
const SHOW_MAPPING = 'Show mapping';
const NOTICE_TITLE = 'Balance check: difference of \u22121,50\u00a0€';
const READ_ERROR = "Couldn't load your accounts";
const FIRST_ACCOUNT = 'postbank';
const OTHER_ACCOUNT = 'sparkasse';
const OTHER_ACCOUNT_NAME = 'Sparkasse Giro';

const { name: FILE_NAME, size: FILE_SIZE } = createSampleFile();
const FILE_DETAILS = '8,4 KB · header row read';
const NEW_FORMAT = 'New bank format';
const KNOWN_BANK = 'Sparkasse CSV-CAMT V2 detected';
const PDF_NAME = 'Invented_Giro.pdf';
// The hook's error for a file that is no CSV: its title and its message.
const PDF_ERROR = [
  `Couldn't read ${PDF_NAME}`,
  "This isn't a CSV export. Download the CSV from your bank's online banking and try again.",
];

// The texts another column can change, each with its tile's label and its place
// after it, and what they read: of the Duplicates the value and the hint.
const FIGURE_PLACES = [
  { label: 'New rows', place: 1 },
  { label: 'Duplicates', place: 1 },
  { label: 'Duplicates', place: 2 },
  { label: 'Total spending', place: 1 },
];
const SAMPLE_FIGURES = [
  '20',
  '5 found',
  '0 imported anyway',
  '\u2212557,83\u00a0€',
];
const SAMPLE_MERCHANT = ['Beguenstigter/Zahlungspflichtiger', 'Bäckerei Kamps'];

// The purpose's column chosen for the merchant: no row is a Duplicate any more,
// so the five are New rows and the spending of four of them counts.
const OTHER_MERCHANT = 'Verwendungszweck';
const OTHER_MERCHANT_MAPPING: ColumnMapping = {
  date: 0,
  amount: 2,
  merchant: 4,
  purpose: 4,
  balance: 5,
};
const OTHER_MERCHANT_PREVIEW: ImportPreview = {
  ...SAMPLE_PREVIEW,
  newCount: 25,
  duplicates: [],
  skippedCount: 0,
  totalSpending: toCents(-65_477),
};
const OTHER_MERCHANT_FIGURES = [
  '25',
  '0 found',
  '0 imported anyway',
  '\u2212654,77\u00a0€',
];

// Two of the sample's Duplicates with their places, and what the sample shows
// with the first of them kept: 42,15 € more spending.
const IMPORT_ANYWAY = 'Import anyway';
const MARKET = 'REWE Markt';
const MARKET_PLACE = 21;
const MUSIC = 'Spotify';
const MUSIC_PLACE = 23;
const MARKET_KEPT_FIGURES = [
  '21',
  '5 found',
  '1 imported anyway',
  '\u2212599,98\u00a0€',
];
const IMPORT_WITH_MARKET = 'Import 21 rows';

// What the sample shows with all five kept: the spending of four of them more.
const ALL_KEPT_FIGURES = [
  '25',
  '5 found',
  '5 imported anyway',
  '\u2212654,77\u00a0€',
];

// The labels of the last step's figures, and what they read for the sample.
const UNCATEGORISED_LABEL = 'Left uncategorised';
const SUMMARY_LABELS = [
  'Spending · Oct to date',
  'Income · Oct to date',
  UNCATEGORISED_LABEL,
];
const SUMMARY_FIGURES = ['\u2212382,40\u00a0€', '500,00\u00a0€', '20'];

// A known bank's file of 25 rows, three of them damaged.
const UNREADABLE_PREVIEW: ImportPreview = {
  ...KNOWN_BANK_PREVIEW,
  unreadableLines: [3, 7, 9],
  newCount: 17,
};
const UNREADABLE_TITLE = "Couldn't read 3 of 25 rows";

// The sample file's name and size with bytes that differ, so a request that
// carries others is not equal.
const FILE_CONTENT = Uint8Array.from(
  { length: FILE_SIZE },
  (_, place) => place % 256,
);

// What the wizard sends to store the sample file as it opens: the first
// account, the guessed mapping and no Kept duplicate.
const SAMPLE_COMMIT: ImportCommit = {
  accountId: FIRST_ACCOUNT,
  file: { name: FILE_NAME, content: FILE_CONTENT },
  mapping: { date: 0, amount: 2, merchant: 3, purpose: 4, balance: 5 },
  keptDuplicates: [],
  today: '2026-10-26',
};

// The same file with another account, another column for the date and the
// market's row kept. That column holds the same days, so the Duplicates stay.
const DATE_FIELD = 'Date';
const OTHER_DATE = 'Valutadatum';
const OTHER_DATE_VALUE = '25.10.2026';
const CHOSEN_COMMIT: ImportCommit = {
  ...SAMPLE_COMMIT,
  accountId: OTHER_ACCOUNT,
  mapping: { date: 1, amount: 2, merchant: 3, purpose: 4, balance: 5 },
  keptDuplicates: [MARKET_PLACE],
};

const IMPORT_ERROR = "Couldn't import the file";
const IMPORT_ERROR_KEY = 'import-commit';

// ImportWizard.dc.html's success snackbar: its title, its message and the
// milliseconds after which it goes by itself.
type Confirmation = { title: string; message: string };
const STORED: Confirmation = {
  title: 'Imported 20 rows into Postbank Giro',
  message: '20 rows left uncategorised.',
};
const STORED_WITH_CHOICES: Confirmation = {
  title: 'Imported 21 rows into Sparkasse Giro',
  message: '21 rows left uncategorised.',
};
const CONFIRMATION_TIME = 6000;
const LEAVE = 'Leave the page';

// The done card's kicker, and the references of the cards of SAMPLE_COMMIT and
// CHOSEN_COMMIT.
const DONE = 'Import complete';
const SAMPLE_DONE = 'done-reference';
const CHOSEN_DONE = 'chosen-done-reference';
const DASHBOARD = 'Go to dashboard';
const ANOTHER = 'Import another file';

// The ticket's one prop, required, and no other. Typecheck fails at
// ONLY_THE_LISTED_PROPS when a prop is added, optional ones too, and at
// THE_LISTED_PROPS when onNavigate turns optional or changes its type.
type ListedProps = { onNavigate: (page: PageId) => void };
type Exactly<Actual, Expected> = [Actual] extends [Expected]
  ? [Expected] extends [Actual]
    ? true
    : false
  : false;
const ONLY_THE_LISTED_PROPS: Exactly<
  keyof ComponentProps<typeof ImportWizard>,
  keyof ListedProps
> = true;
const THE_LISTED_PROPS: Exactly<
  ComponentProps<typeof ImportWizard>,
  ListedProps
> = true;

// The Fake bridge of the running story.
let bridge: FakeBridge | undefined;

// The wizard's place in the canvas. While it rests, it is out of the pointer's
// reach: Chromium on Linux can apply :hover without pointer movement.
const Holder = styled.div`
  &[data-resting] {
    pointer-events: none;
  }
`;

function noop(): void {
  // A reference is never used, nor do these stories press what navigates.
}

function theHolder(canvasElement: HTMLElement): HTMLElement {
  return within(canvasElement).getByTestId('holder');
}

// The one element of the wizard that is equal to the reference.
function theCopy(canvasElement: HTMLElement, testId: string): Element {
  const reference = findReference(canvasElement, testId);
  const copies = [
    ...theHolder(canvasElement).querySelectorAll<HTMLElement>('*'),
  ].filter((element) => element.isEqualNode(reference));
  const [copy] = copies;
  if (copy === undefined || copies.length > 1) {
    throw new Error(`${String(copies.length)} of ${testId} instead of one`);
  }
  return copy;
}

// The step line, once the provider has read the accounts.
async function findStepLine(canvasElement: HTMLElement): Promise<HTMLElement> {
  return within(theHolder(canvasElement)).findByText(STEP_LINE);
}

function nextButton(canvasElement: HTMLElement): HTMLElement {
  return within(theHolder(canvasElement)).getByRole('button', { name: NEXT });
}

// The footer: the element that holds the step line.
function footerOf(line: HTMLElement): HTMLElement {
  const footer = line.parentElement;
  if (footer === null) {
    throw new Error('no footer');
  }
  return footer;
}

// The names of the accounts shown as chosen.
function chosenNames(canvasElement: HTMLElement): (string | undefined)[] {
  return within(theHolder(canvasElement))
    .queryAllByRole('button', { pressed: true })
    .map((tile) => readTexts(tile)[0]);
}

// The primary button "Preview" with arrowRight after its label, disabled.
async function expectNextDisabled(canvasElement: HTMLElement): Promise<void> {
  const next = nextButton(canvasElement);
  await expect(next, 'no file yet').toBeDisabled();
  await expect(
    next.isEqualNode(findReference(canvasElement, 'next-reference')),
    'the primary button with its arrow',
  ).toBe(true);
}

// The same button, enabled.
async function expectNextEnabled(canvasElement: HTMLElement): Promise<void> {
  const next = nextButton(canvasElement);
  await expect(next, 'a file read').toBeEnabled();
  await expect(
    next.isEqualNode(findReference(canvasElement, 'enabled-next-reference')),
    'the primary button with its arrow',
  ).toBe(true);
}

// The wizard once the accounts are read, within the pointer's reach.
async function openWizard(canvasElement: HTMLElement): Promise<void> {
  await findStepLine(canvasElement);
  theHolder(canvasElement).removeAttribute('data-resting');
}

// The one file input, which no role finds because it is hidden.
function theInput(canvasElement: HTMLElement): HTMLInputElement {
  const inputs =
    theHolder(canvasElement).querySelectorAll<HTMLInputElement>(
      'input[type="file"]',
    );
  const [input] = inputs;
  if (input === undefined || inputs.length > 1) {
    throw new Error(`${String(inputs.length)} file inputs instead of one`);
  }
  return input;
}

async function chooseSampleFile(
  canvasElement: HTMLElement,
  file = createSampleFile(),
): Promise<void> {
  await userEvent.upload(theInput(canvasElement), file);
}

// The previews asked for so far: this one alone, of the sample file for this
// account.
async function waitForOnePreview(accountId: string): Promise<void> {
  await waitFor(async () => {
    const previews = (bridge?.requests ?? []).filter(
      ({ channel }) => channel === 'import:preview',
    );
    await expect(
      previews.map(({ request }) => request),
      'the previews asked for',
    ).toMatchObject([{ accountId, file: { name: FILE_NAME } }]);
  });
}

// The slot in the zone's place, with the sample file's name, its size and this
// Tag, and the button enabled.
async function expectFileShown(
  canvasElement: HTMLElement,
  tag: string,
  testId: string,
): Promise<void> {
  const wizard = within(theHolder(canvasElement));
  await expect(await wizard.findByText(FILE_NAME)).toBeVisible();
  await expect(wizard.getByText(FILE_DETAILS)).toBeVisible();
  await expect(wizard.getByText(tag)).toBeVisible();
  await expect(
    theCopy(canvasElement, testId),
    'the file step with the file',
  ).toBeVisible();
  await expectNextEnabled(canvasElement);
}

// The file step with the first account and the empty zone, and the button
// disabled.
async function expectNoFile(canvasElement: HTMLElement): Promise<void> {
  await expect(
    theCopy(canvasElement, 'sample-step-reference'),
    'the file step without a file',
  ).toBeVisible();
  await expectNextDisabled(canvasElement);
}

// The step line of the second step, once the wizard shows it.
async function expectSecondStep(
  canvasElement: HTMLElement,
): Promise<HTMLElement> {
  const wizard = within(theHolder(canvasElement));
  const line = await wizard.findByText(SECOND_STEP_LINE);
  await expect(line).toBeVisible();
  await expect(
    theCopy(canvasElement, 'second-stepper-reference'),
    'the steps, the first one done',
  ).toBeVisible();
  return line;
}

// From the first step with the sample file on to the second.
async function goForward(canvasElement: HTMLElement): Promise<HTMLElement> {
  await userEvent.click(nextButton(canvasElement));
  return expectSecondStep(canvasElement);
}

// The sample file chosen for this account, and on to the second step.
async function openPreview(
  canvasElement: HTMLElement,
  accountId: string,
  file = createSampleFile(),
): Promise<HTMLElement> {
  await chooseSampleFile(canvasElement, file);
  await waitForOnePreview(accountId);
  await waitFor(async () => {
    await expect(nextButton(canvasElement), 'a file read').toBeEnabled();
  });
  return goForward(canvasElement);
}

// The second step's button.
function summaryButton(canvasElement: HTMLElement): HTMLElement {
  return within(theHolder(canvasElement)).getByRole('button', {
    name: SECOND_NEXT,
  });
}

// From the second step on to the last one: its step line, and the first two
// steps ticked.
async function openSummary(canvasElement: HTMLElement): Promise<void> {
  const next = summaryButton(canvasElement);
  await expect(next, 'on to the last step').toBeEnabled();
  await userEvent.click(next);
  await expect(
    await within(theHolder(canvasElement)).findByText(THIRD_STEP_LINE),
  ).toBeVisible();
  await expect(
    theCopy(canvasElement, 'third-stepper-reference'),
    'the steps, the first two done',
  ).toBeVisible();
}

// The last step's button reads this and is enabled.
async function expectImportEnabled(
  canvasElement: HTMLElement,
  label: string,
): Promise<HTMLElement> {
  const button = within(theHolder(canvasElement)).getByRole('button', {
    name: label,
  });
  await expect(button, label).toBeEnabled();
  return button;
}

async function pressBack(canvasElement: HTMLElement): Promise<void> {
  await userEvent.click(
    within(theHolder(canvasElement)).getByRole('button', { name: BACK }),
  );
}

// From the second step on to the last one, whose button reads this and is
// enabled, and back to the second.
async function expectImportAhead(
  canvasElement: HTMLElement,
  label: string,
): Promise<void> {
  await openSummary(canvasElement);
  await expectImportEnabled(canvasElement, label);
  await pressBack(canvasElement);
  await expectSecondStep(canvasElement);
}

// The first step as it was left with the other account and the sample file,
// without a Back button, and the file asked about only once.
async function expectFirstStepKept(canvasElement: HTMLElement): Promise<void> {
  await expect(await findStepLine(canvasElement)).toBeVisible();
  await expect(
    theCopy(canvasElement, 'stepper-reference'),
    'the steps, none done',
  ).toBeVisible();
  await expect(chosenNames(canvasElement), 'the account kept').toEqual([
    OTHER_ACCOUNT_NAME,
  ]);
  await expectFileShown(canvasElement, NEW_FORMAT, 'other-account-reference');
  await expect(
    within(theHolder(canvasElement)).queryByRole('button', { name: BACK }),
    'nothing to go back to',
  ).toBeNull();
  await waitTwoFrames();
  await waitForOnePreview(OTHER_ACCOUNT);
}

// The second step as it was left, and the file asked about only once.
async function expectPreviewKept(canvasElement: HTMLElement): Promise<void> {
  await expectSecondStep(canvasElement);
  await expect(
    theCopy(canvasElement, 'preview-reference'),
    'the preview step',
  ).toBeVisible();
  await waitTwoFrames();
  await waitForOnePreview(OTHER_ACCOUNT);
}

// The other account and the sample file chosen, and on to the second step.
async function openOtherAccountsPreview(
  canvasElement: HTMLElement,
): Promise<void> {
  await openWizard(canvasElement);
  await userEvent.click(
    within(theHolder(canvasElement)).getByText(OTHER_ACCOUNT_NAME),
  );
  await openPreview(canvasElement, OTHER_ACCOUNT);
}

function middleY(box: DOMRect): number {
  return box.top + box.height / 2;
}

function install(accounts: Account[]): FakeBridge {
  return installFakeAccounts(accounts, { handlers: answerImport() });
}

// The sample accounts, and this answer for every file.
function installPreview(preview: ImportPreview): void {
  bridge = installFakeAccounts(SAMPLE_ACCOUNTS, {
    handlers: answerImport(preview),
  });
}

// The sample with this many New rows beside its five Duplicates.
function previewWithNewRows(newCount: number): ImportPreview {
  return {
    ...SAMPLE_PREVIEW,
    rowCount: newCount + SAMPLE_PREVIEW.skippedCount,
    newCount,
  };
}

// From here on a file is answered with this preview, once the story releases it.
function holdNextPreview(preview: ImportPreview): void {
  bridge = installFakeAccounts(SAMPLE_ACCOUNTS, {
    handlers: answerImport(preview),
    pending: ['import:preview'],
  });
}

// From here on a preview fails, once the story releases it.
function holdNextFailure(): void {
  bridge = installFakeAccounts(SAMPLE_ACCOUNTS, {
    handlers: {
      'import:preview': () => {
        throw new Error('the held preview fails');
      },
    },
    pending: ['import:preview'],
  });
}

// The Select of this field in the mapping.
function theSelect(
  canvasElement: HTMLElement,
  field: string,
): HTMLSelectElement {
  return within(theHolder(canvasElement)).getByRole<HTMLSelectElement>(
    'combobox',
    { name: field },
  );
}

async function chooseColumn(
  canvasElement: HTMLElement,
  field: string,
  column: string,
): Promise<void> {
  await chooseOption(theSelect(canvasElement, field), column);
}

// The column this field's Select shows, and its first value.
function readColumn(
  canvasElement: HTMLElement,
  field: string,
): (string | undefined)[] {
  const select = theSelect(canvasElement, field);
  return [
    select.selectedOptions[0]?.textContent,
    select.closest('tr')?.cells[2]?.textContent,
  ];
}

// The texts another column can change.
function readFigures(canvasElement: HTMLElement): (string | undefined)[] {
  const texts = readTexts(theHolder(canvasElement));
  return FIGURE_PLACES.map(
    ({ label, place }) => texts[texts.indexOf(label) + place],
  );
}

// The last step's figure with this label, the text after it.
function readSummaryFigure(
  canvasElement: HTMLElement,
  label: string,
): string | undefined {
  const texts = readTexts(theHolder(canvasElement));
  return texts[texts.indexOf(label) + 1];
}

// One preview asked for since the bridge was installed, with this whole mapping.
async function waitForOneMappingAsked(mapping: ColumnMapping): Promise<void> {
  await waitForOnePreview(FIRST_ACCOUNT);
  await expect(
    bridge?.requests.at(-1)?.request,
    'the whole new mapping',
  ).toHaveProperty('mapping', mapping);
}

// The other merchant column with its first value and its answer's figures, and
// the last step's button counting its rows.
async function waitForOtherMerchant(canvasElement: HTMLElement): Promise<void> {
  await waitFor(async () => {
    await expect(readFigures(canvasElement), 'the new figures').toEqual(
      OTHER_MERCHANT_FIGURES,
    );
  });
  await expect(
    readColumn(canvasElement, 'Merchant'),
    'the new column and its first value',
  ).toEqual([OTHER_MERCHANT, 'Kartenzahlung']);
  await expectImportAhead(canvasElement, 'Import 25 rows');
}

// The second step's button is disabled, so nothing leads to the last step.
async function expectSummaryDisabled(
  canvasElement: HTMLElement,
): Promise<void> {
  await expect(
    summaryButton(canvasElement),
    `${SECOND_NEXT}, disabled`,
  ).toBeDisabled();
}

// Presses "Import anyway" in the row of the Duplicate with this merchant.
async function pressImportAnyway(
  canvasElement: HTMLElement,
  merchant: string,
): Promise<void> {
  const row = within(theHolder(canvasElement))
    .getByText(merchant)
    .closest('tr');
  if (row === null) {
    throw new Error(`${merchant} is in no row`);
  }
  await userEvent.click(
    within(row).getByRole('checkbox', { name: IMPORT_ANYWAY }),
  );
}

// The merchants of the Duplicates whose box is checked. Throws without a list.
function readKept(canvasElement: HTMLElement): (string | undefined)[] {
  return within(theHolder(canvasElement))
    .getAllByRole('checkbox', { name: IMPORT_ANYWAY })
    .filter((box) => box.getAttribute('aria-checked') === 'true')
    .map((box) => {
      const cell = box.closest('tr')?.cells[1];
      return cell && readTexts(cell)[0];
    });
}

// One preview asked for since the bridge was installed, for this account and
// with exactly these places kept.
async function waitForOneKeptAsked(
  accountId: string,
  places: number[],
): Promise<void> {
  await waitForOnePreview(accountId);
  await expect(
    bridge?.requests.at(-1)?.request,
    'the places kept',
  ).toHaveProperty('keptDuplicates', places);
}

async function waitForFigures(
  canvasElement: HTMLElement,
  figures: string[],
): Promise<void> {
  await waitFor(async () => {
    await expect(readFigures(canvasElement), 'the new figures').toEqual(
      figures,
    );
  });
}

// No Duplicate kept, the first figures, and the last step's button counting
// their rows.
async function expectNoneKept(canvasElement: HTMLElement): Promise<void> {
  await expect(readKept(canvasElement), 'none kept').toEqual([]);
  await expect(readFigures(canvasElement), 'all skipped').toEqual(
    SAMPLE_FIGURES,
  );
  await expectImportAhead(canvasElement, IMPORT);
}

// The market's row alone kept, its figures, and the last step's button counting
// it.
async function expectMarketKept(canvasElement: HTMLElement): Promise<void> {
  await expect(readKept(canvasElement), 'the one kept').toEqual([MARKET]);
  await expect(readFigures(canvasElement), 'one more New row').toEqual(
    MARKET_KEPT_FIGURES,
  );
  await expectImportAhead(canvasElement, IMPORT_WITH_MARKET);
}

// Keeps the market's row and waits for the answer to the one request.
async function keepMarket(canvasElement: HTMLElement): Promise<void> {
  installPreview(SAMPLE_PREVIEW);
  await pressImportAnyway(canvasElement, MARKET);
  await waitForOneKeptAsked(FIRST_ACCOUNT, [MARKET_PLACE]);
  await waitForFigures(canvasElement, MARKET_KEPT_FIGURES);
  await expectMarketKept(canvasElement);
}

function createFullFile(): File {
  return new File([FILE_CONTENT], FILE_NAME);
}

// From here on these requests alone are recorded. Channels named in the
// options stay pending or fail.
function installForImport(options: FakeBridgeOptions = {}): void {
  bridge = installFakeAccounts(SAMPLE_ACCOUNTS, {
    handlers: answerImport(),
    ...options,
  });
}

// The full file chosen for the first account, and on to the last step.
async function openSampleImport(canvasElement: HTMLElement): Promise<void> {
  await openWizard(canvasElement);
  await openPreview(canvasElement, FIRST_ACCOUNT, createFullFile());
  await openSummary(canvasElement);
}

// The full file with every choice of CHOSEN_COMMIT made, and on to the last
// step.
async function openChosenImport(canvasElement: HTMLElement): Promise<void> {
  await openWizard(canvasElement);
  await userEvent.click(
    within(theHolder(canvasElement)).getByText(OTHER_ACCOUNT_NAME),
  );
  await openPreview(canvasElement, OTHER_ACCOUNT, createFullFile());

  await chooseColumn(canvasElement, DATE_FIELD, OTHER_DATE);
  await waitFor(async () => {
    await expect(summaryButton(canvasElement), 'answered').toBeEnabled();
  });
  await pressImportAnyway(canvasElement, MARKET);
  await waitForFigures(canvasElement, MARKET_KEPT_FIGURES);
  await openSummary(canvasElement);
}

async function pressImport(
  canvasElement: HTMLElement,
  label: string,
): Promise<void> {
  await userEvent.click(await expectImportEnabled(canvasElement, label));
}

// Waits until exactly these Channels were asked since the bridge was
// installed, in this order, and looks again two frames later.
async function waitForChannels(channels: string[]): Promise<void> {
  const expectThem = async (): Promise<void> => {
    await expect(
      (bridge?.requests ?? []).map(({ channel }) => channel),
      'the requests since the bridge was installed',
    ).toEqual(channels);
  };
  await waitFor(expectThem);
  await waitTwoFrames();
  await expectThem();
}

// The first request since the bridge was installed. Strict, so a further
// property fails too, also an undefined one.
async function expectCommit(commit: ImportCommit): Promise<void> {
  await expect(bridge?.requests[0]?.request, 'the import sent').toStrictEqual(
    commit,
  );
}

// This import sent once, then the accounts read once more, and nothing else.
async function waitForStored(commit: ImportCommit): Promise<void> {
  await waitForChannels(['import:commit', 'accounts:list']);
  await expectCommit(commit);
}

// The wizard shows this done card alone: no Stepper, no step and no footer, and
// nothing that takes room above or below it.
async function waitForDoneCard(
  canvasElement: HTMLElement,
  testId: string,
): Promise<void> {
  const texts = readTexts(findReference(canvasElement, testId));
  await waitFor(async () => {
    await expect(
      readTexts(theHolder(canvasElement)),
      "the done card's texts alone",
    ).toEqual(texts);
  });
  const card = theCopy(canvasElement, testId);
  await expect(card, 'the done card').toBeVisible();
  const cardBox = card.getBoundingClientRect();
  const wizardBox = theHolder(canvasElement).getBoundingClientRect();
  await expect(cardBox.top, 'nothing above it').toBeCloseTo(wizardBox.top, 1);
  await expect(cardBox.bottom, 'nothing below it').toBeCloseTo(
    wizardBox.bottom,
    1,
  );
}

async function pressAnother(canvasElement: HTMLElement): Promise<void> {
  await userEvent.click(
    within(theHolder(canvasElement)).getByRole('button', { name: ANOTHER }),
  );
}

// From the done card on to the next file: the first step as the wizard opens
// with it, and nothing asked, so the accounts are not read again. From here on
// a file is answered with this preview.
async function startAnother(
  canvasElement: HTMLElement,
  preview = SAMPLE_PREVIEW,
): Promise<void> {
  installPreview(preview);
  await pressAnother(canvasElement);
  await expect(await findStepLine(canvasElement)).toBeVisible();
  await expect(chosenNames(canvasElement), 'the first account').toEqual([
    'Postbank Giro',
  ]);
  await expectNoFile(canvasElement);
  await waitForChannels([]);
}

// The wizard until the button takes it away, as leaving its page does.
function LeavableWizard() {
  const [open, setOpen] = useState(true);
  return (
    <>
      {open ? <ImportWizard onNavigate={noop} /> : null}
      <button
        type="button"
        onClick={() => {
          setOpen(false);
        }}
      >
        {LEAVE}
      </button>
    </>
  );
}

// The wizard with what a story shows beside it and the timers it holds.
function renderWizard(
  beside?: ReactNode,
  startTimer?: HeldTimers['startTimer'],
  wizard: ReactNode = <ImportWizard onNavigate={noop} />,
) {
  return (
    <TodayProvider today={TODAY}>
      <SnackbarsProvider startTimer={startTimer}>
        {beside}
        <AccountsProvider>
          <Holder data-testid="holder" data-resting>
            {wizard}
          </Holder>
          <Notifications />
          {/* What the wizard is made of, for the comparison; never shown. */}
          <div hidden data-testid="stepper-reference">
            <Stepper steps={STEPS} current={0} onStep={noop} />
          </div>
          <div hidden data-testid="sample-step-reference">
            <FileStep
              accounts={SAMPLE_ACCOUNTS}
              accountId={FIRST_ACCOUNT}
              file={null}
              profileName={null}
              onAccount={noop}
              onFile={noop}
              onRemove={noop}
            />
          </div>
          <div hidden data-testid="empty-step-reference">
            <FileStep
              accounts={[]}
              accountId=""
              file={null}
              profileName={null}
              onAccount={noop}
              onFile={noop}
              onRemove={noop}
            />
          </div>
          <div hidden data-testid="new-format-reference">
            <FileStep
              accounts={SAMPLE_ACCOUNTS}
              accountId={FIRST_ACCOUNT}
              file={{ name: FILE_NAME, size: FILE_SIZE }}
              profileName={null}
              onAccount={noop}
              onFile={noop}
              onRemove={noop}
            />
          </div>
          <div hidden data-testid="known-bank-reference">
            <FileStep
              accounts={SAMPLE_ACCOUNTS}
              accountId={FIRST_ACCOUNT}
              file={{ name: FILE_NAME, size: FILE_SIZE }}
              profileName={KNOWN_BANK_PREVIEW.profileName}
              onAccount={noop}
              onFile={noop}
              onRemove={noop}
            />
          </div>
          <div hidden data-testid="other-account-reference">
            <FileStep
              accounts={SAMPLE_ACCOUNTS}
              accountId={OTHER_ACCOUNT}
              file={{ name: FILE_NAME, size: FILE_SIZE }}
              profileName={null}
              onAccount={noop}
              onFile={noop}
              onRemove={noop}
            />
          </div>
          <div hidden data-testid="second-stepper-reference">
            <Stepper steps={STEPS} current={1} onStep={noop} />
          </div>
          <div hidden data-testid="third-stepper-reference">
            <Stepper steps={STEPS} current={2} onStep={noop} />
          </div>
          <div hidden data-testid="preview-reference">
            <PreviewStep
              preview={SAMPLE_PREVIEW}
              mapping={SAMPLE_PREVIEW.mapping}
              mappingShown={false}
              keptDuplicates={[]}
              onMapping={noop}
              onShowMapping={noop}
              onKeptDuplicates={noop}
            />
          </div>
          <div hidden data-testid="folded-mapping-reference">
            <PreviewStep
              preview={KNOWN_BANK_PREVIEW}
              mapping={KNOWN_BANK_PREVIEW.mapping}
              mappingShown={false}
              keptDuplicates={[]}
              onMapping={noop}
              onShowMapping={noop}
              onKeptDuplicates={noop}
            />
          </div>
          <div hidden data-testid="open-mapping-reference">
            <PreviewStep
              preview={KNOWN_BANK_PREVIEW}
              mapping={KNOWN_BANK_PREVIEW.mapping}
              mappingShown
              keptDuplicates={[]}
              onMapping={noop}
              onShowMapping={noop}
              onKeptDuplicates={noop}
            />
          </div>
          <div hidden data-testid="back-reference">
            <Button variant="secondary" icon="arrowLeft" label={BACK} />
          </div>
          <div hidden data-testid="summary-reference">
            <Button
              variant="primary"
              iconRight="arrowRight"
              label={SECOND_NEXT}
            />
          </div>
          <div hidden data-testid="import-reference">
            <Button variant="primary" iconRight="check" label={IMPORT} />
          </div>
          <div hidden data-testid="next-reference">
            <Button
              variant="primary"
              iconRight="arrowRight"
              label={NEXT}
              disabled
            />
          </div>
          <div hidden data-testid="enabled-next-reference">
            <Button variant="primary" iconRight="arrowRight" label={NEXT} />
          </div>
          <div hidden data-testid={SAMPLE_DONE}>
            <ImportDoneCard
              newCount={20}
              foundCount={5}
              keptCount={0}
              accountName="Postbank Giro"
              onDashboard={noop}
              onAnother={noop}
            />
          </div>
          <div hidden data-testid={CHOSEN_DONE}>
            <ImportDoneCard
              newCount={21}
              foundCount={5}
              keptCount={1}
              accountName={OTHER_ACCOUNT_NAME}
              onDashboard={noop}
              onAnother={noop}
            />
          </div>
          <div hidden data-testid="error-reference">
            <Snackbar tone="error" title={READ_ERROR} />
          </div>
          <div hidden data-testid="import-error-reference">
            <SnackbarHost
              items={[
                { id: IMPORT_ERROR_KEY, tone: 'error', title: IMPORT_ERROR },
              ]}
              onDismiss={noop}
            />
          </div>
        </AccountsProvider>
      </SnackbarsProvider>
    </TodayProvider>
  );
}

const meta = {
  title: 'Features/ImportWizard',
  component: ImportWizard,
  parameters: { layout: 'fullscreen' },
  args: { onNavigate: fn() },
  render: ({ onNavigate }: ListedProps) =>
    renderWizard(
      undefined,
      undefined,
      <ImportWizard onNavigate={onNavigate} />,
    ),
  beforeEach: async () => {
    bridge = install(SAMPLE_ACCOUNTS);
    await setViewport(WIDE.width, WIDE.height);
  },
} satisfies Meta<typeof ImportWizard>;

export default meta;

type Story = StoryObj<typeof meta>;

type Mount = Parameters<NonNullable<Story['play']>>[0]['mount'];

// Shows the wizard with timers that never run by themselves, and returns them.
// Beside it, never shown, the success snackbar the story expects.
async function mountHeld(
  mount: Mount,
  { title, message }: Confirmation,
  wizard?: ReactNode,
): Promise<HeldTimer[]> {
  const { startTimer, timers } = holdTimers();
  const reference = (
    <div hidden data-testid="success-reference">
      <SnackbarHost
        items={[{ id: 'success', tone: 'success', title, message }]}
        onDismiss={noop}
      />
    </div>
  );
  await mount(renderWizard(reference, startTimer, wizard));
  return timers;
}

// This success snackbar and no other, equal to the reference of mountHeld.
async function waitForConfirmation(
  canvasElement: HTMLElement,
  { title, message }: Confirmation,
): Promise<void> {
  await waitForSnackbars(canvasElement, [title, message]);
  await expect(
    findNotifications(canvasElement).isEqualNode(
      findReference(canvasElement, 'success-reference'),
    ),
    'the success snackbar, its title, message and a close button only',
  ).toBe(true);
}

// The three steps with "File" current, the first stored account chosen, no file,
// and so a disabled button.
export const SampleAccounts: Story = {
  play: async ({ canvasElement }) => {
    await expect(ONLY_THE_LISTED_PROPS).toBe(true);
    await expect(THE_LISTED_PROPS).toBe(true);

    await expect(await findStepLine(canvasElement)).toBeVisible();
    const stepper = theCopy(canvasElement, 'stepper-reference');
    await expect(readTexts(stepper), 'the steps').toEqual([
      '1',
      'File',
      '2',
      'Preview',
      '3',
      'Summary',
    ]);
    const current = stepper.querySelectorAll('[aria-current="step"]');
    await expect(
      [...current].map((step) => readTexts(step)),
      'the current step',
    ).toEqual([['1', 'File']]);

    await expect(
      theCopy(canvasElement, 'sample-step-reference'),
      'the file step',
    ).toBeVisible();
    await expect(chosenNames(canvasElement), 'the first account').toEqual([
      'Postbank Giro',
    ]);
    await expectNextDisabled(canvasElement);
  },
};

// Without any account: the Target account card with its titles alone, and the
// button disabled.
export const NoAccount: Story = {
  beforeEach: () => {
    bridge = install([]);
  },
  play: async ({ canvasElement }) => {
    await expect(await findStepLine(canvasElement)).toBeVisible();
    await expect(
      theCopy(canvasElement, 'stepper-reference'),
      'the steps',
    ).toBeVisible();
    await expect(
      theCopy(canvasElement, 'empty-step-reference'),
      'the file step without accounts',
    ).toBeVisible();
    await expect(chosenNames(canvasElement), 'no account').toEqual([]);
    await expectNextDisabled(canvasElement);
  },
};

// Nothing at all while the accounts are read; the wizard once they are.
export const Loading: Story = {
  beforeEach: () => {
    bridge = installFakeAccounts(SAMPLE_ACCOUNTS, {
      handlers: answerImport(),
      pending: ['accounts:list'],
    });
  },
  play: async ({ canvasElement }) => {
    await waitFor(async () => {
      await expect(
        (bridge?.requests ?? []).map((request) => request.channel),
        'the accounts asked for',
      ).toContain('accounts:list');
    });
    await waitTwoFrames();
    const holder = theHolder(canvasElement);
    await expect(holder.childElementCount, 'no element').toBe(0);
    await expect(holder.textContent, 'no text').toBe('');

    bridge?.release('accounts:list');
    await expect(await findStepLine(canvasElement)).toBeVisible();
  },
};

// The accounts cannot be read: the error Snackbar with its title alone, in the
// wizard's place, and nothing else.
export const FailedRead: Story = {
  beforeEach: () => {
    bridge = installFakeAccounts(SAMPLE_ACCOUNTS, {
      handlers: answerImport(),
      failing: ['accounts:list'],
    });
  },
  play: async ({ canvasElement }) => {
    const holder = theHolder(canvasElement);
    const alert = await within(holder).findByRole('alert');
    await expect(within(alert).getByText(READ_ERROR)).toBeVisible();
    await expect(
      alert.isEqualNode(findReference(canvasElement, 'error-reference')),
      'the error Snackbar with the title alone',
    ).toBe(true);
    await expect(holder.childElementCount, 'one element').toBe(1);
    await expect(holder.firstElementChild === alert, 'the Snackbar').toBe(true);
  },
};

// The Stepper, the step and the footer one below the other; in the footer the
// line at the left and the button at the right, below a hairline.
export const Layout: Story = {
  play: async ({ canvasElement }) => {
    const line = await findStepLine(canvasElement);
    const footer = footerOf(line);
    const wizard = theHolder(canvasElement).getBoundingClientRect();
    const stepper = theCopy(
      canvasElement,
      'stepper-reference',
    ).getBoundingClientRect();
    const step = theCopy(
      canvasElement,
      'sample-step-reference',
    ).getBoundingClientRect();
    const foot = footer.getBoundingClientRect();
    const lineBox = line.getBoundingClientRect();
    const next = nextButton(canvasElement).getBoundingClientRect();

    await expect(stepper.top, 'the steps on top').toBeCloseTo(wizard.top, 1);
    await expect(step.top - stepper.bottom, 'steps to step').toBeCloseTo(
      PART_GAP,
      1,
    );
    await expect(foot.top - step.bottom, 'step to footer').toBeCloseTo(
      PART_GAP,
      1,
    );

    await expect(getComputedStyle(footer).borderTopWidth, 'hairline').toBe(
      `${String(HAIRLINE)}px`,
    );
    await expect(foot.left, 'hairline from the left').toBeCloseTo(
      wizard.left,
      1,
    );
    await expect(foot.right, 'hairline to the right').toBeCloseTo(
      wizard.right,
      1,
    );
    await expect(
      next.top - foot.top - HAIRLINE,
      'below the hairline',
    ).toBeCloseTo(FOOTER_PADDING, 1);

    await expect(readTextBox(line).left, 'line at the left').toBeCloseTo(
      wizard.left,
      1,
    );
    await expect(next.right, 'button at the right').toBeCloseTo(
      wizard.right,
      1,
    );
    await expect(next.left - lineBox.right, 'line to button').toBeCloseTo(
      FOOTER_GAP,
      1,
    );
    // The text, since a stretched box keeps its middle; within half a pixel.
    await expect(
      middleY(readTextBox(line)),
      'line level with the button',
    ).toBeCloseTo(middleY(next), 0);
  },
};

// The hairline in the divider colour, the step line small and faint.
export const FooterColours: Story = {
  play: async ({ canvasElement }) => {
    const line = await findStepLine(canvasElement);
    const footer = footerOf(line);
    await expect(footer.matches(':hover'), 'footer hovered').toBe(false);
    const style = getComputedStyle(footer);
    await expect(style.borderTopStyle, 'an unbroken hairline').toBe('solid');
    await expect(style.borderTopColor, 'hairline colour').toBe(
      readComputedColour(DIVIDER),
    );
    await expectRestingColour(theHolder(canvasElement), STEP_LINE, TEXT_FAINT);
    await expect(getComputedStyle(line).fontSize, 'line size').toBe(
      LINE_FONT_SIZE,
    );
  },
};

// A file chosen: asked about for the first account, it takes the zone's place
// as a New bank format, and the button is enabled.
export const FileChosen: Story = {
  play: async ({ canvasElement }) => {
    await openWizard(canvasElement);
    await chooseSampleFile(canvasElement);
    await waitForOnePreview(FIRST_ACCOUNT);
    await expectFileShown(canvasElement, NEW_FORMAT, 'new-format-reference');
  },
};

// The file of a bank with a stored profile: the slot names it.
export const KnownBank: Story = {
  beforeEach: () => {
    bridge = installFakeAccounts(SAMPLE_ACCOUNTS, {
      handlers: answerImport(KNOWN_BANK_PREVIEW),
    });
  },
  play: async ({ canvasElement }) => {
    await openWizard(canvasElement);
    await chooseSampleFile(canvasElement);
    await waitForOnePreview(FIRST_ACCOUNT);
    await expectFileShown(canvasElement, KNOWN_BANK, 'known-bank-reference');
  },
};

// Another account chosen shows as the only chosen one, and the file is asked
// about for it.
export const OtherAccount: Story = {
  play: async ({ canvasElement }) => {
    await openWizard(canvasElement);
    await userEvent.click(
      within(theHolder(canvasElement)).getByText(OTHER_ACCOUNT_NAME),
    );
    await expect(chosenNames(canvasElement), 'the account clicked').toEqual([
      OTHER_ACCOUNT_NAME,
    ]);
    await chooseSampleFile(canvasElement);
    await waitForOnePreview(OTHER_ACCOUNT);
  },
};

// Without any account there is nowhere to import into: the drop zone is
// disabled, and a dropped file, a CSV or not, sends nothing and shows no
// snackbar.
export const NoAccountFileChosen: Story = {
  beforeEach: () => {
    bridge = install([]);
  },
  play: async ({ canvasElement }) => {
    await openWizard(canvasElement);
    const zone = within(theHolder(canvasElement)).getByRole('button', {
      name: /^Drop a bank CSV here/,
    });
    await expect(zone, 'the zone').toBeDisabled();

    for (const file of [createSampleFile(), new File(['invented'], PDF_NAME)]) {
      const load = new DataTransfer();
      load.items.add(file);
      await fireEvent(
        zone,
        new DragEvent('drop', {
          bubbles: true,
          cancelable: true,
          composed: true,
          dataTransfer: load,
        }),
      );
    }
    await waitTwoFrames();
    await expect(
      (bridge?.requests ?? [])
        .map(({ channel }) => channel)
        .filter((channel) => channel.startsWith('import:')),
      'nothing sent',
    ).toEqual([]);
    await expect(
      readTexts(findNotifications(canvasElement)),
      'no snackbar',
    ).toEqual([]);
  },
};

// While the first answer is on its way there is no file yet; it comes with the
// answer.
export const AnswerPending: Story = {
  beforeEach: () => {
    bridge = installFakeAccounts(SAMPLE_ACCOUNTS, {
      handlers: answerImport(),
      pending: ['import:preview'],
    });
  },
  play: async ({ canvasElement }) => {
    await openWizard(canvasElement);
    await chooseSampleFile(canvasElement);
    await waitForOnePreview(FIRST_ACCOUNT);
    await waitTwoFrames();
    await expectNoFile(canvasElement);

    bridge?.release('import:preview');
    await expectFileShown(canvasElement, NEW_FORMAT, 'new-format-reference');
  },
};

// Remove brings the zone back and disables the button.
export const FileRemoved: Story = {
  play: async ({ canvasElement }) => {
    await openWizard(canvasElement);
    await chooseSampleFile(canvasElement);
    await waitForOnePreview(FIRST_ACCOUNT);
    await expectFileShown(canvasElement, NEW_FORMAT, 'new-format-reference');

    await userEvent.click(
      within(theHolder(canvasElement)).getByRole('button', { name: 'Remove' }),
    );
    await expectNoFile(canvasElement);
  },
};

// A dropped PDF is refused: the hook's error is the only snackbar, the zone
// stays and so does the disabled button.
export const PdfDropped: Story = {
  play: async ({ canvasElement }) => {
    await openWizard(canvasElement);
    const load = new DataTransfer();
    load.items.add(new File(['invented'], PDF_NAME));
    const zone = within(theHolder(canvasElement)).getByRole('button', {
      name: /^Drop a bank CSV here/,
    });
    await fireEvent(
      zone,
      new DragEvent('drop', {
        bubbles: true,
        cancelable: true,
        composed: true,
        dataTransfer: load,
      }),
    );
    await waitForSnackbars(canvasElement, PDF_ERROR);
    await expectNoFile(canvasElement);
  },
};

// On to the second step: the sample's figures in the file step's place, and
// "Summary" enabled although the balances differ.
export const Forward: Story = {
  play: async ({ canvasElement }) => {
    await openWizard(canvasElement);
    await openPreview(canvasElement, FIRST_ACCOUNT);
    const wizard = within(theHolder(canvasElement));
    await expect(
      theCopy(canvasElement, 'preview-reference'),
      'the preview step, no Duplicate kept',
    ).toBeVisible();
    await expect(wizard.queryByText(FILE_NAME), 'the file step').toBeNull();

    await expect(
      wizard.getByText(NOTICE_TITLE, { normalizer: (text) => text }),
    ).toBeVisible();
    const button = summaryButton(canvasElement);
    await expect(button, 'on to the last step').toBeEnabled();
    await expect(
      button.isEqualNode(findReference(canvasElement, 'summary-reference')),
      'the primary button with its arrow',
    ).toBe(true);
  },
};

// All the way from "File" over "Preview" to "Summary": each step's line and
// button, and on the last step its figures, its line and Back.
export const ForwardToSummary: Story = {
  play: async ({ canvasElement }) => {
    await openWizard(canvasElement);
    await expect(await findStepLine(canvasElement)).toBeVisible();
    await chooseSampleFile(canvasElement);
    await expectFileShown(canvasElement, NEW_FORMAT, 'new-format-reference');

    await goForward(canvasElement);
    await expect(
      summaryButton(canvasElement).isEqualNode(
        findReference(canvasElement, 'summary-reference'),
      ),
      'the primary button with its arrow',
    ).toBe(true);

    await openSummary(canvasElement);
    const wizard = within(theHolder(canvasElement));
    await expect(
      SUMMARY_LABELS.map((label) => readSummaryFigure(canvasElement, label)),
      'the figures of the last step',
    ).toEqual(SUMMARY_FIGURES);
    await expect(wizard.getByText('Target: Postbank Giro')).toBeVisible();
    await expect(
      wizard.queryByText('Rows in file'),
      'the preview step',
    ).toBeNull();
    await expect(
      wizard
        .getByRole('button', { name: BACK })
        .isEqualNode(findReference(canvasElement, 'back-reference')),
      'the secondary button with its arrow',
    ).toBe(true);
    const button = await expectImportEnabled(canvasElement, IMPORT);
    await expect(
      button.isEqualNode(findReference(canvasElement, 'import-reference')),
      'the primary button with its check',
    ).toBe(true);
  },
};

// The second step's footer: Back at the left, then the line, and the button on
// to the last step at the right.
export const SecondStepFooter: Story = {
  play: async ({ canvasElement }) => {
    await openWizard(canvasElement);
    const line = await openPreview(canvasElement, FIRST_ACCOUNT);
    const back = within(theHolder(canvasElement)).getByRole('button', {
      name: BACK,
    });
    await expect(
      back.isEqualNode(findReference(canvasElement, 'back-reference')),
      'the secondary button with its arrow',
    ).toBe(true);

    const button = summaryButton(canvasElement);
    await expect(button, 'on to the last step').toBeEnabled();
    const foot = footerOf(line).getBoundingClientRect();
    const backBox = back.getBoundingClientRect();
    await expect(backBox.left, 'Back at the left').toBeCloseTo(foot.left, 1);
    await expect(
      readTextBox(line).left - backBox.right,
      'Back to line',
    ).toBeCloseTo(FOOTER_GAP, 1);
    await expect(
      button.getBoundingClientRect().right,
      'the button at the right',
    ).toBeCloseTo(foot.right, 1);
  },
};

// Back leads to the first step, with the account and the file kept.
export const BackByButton: Story = {
  play: async ({ canvasElement }) => {
    await openOtherAccountsPreview(canvasElement);
    await pressBack(canvasElement);
    await expectFirstStepKept(canvasElement);
  },
};

// So does a click on the ticked step.
export const BackByStepper: Story = {
  play: async ({ canvasElement }) => {
    await openOtherAccountsPreview(canvasElement);
    await userEvent.click(
      within(theHolder(canvasElement)).getByRole('button', { name: 'File' }),
    );
    await expectFirstStepKept(canvasElement);
  },
};

// Back leads from the last step to the second and from there to the first, with
// the account and the file kept and nothing asked again.
export const BackFromSummaryByButton: Story = {
  play: async ({ canvasElement }) => {
    await openOtherAccountsPreview(canvasElement);
    await openSummary(canvasElement);

    await pressBack(canvasElement);
    await expectPreviewKept(canvasElement);

    await pressBack(canvasElement);
    await expectFirstStepKept(canvasElement);
  },
};

// A click on the ticked "Preview" leads to the second step.
export const BackFromSummaryToPreview: Story = {
  play: async ({ canvasElement }) => {
    await openOtherAccountsPreview(canvasElement);
    await openSummary(canvasElement);
    await userEvent.click(
      within(theHolder(canvasElement)).getByRole('button', { name: 'Preview' }),
    );
    await expectPreviewKept(canvasElement);
  },
};

// One on the ticked "File" leads straight to the first.
export const BackFromSummaryToFile: Story = {
  play: async ({ canvasElement }) => {
    await openOtherAccountsPreview(canvasElement);
    await openSummary(canvasElement);
    await userEvent.click(
      within(theHolder(canvasElement)).getByRole('button', { name: 'File' }),
    );
    await expectFirstStepKept(canvasElement);
  },
};

// Another account chosen first: the last step names it as the target.
export const OtherAccountsSummary: Story = {
  play: async ({ canvasElement }) => {
    await openOtherAccountsPreview(canvasElement);
    await openSummary(canvasElement);
    await expect(
      within(theHolder(canvasElement)).getByText(
        `Target: ${OTHER_ACCOUNT_NAME}`,
      ),
    ).toBeVisible();
  },
};

// One New row: the singular.
export const OneNewRow: Story = {
  beforeEach: () => {
    installPreview(previewWithNewRows(1));
  },
  play: async ({ canvasElement }) => {
    await openWizard(canvasElement);
    await openPreview(canvasElement, FIRST_ACCOUNT);
    await openSummary(canvasElement);
    await expectImportEnabled(canvasElement, 'Import 1 row');
  },
};

// Without a New row the steps lead to the last one as ever, where the button
// stands disabled. Back from there a Duplicate can be kept: it is a New row, so
// the button is enabled.
export const NoNewRow: Story = {
  beforeEach: () => {
    installPreview(previewWithNewRows(0));
  },
  play: async ({ canvasElement }) => {
    await openWizard(canvasElement);
    await openPreview(canvasElement, FIRST_ACCOUNT);
    await openSummary(canvasElement);
    await expect(
      within(theHolder(canvasElement)).getByRole('button', {
        name: IMPORT_NOTHING,
      }),
      `${IMPORT_NOTHING}, disabled`,
    ).toBeDisabled();

    await pressBack(canvasElement);
    await expectSecondStep(canvasElement);
    await pressImportAnyway(canvasElement, MARKET);
    await waitFor(async () => {
      await expect(summaryButton(canvasElement), 'answered').toBeEnabled();
    });
    await openSummary(canvasElement);
    await expectImportEnabled(canvasElement, 'Import 1 row');
  },
};

// A count over a thousand is grouped.
export const ManyNewRows: Story = {
  beforeEach: () => {
    installPreview(previewWithNewRows(1_234));
  },
  play: async ({ canvasElement }) => {
    await openWizard(canvasElement);
    await openPreview(canvasElement, FIRST_ACCOUNT);
    await openSummary(canvasElement);
    await expectImportEnabled(canvasElement, 'Import 1.234 rows');
  },
};

// A known bank's mapping is folded until Show mapping opens it, and still open
// after going back and forth.
export const MappingStaysOpen: Story = {
  beforeEach: () => {
    installPreview(KNOWN_BANK_PREVIEW);
  },
  play: async ({ canvasElement }) => {
    await openWizard(canvasElement);
    await openPreview(canvasElement, FIRST_ACCOUNT);
    await expect(
      theCopy(canvasElement, 'folded-mapping-reference'),
      'the mapping folded',
    ).toBeVisible();

    await userEvent.click(
      within(theHolder(canvasElement)).getByRole('button', {
        name: SHOW_MAPPING,
      }),
    );
    await expect(
      theCopy(canvasElement, 'open-mapping-reference'),
      'the mapping opened',
    ).toBeVisible();

    await pressBack(canvasElement);
    await expect(await findStepLine(canvasElement)).toBeVisible();
    await goForward(canvasElement);
    await expect(
      theCopy(canvasElement, 'open-mapping-reference'),
      'the mapping still open',
    ).toBeVisible();
  },
};

// Another column chosen: the Select shows it at once, the figures follow with
// the answer to the one request.
export const ColumnChosen: Story = {
  play: async ({ canvasElement }) => {
    await openWizard(canvasElement);
    await openPreview(canvasElement, FIRST_ACCOUNT);
    await expect(readFigures(canvasElement), 'the first figures').toEqual(
      SAMPLE_FIGURES,
    );

    holdNextPreview(OTHER_MERCHANT_PREVIEW);
    await chooseColumn(canvasElement, 'Merchant', OTHER_MERCHANT);
    await expect(
      theSelect(canvasElement, 'Merchant'),
      'the choice at once',
    ).toHaveDisplayValue(OTHER_MERCHANT);
    await waitForOneMappingAsked(OTHER_MERCHANT_MAPPING);
    await waitTwoFrames();
    await expect(readFigures(canvasElement), 'not answered yet').toEqual(
      SAMPLE_FIGURES,
    );

    bridge?.release('import:preview');
    await waitForOtherMerchant(canvasElement);
    await waitTwoFrames();
    await waitForOneMappingAsked(OTHER_MERCHANT_MAPPING);
  },
};

// The chosen column is still there after going back and forth, and nothing is
// asked again.
export const ColumnKept: Story = {
  play: async ({ canvasElement }) => {
    await openWizard(canvasElement);
    await openPreview(canvasElement, FIRST_ACCOUNT);
    installPreview(OTHER_MERCHANT_PREVIEW);
    await chooseColumn(canvasElement, 'Merchant', OTHER_MERCHANT);
    await waitForOtherMerchant(canvasElement);

    await pressBack(canvasElement);
    await expect(await findStepLine(canvasElement)).toBeVisible();
    await goForward(canvasElement);
    await waitForOtherMerchant(canvasElement);
    await waitTwoFrames();
    await waitForOneMappingAsked(OTHER_MERCHANT_MAPPING);
  },
};

// While the answer for a new column is on its way, the button is disabled on
// both steps.
export const ColumnPending: Story = {
  play: async ({ canvasElement }) => {
    await openWizard(canvasElement);
    await openPreview(canvasElement, FIRST_ACCOUNT);
    holdNextPreview(OTHER_MERCHANT_PREVIEW);
    await chooseColumn(canvasElement, 'Merchant', OTHER_MERCHANT);
    await waitForOneMappingAsked(OTHER_MERCHANT_MAPPING);
    await waitTwoFrames();
    await expectSummaryDisabled(canvasElement);

    await pressBack(canvasElement);
    await expect(await findStepLine(canvasElement)).toBeVisible();
    await expect(
      nextButton(canvasElement),
      'the first step, the column not answered yet',
    ).toBeDisabled();

    bridge?.release('import:preview');
    await waitFor(async () => {
      await expect(nextButton(canvasElement), 'answered').toBeEnabled();
    });
    await goForward(canvasElement);
    await openSummary(canvasElement);
    await expectImportEnabled(canvasElement, 'Import 25 rows');
  },
};

// The same on the first step while the answer for a new account is.
export const AccountPending: Story = {
  play: async ({ canvasElement }) => {
    await openWizard(canvasElement);
    await chooseSampleFile(canvasElement);
    await waitFor(async () => {
      await expect(nextButton(canvasElement), 'a file read').toBeEnabled();
    });

    holdNextPreview(SAMPLE_PREVIEW);
    await userEvent.click(
      within(theHolder(canvasElement)).getByText(OTHER_ACCOUNT_NAME),
    );
    await waitForOnePreview(OTHER_ACCOUNT);
    await waitTwoFrames();
    await expect(
      nextButton(canvasElement),
      'the account not answered yet',
    ).toBeDisabled();

    bridge?.release('import:preview');
    await waitFor(async () => {
      await expect(nextButton(canvasElement), 'answered').toBeEnabled();
    });
  },
};

// An Unreadable row disables the second step's button, but not the way to the
// mapping.
export const UnreadableRow: Story = {
  beforeEach: () => {
    installPreview(UNREADABLE_PREVIEW);
  },
  play: async ({ canvasElement }) => {
    await openWizard(canvasElement);
    await openPreview(canvasElement, FIRST_ACCOUNT);
    await expectSummaryDisabled(canvasElement);

    await pressBack(canvasElement);
    await expect(await findStepLine(canvasElement)).toBeVisible();
    await expectNextEnabled(canvasElement);
  },
};

// A mapping the user opened stays open while Unreadable rows come and go.
export const OpenedMappingAfterUnreadableRow: Story = {
  beforeEach: () => {
    installPreview(KNOWN_BANK_PREVIEW);
  },
  play: async ({ canvasElement }) => {
    await openWizard(canvasElement);
    await openPreview(canvasElement, FIRST_ACCOUNT);
    await userEvent.click(
      within(theHolder(canvasElement)).getByRole('button', {
        name: SHOW_MAPPING,
      }),
    );

    installPreview(UNREADABLE_PREVIEW);
    await chooseColumn(canvasElement, 'Amount', 'Saldo');
    await expect(
      await within(theHolder(canvasElement)).findByText(UNREADABLE_TITLE),
    ).toBeVisible();

    installPreview(KNOWN_BANK_PREVIEW);
    await chooseColumn(canvasElement, 'Amount', 'Betrag');
    await waitFor(async () => {
      await expect(
        theCopy(canvasElement, 'open-mapping-reference'),
        'no Unreadable row, the mapping still open',
      ).toBeVisible();
    });
  },
};

// One that only an Unreadable row opened folds again after it.
export const MappingFoldsAfterUnreadableRow: Story = {
  beforeEach: () => {
    installPreview(UNREADABLE_PREVIEW);
  },
  play: async ({ canvasElement }) => {
    await openWizard(canvasElement);
    await openPreview(canvasElement, FIRST_ACCOUNT);

    installPreview(KNOWN_BANK_PREVIEW);
    await chooseColumn(canvasElement, 'Amount', 'Saldo');
    await waitFor(async () => {
      await expect(
        theCopy(canvasElement, 'folded-mapping-reference'),
        'no Unreadable row, the mapping folded',
      ).toBeVisible();
    });
  },
};

// A change that fails: its error with the title alone, the column and the
// figures of the last answer, and the button enabled again.
export const FailedColumn: Story = {
  play: async ({ canvasElement }) => {
    await openWizard(canvasElement);
    await openPreview(canvasElement, FIRST_ACCOUNT);
    holdNextFailure();
    await chooseColumn(canvasElement, 'Merchant', OTHER_MERCHANT);
    await waitForOneMappingAsked(OTHER_MERCHANT_MAPPING);
    await waitTwoFrames();
    await expectSummaryDisabled(canvasElement);

    bridge?.release('import:preview');
    await waitForSnackbars(canvasElement, [`Couldn't read ${FILE_NAME}`]);
    await expect(
      readColumn(canvasElement, 'Merchant'),
      'the column answered last',
    ).toEqual(SAMPLE_MERCHANT);
    await expect(
      readFigures(canvasElement),
      'the figures answered last',
    ).toEqual(SAMPLE_FIGURES);
    await openSummary(canvasElement);
    await expectImportEnabled(canvasElement, IMPORT);
  },
};

// A Duplicate kept is asked about once, by its place, and becomes a New row;
// given back, it is skipped again.
export const DuplicateKept: Story = {
  play: async ({ canvasElement }) => {
    await openWizard(canvasElement);
    await openPreview(canvasElement, FIRST_ACCOUNT);
    await expectNoneKept(canvasElement);

    await keepMarket(canvasElement);
    await waitTwoFrames();
    await waitForOneKeptAsked(FIRST_ACCOUNT, [MARKET_PLACE]);

    installPreview(SAMPLE_PREVIEW);
    await pressImportAnyway(canvasElement, MARKET);
    await waitForOneKeptAsked(FIRST_ACCOUNT, []);
    await waitForFigures(canvasElement, SAMPLE_FIGURES);
    await expectNoneKept(canvasElement);
    await waitTwoFrames();
    await waitForOneKeptAsked(FIRST_ACCOUNT, []);
  },
};

// On the last step a Kept duplicate counts: it is imported, and left
// uncategorised like every New row.
export const DuplicateOnSummary: Story = {
  play: async ({ canvasElement }) => {
    await openWizard(canvasElement);
    await openPreview(canvasElement, FIRST_ACCOUNT);
    await keepMarket(canvasElement);

    await openSummary(canvasElement);
    await expect(
      readSummaryFigure(canvasElement, UNCATEGORISED_LABEL),
      'the rows left uncategorised',
    ).toBe('21');
    await expectImportEnabled(canvasElement, IMPORT_WITH_MARKET);
  },
};

// With every Duplicate kept, the Preview step, the Summary step and the done card
// say the same: five found, five imported anyway.
export const EveryDuplicateKept: Story = {
  play: async ({ canvasElement }) => {
    await openWizard(canvasElement);
    await openPreview(canvasElement, FIRST_ACCOUNT);
    const wizard = within(theHolder(canvasElement));
    for (const box of wizard.getAllByRole('checkbox', {
      name: IMPORT_ANYWAY,
    })) {
      await userEvent.click(box);
    }
    await waitForFigures(canvasElement, ALL_KEPT_FIGURES);

    await openSummary(canvasElement);
    await expect(
      readTexts(theHolder(canvasElement)),
      'the line of the Summary step',
    ).toContain('5 duplicates found · 5 imported anyway');

    await pressImport(canvasElement, 'Import 25 rows');
    await expect(await wizard.findByText(DONE)).toBeVisible();
    await expect(
      readTexts(theHolder(canvasElement)),
      'the sentence of the done card',
    ).toContain(
      '25 rows are left uncategorised. 5 duplicates found · 5 imported anyway.',
    );
  },
};

// While the answer is on its way the box is checked already, the figures are
// the old ones and the button is disabled.
export const DuplicatePending: Story = {
  play: async ({ canvasElement }) => {
    await openWizard(canvasElement);
    await openPreview(canvasElement, FIRST_ACCOUNT);
    holdNextPreview(SAMPLE_PREVIEW);
    await pressImportAnyway(canvasElement, MARKET);
    await expect(readKept(canvasElement), 'the choice at once').toEqual([
      MARKET,
    ]);
    await waitForOneKeptAsked(FIRST_ACCOUNT, [MARKET_PLACE]);
    await waitTwoFrames();
    await expect(readFigures(canvasElement), 'not answered yet').toEqual(
      SAMPLE_FIGURES,
    );
    await expectSummaryDisabled(canvasElement);

    bridge?.release('import:preview');
    await waitForFigures(canvasElement, MARKET_KEPT_FIGURES);
    await expectMarketKept(canvasElement);
  },
};

// The Kept duplicate is still there after going back and forth, and nothing is
// asked again.
export const DuplicateStillKept: Story = {
  play: async ({ canvasElement }) => {
    await openWizard(canvasElement);
    await openPreview(canvasElement, FIRST_ACCOUNT);
    await keepMarket(canvasElement);

    await pressBack(canvasElement);
    await expect(await findStepLine(canvasElement)).toBeVisible();
    await goForward(canvasElement);
    await expectMarketKept(canvasElement);
    await waitTwoFrames();
    await waitForOneKeptAsked(FIRST_ACCOUNT, [MARKET_PLACE]);
  },
};

// Another account chosen on the first step: which rows are suspected depends on
// it, so none is kept any more.
export const NoneKeptForAnotherAccount: Story = {
  play: async ({ canvasElement }) => {
    await openWizard(canvasElement);
    await openPreview(canvasElement, FIRST_ACCOUNT);
    await keepMarket(canvasElement);

    await pressBack(canvasElement);
    await expect(await findStepLine(canvasElement)).toBeVisible();
    installPreview(SAMPLE_PREVIEW);
    await userEvent.click(
      within(theHolder(canvasElement)).getByText(OTHER_ACCOUNT_NAME),
    );
    await waitForOneKeptAsked(OTHER_ACCOUNT, []);
    await waitFor(async () => {
      await expect(nextButton(canvasElement), 'answered').toBeEnabled();
    });
    await goForward(canvasElement);
    await expectNoneKept(canvasElement);
  },
};

// A choice that fails: its error with the title alone, the Kept duplicate and
// the figures of the last answer, and the button enabled again.
export const FailedDuplicate: Story = {
  play: async ({ canvasElement }) => {
    await openWizard(canvasElement);
    await openPreview(canvasElement, FIRST_ACCOUNT);
    await keepMarket(canvasElement);

    holdNextFailure();
    await pressImportAnyway(canvasElement, MUSIC);
    await expect(readKept(canvasElement), 'both at once').toEqual([
      MARKET,
      MUSIC,
    ]);
    await waitForOneKeptAsked(FIRST_ACCOUNT, [MARKET_PLACE, MUSIC_PLACE]);
    await waitTwoFrames();
    await expectSummaryDisabled(canvasElement);

    bridge?.release('import:preview');
    await waitForSnackbars(canvasElement, [`Couldn't read ${FILE_NAME}`]);
    await expectMarketKept(canvasElement);
  },
};

// "Import 20 rows" sends the file with its bytes for the first account, with
// the mapping main guessed, and then the accounts are read once more.
export const ImportStored: Story = {
  play: async ({ canvasElement }) => {
    await openSampleImport(canvasElement);
    installForImport();
    await pressImport(canvasElement, IMPORT);
    await waitForStored(SAMPLE_COMMIT);
  },
};

// The account, the column and the Duplicate the user chose are what is sent.
export const ImportWithChoices: Story = {
  play: async ({ canvasElement }) => {
    await openChosenImport(canvasElement);
    installForImport();
    await pressImport(canvasElement, IMPORT_WITH_MARKET);
    await waitForStored(CHOSEN_COMMIT);
  },
};

// Without a New row a press of the last step's button sends nothing.
export const NothingSentWithoutNewRow: Story = {
  beforeEach: () => {
    installPreview(previewWithNewRows(0));
  },
  play: async ({ canvasElement }) => {
    await openSampleImport(canvasElement);
    installForImport();
    await userEvent.click(
      within(theHolder(canvasElement)).getByRole('button', {
        name: IMPORT_NOTHING,
      }),
    );
    await waitForChannels([]);
  },
};

// While the import is on its way a second press sends nothing, and the accounts
// are read only once it is stored.
export const SecondPressWhilePending: Story = {
  play: async ({ canvasElement }) => {
    await openSampleImport(canvasElement);
    installForImport({ pending: ['import:commit'] });
    await pressImport(canvasElement, IMPORT);
    await waitForChannels(['import:commit']);

    await userEvent.click(
      within(theHolder(canvasElement)).getByRole('button', { name: IMPORT }),
    );
    await waitForChannels(['import:commit']);

    bridge?.release('import:commit');
    await waitForStored(SAMPLE_COMMIT);
  },
};

// A rejected import: its error with the title alone, the last step still there
// with its button, everything chosen kept on the steps before it, and nothing
// read again.
export const RejectedImport: Story = {
  play: async ({ canvasElement }) => {
    await openChosenImport(canvasElement);
    installForImport({ failing: ['import:commit'] });
    await pressImport(canvasElement, IMPORT_WITH_MARKET);

    await waitForSnackbars(canvasElement, [IMPORT_ERROR]);
    await expect(
      findNotifications(canvasElement).isEqualNode(
        findReference(canvasElement, 'import-error-reference'),
      ),
      'the error snackbar, its title and a close button only',
    ).toBe(true);
    await waitForChannels(['import:commit']);
    await expect(
      within(theHolder(canvasElement)).getByText(THIRD_STEP_LINE),
      'still the last step',
    ).toBeVisible();
    await expect(
      within(theHolder(canvasElement)).getByText(
        `Target: ${OTHER_ACCOUNT_NAME}`,
      ),
      'the account kept',
    ).toBeVisible();
    await expectImportEnabled(canvasElement, IMPORT_WITH_MARKET);

    await pressBack(canvasElement);
    await expectSecondStep(canvasElement);
    await expect(
      readColumn(canvasElement, DATE_FIELD),
      'the column kept',
    ).toEqual([OTHER_DATE, OTHER_DATE_VALUE]);
    await expect(readKept(canvasElement), 'the Duplicate kept').toEqual([
      MARKET,
    ]);

    await pressBack(canvasElement);
    await expect(await findStepLine(canvasElement)).toBeVisible();
    await expectFileShown(canvasElement, NEW_FORMAT, 'other-account-reference');
    await waitForChannels(['import:commit']);
  },
};

// A rejected import, then a retry that is stored: the error takes the place of
// an earlier one under its key, the retry sends the same import and removes the
// error, and the other snackbars stay.
export const ImportAfterRejectedImport: Story = {
  render: () => renderWizard(<OtherSnackbars earlierKey={IMPORT_ERROR_KEY} />),
  play: async ({ canvasElement }) => {
    await openChosenImport(canvasElement);
    await userEvent.click(
      within(canvasElement).getByRole('button', { name: SHOW_OTHERS }),
    );
    await waitForSnackbars(canvasElement, [
      OTHER_TITLE,
      OTHER_KEYED_TITLE,
      EARLIER_TITLE,
    ]);
    installForImport({ failing: ['import:commit'] });
    await pressImport(canvasElement, IMPORT_WITH_MARKET);
    await waitForSnackbars(canvasElement, [
      OTHER_TITLE,
      OTHER_KEYED_TITLE,
      IMPORT_ERROR,
    ]);

    installForImport();
    await pressImport(canvasElement, IMPORT_WITH_MARKET);
    await waitForStored(CHOSEN_COMMIT);
    const notifications = within(findNotifications(canvasElement));
    await expect(
      notifications.queryByText(IMPORT_ERROR),
      'the error gone',
    ).toBeNull();
    for (const title of [OTHER_TITLE, OTHER_KEYED_TITLE]) {
      await expect(notifications.getByText(title)).toBeVisible();
    }
  },
};

// Once the import is stored, its done card stands alone in the wizard's place. It
// does not wait for the accounts to be read again, and stays when they are.
export const DoneCard: Story = {
  play: async ({ canvasElement }) => {
    await openSampleImport(canvasElement);
    installForImport({ pending: ['accounts:list'] });
    await pressImport(canvasElement, IMPORT);
    await waitForStored(SAMPLE_COMMIT);
    await waitForDoneCard(canvasElement, SAMPLE_DONE);

    bridge?.release('accounts:list');
    await waitTwoFrames();
    await waitForDoneCard(canvasElement, SAMPLE_DONE);
  },
};

// With another account chosen and a Duplicate kept the card names that account
// and counts 21 rows, and one of five Duplicates imported anyway.
export const DoneCardOfChoices: Story = {
  play: async ({ canvasElement }) => {
    await openChosenImport(canvasElement);
    await pressImport(canvasElement, IMPORT_WITH_MARKET);
    await waitForDoneCard(canvasElement, CHOSEN_DONE);
  },
};

// Another account chosen on the first step while the import is on its way: the
// card still counts and names what was sent, and takes that step's place.
export const DoneCardOfSentImport: Story = {
  play: async ({ canvasElement }) => {
    await openChosenImport(canvasElement);
    installForImport({ pending: ['import:commit'] });
    await pressImport(canvasElement, IMPORT_WITH_MARKET);

    await pressBack(canvasElement);
    await pressBack(canvasElement);
    await userEvent.click(
      await within(theHolder(canvasElement)).findByText('Postbank Giro'),
    );
    await waitForChannels(['import:commit', 'import:preview']);
    await waitFor(async () => {
      await expect(nextButton(canvasElement), 'answered').toBeEnabled();
    });

    bridge?.release('import:commit');
    await waitForDoneCard(canvasElement, CHOSEN_DONE);
  },
};

// The accounts cannot be read again: the import is stored all the same, so the
// card stays and no read error takes its place.
export const DoneCardAfterFailedReRead: Story = {
  play: async ({ canvasElement }) => {
    await openChosenImport(canvasElement);
    installForImport({ failing: ['accounts:list'] });
    await pressImport(canvasElement, IMPORT_WITH_MARKET);
    await waitForStored(CHOSEN_COMMIT);
    await waitForDoneCard(canvasElement, CHOSEN_DONE);
  },
};

// A rejected import shows no card; the retry that is stored does.
export const DoneCardAfterRejectedImport: Story = {
  play: async ({ canvasElement }) => {
    await openSampleImport(canvasElement);
    installForImport({ failing: ['import:commit'] });
    await pressImport(canvasElement, IMPORT);
    await waitForSnackbars(canvasElement, [IMPORT_ERROR]);
    await waitTwoFrames();
    await expect(
      within(theHolder(canvasElement)).queryByText(DONE),
      'nothing stored, so no card',
    ).toBeNull();

    installForImport();
    await pressImport(canvasElement, IMPORT);
    await waitForDoneCard(canvasElement, SAMPLE_DONE);
  },
};

// After an import and one press of "Go to dashboard" on its done card, that Page
// has been reported once, and nothing else.
export const GoToDashboard: Story = {
  play: async ({ args, canvasElement }) => {
    await openSampleImport(canvasElement);
    await pressImport(canvasElement, IMPORT);
    await waitForDoneCard(canvasElement, SAMPLE_DONE);
    await userEvent.click(
      within(theHolder(canvasElement)).getByRole('button', { name: DASHBOARD }),
    );
    await expect(
      mocked(args.onNavigate).mock.calls,
      'the Page, reported once',
    ).toEqual([['dashboard']]);
  },
};

// After an import into the second account with another column and a Kept
// duplicate, "Import another file" starts afresh: the first account, no file and
// a disabled button.
export const AnotherFile: Story = {
  play: async ({ canvasElement }) => {
    await openChosenImport(canvasElement);
    await pressImport(canvasElement, IMPORT_WITH_MARKET);
    await waitForDoneCard(canvasElement, CHOSEN_DONE);
    await startAnother(canvasElement);
  },
};

// The mapping of a known bank, opened and changed for the first file, is folded
// again for the next one, which is asked about without a mapping of its own.
export const MappingFoldedForAnotherFile: Story = {
  beforeEach: () => {
    installPreview(KNOWN_BANK_PREVIEW);
  },
  play: async ({ canvasElement }) => {
    await openWizard(canvasElement);
    await openPreview(canvasElement, FIRST_ACCOUNT);
    await userEvent.click(
      within(theHolder(canvasElement)).getByRole('button', {
        name: SHOW_MAPPING,
      }),
    );
    await expect(
      theCopy(canvasElement, 'open-mapping-reference'),
      'the mapping opened',
    ).toBeVisible();
    await chooseColumn(canvasElement, DATE_FIELD, OTHER_DATE);
    await waitFor(async () => {
      await expect(summaryButton(canvasElement), 'answered').toBeEnabled();
    });
    await openSummary(canvasElement);
    await pressImport(canvasElement, IMPORT);
    await waitForDoneCard(canvasElement, SAMPLE_DONE);

    await startAnother(canvasElement, KNOWN_BANK_PREVIEW);
    await openPreview(canvasElement, FIRST_ACCOUNT);
    await expect(
      bridge?.requests.at(-1)?.request,
      'no mapping of its own',
    ).toHaveProperty('mapping', null);
    await expect(
      theCopy(canvasElement, 'folded-mapping-reference'),
      'the mapping folded again',
    ).toBeVisible();
  },
};

// A Duplicate kept in the last import is not kept in the next file: none is
// asked for, and every box is unchecked.
export const NoneKeptForAnotherFile: Story = {
  play: async ({ canvasElement }) => {
    await openChosenImport(canvasElement);
    await pressImport(canvasElement, IMPORT_WITH_MARKET);
    await waitForDoneCard(canvasElement, CHOSEN_DONE);

    await startAnother(canvasElement);
    await openPreview(canvasElement, FIRST_ACCOUNT);
    await waitForOneKeptAsked(FIRST_ACCOUNT, []);
    await expectNoneKept(canvasElement);
  },
};

// A second import right after the first, whose accounts are still being read
// again: it is stored too, and its card counts and names its own.
export const SecondImport: Story = {
  play: async ({ canvasElement }) => {
    await openSampleImport(canvasElement);
    installForImport({ pending: ['accounts:list'] });
    await pressImport(canvasElement, IMPORT);
    await waitForStored(SAMPLE_COMMIT);
    await waitForDoneCard(canvasElement, SAMPLE_DONE);

    await startAnother(canvasElement);
    await openChosenImport(canvasElement);
    installForImport();
    await pressImport(canvasElement, IMPORT_WITH_MARKET);
    await waitForStored(CHOSEN_COMMIT);
    await waitForDoneCard(canvasElement, CHOSEN_DONE);
  },
};

// The accounts could not be read again after the import: the card stands all
// the same, and "Import another file" then shows the read error alone, with no
// further read.
export const AnotherFileAfterFailedReRead: Story = {
  play: async ({ canvasElement }) => {
    await openSampleImport(canvasElement);
    installForImport({ failing: ['accounts:list'] });
    await pressImport(canvasElement, IMPORT);
    await waitForStored(SAMPLE_COMMIT);
    await waitForDoneCard(canvasElement, SAMPLE_DONE);

    await pressAnother(canvasElement);
    const holder = theHolder(canvasElement);
    await waitFor(async () => {
      await expect(readTexts(holder), 'the read error alone').toEqual([
        READ_ERROR,
      ]);
    });
    await expect(
      holder.firstElementChild?.isEqualNode(
        findReference(canvasElement, 'error-reference'),
      ),
      'the error Snackbar with the title alone',
    ).toBe(true);
    await expect(holder.childElementCount, 'one element').toBe(1);
    await waitForStored(SAMPLE_COMMIT);
  },
};

// A stored import is confirmed with its New rows and its account, and every one
// of them is left uncategorised. The snackbar gets exactly 6 seconds, shows
// until they are over and is gone after them.
export const StoredImportConfirmed: Story = {
  play: async ({ canvasElement, mount }) => {
    const timers = await mountHeld(mount, STORED);
    await openSampleImport(canvasElement);
    await expect(timers, 'nothing timed before the import').toEqual([]);

    await pressImport(canvasElement, IMPORT);
    await waitForConfirmation(canvasElement, STORED);
    await waitTwoFrames();
    await expect(
      timers.map(({ delay }) => delay),
      'one timer of 6 seconds',
    ).toEqual([CONFIRMATION_TIME]);
    await expect(
      readTexts(findNotifications(canvasElement)),
      'still shown before its time is over',
    ).toEqual([STORED.title, STORED.message]);

    timers[0]?.run();
    await waitForSnackbars(canvasElement, []);
  },
};

// One New row: the singular in the title and in the message.
export const OneRowConfirmed: Story = {
  beforeEach: () => {
    installPreview(previewWithNewRows(1));
  },
  play: async ({ canvasElement, mount }) => {
    const confirmation = {
      title: 'Imported 1 row into Postbank Giro',
      message: '1 row left uncategorised.',
    };
    await mountHeld(mount, confirmation);
    await openSampleImport(canvasElement);
    await pressImport(canvasElement, 'Import 1 row');
    await waitForConfirmation(canvasElement, confirmation);
  },
};

// A count over a thousand is grouped in both texts.
export const ManyRowsConfirmed: Story = {
  beforeEach: () => {
    installPreview(previewWithNewRows(1_234));
  },
  play: async ({ canvasElement, mount }) => {
    const confirmation = {
      title: 'Imported 1.234 rows into Postbank Giro',
      message: '1.234 rows left uncategorised.',
    };
    await mountHeld(mount, confirmation);
    await openSampleImport(canvasElement);
    await pressImport(canvasElement, 'Import 1.234 rows');
    await waitForConfirmation(canvasElement, confirmation);
  },
};

// A Kept duplicate counts as a row, and the account chosen is the one named.
export const ChoicesConfirmed: Story = {
  play: async ({ canvasElement, mount }) => {
    await mountHeld(mount, STORED_WITH_CHOICES);
    await openChosenImport(canvasElement);
    await pressImport(canvasElement, IMPORT_WITH_MARKET);
    await waitForConfirmation(canvasElement, STORED_WITH_CHOICES);
  },
};

// Another account and no Kept duplicate chosen while the import is on its way:
// the snackbar still counts and names what was sent.
export const SentImportConfirmed: Story = {
  play: async ({ canvasElement, mount }) => {
    await mountHeld(mount, STORED_WITH_CHOICES);
    await openChosenImport(canvasElement);
    installForImport({ pending: ['import:commit'] });
    await pressImport(canvasElement, IMPORT_WITH_MARKET);

    await pressBack(canvasElement);
    await expectSecondStep(canvasElement);
    await pressBack(canvasElement);
    await userEvent.click(
      await within(theHolder(canvasElement)).findByText('Postbank Giro'),
    );
    await waitForChannels(['import:commit', 'import:preview']);
    await waitFor(async () => {
      await expect(nextButton(canvasElement), 'answered').toBeEnabled();
    });
    await waitForSnackbars(canvasElement, []);

    bridge?.release('import:commit');
    await waitForConfirmation(canvasElement, STORED_WITH_CHOICES);
  },
};

// The snackbar does not wait for the accounts to be read again.
export const ConfirmedBeforeTheReRead: Story = {
  play: async ({ canvasElement, mount }) => {
    await mountHeld(mount, STORED);
    await openSampleImport(canvasElement);
    installForImport({ pending: ['accounts:list'] });
    await pressImport(canvasElement, IMPORT);
    await waitForStored(SAMPLE_COMMIT);
    await waitForConfirmation(canvasElement, STORED);
  },
};

// "Import another file" leaves the snackbar alone: it stays, with the one timer
// it started with, and goes when that time is over.
export const ConfirmedWhileAnotherFile: Story = {
  play: async ({ canvasElement, mount }) => {
    const timers = await mountHeld(mount, STORED);
    await openSampleImport(canvasElement);
    await pressImport(canvasElement, IMPORT);
    await waitForConfirmation(canvasElement, STORED);
    await waitForDoneCard(canvasElement, SAMPLE_DONE);

    await startAnother(canvasElement);
    await waitForConfirmation(canvasElement, STORED);
    await expect(
      timers.map(({ delay, stopped }) => ({ delay, stopped })),
      'the one timer, still running',
    ).toEqual([{ delay: CONFIRMATION_TIME, stopped: false }]);

    timers[0]?.run();
    await waitForSnackbars(canvasElement, []);
  },
};

// The user has left the page while the import was on its way: it is confirmed
// all the same, once it is stored.
export const ConfirmedAfterTheUserLeft: Story = {
  play: async ({ canvasElement, mount }) => {
    await mountHeld(mount, STORED, <LeavableWizard />);
    await openSampleImport(canvasElement);
    installForImport({ pending: ['import:commit'] });
    await pressImport(canvasElement, IMPORT);
    await waitForChannels(['import:commit']);
    await userEvent.click(
      within(theHolder(canvasElement)).getByRole('button', { name: LEAVE }),
    );
    await expect(
      within(theHolder(canvasElement)).queryByText(THIRD_STEP_LINE),
      'the wizard gone',
    ).toBeNull();
    await waitForSnackbars(canvasElement, []);

    bridge?.release('import:commit');
    await waitForConfirmation(canvasElement, STORED);
  },
};

// A rejected import is not confirmed: its error is the only snackbar, and
// nothing is timed.
export const RejectedImportNotConfirmed: Story = {
  play: async ({ canvasElement, mount }) => {
    const timers = await mountHeld(mount, STORED);
    await openSampleImport(canvasElement);
    installForImport({ failing: ['import:commit'] });
    await pressImport(canvasElement, IMPORT);
    await waitForSnackbars(canvasElement, [IMPORT_ERROR]);
    await waitTwoFrames();
    await expect(
      readTexts(findNotifications(canvasElement)),
      'no success snackbar after the error',
    ).toEqual([IMPORT_ERROR]);
    await expect(timers, 'nothing timed').toEqual([]);
  },
};

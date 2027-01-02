import { useState, type ComponentProps } from 'react';
import type { ImportPreview } from '@dashcash/contract';
import type { ColumnMapping } from '@dashcash/domain/import/columnMapping/columnMapping';
import { toCents } from '@dashcash/domain/money/cents/cents';
import type { Meta, StoryObj } from '@storybook/react-vite';
import styled from 'styled-components';
import { expect, fn, userEvent, within } from 'storybook/test';
import { Card } from '../../../components/Card/Card.tsx';
import { Snackbar } from '../../../components/Snackbar/Snackbar.tsx';
import { chooseOption } from '../../../test-support/chooseOption/chooseOption.ts';
import { expectRestingColour } from '../../../test-support/expectRestingColour/expectRestingColour.ts';
import {
  KNOWN_BANK_PREVIEW,
  PENDING_PREVIEW,
  SAMPLE_PREVIEW,
} from '../../../test-support/fakeImport/fakeImport.ts';
import { findReference } from '../../../test-support/findReference/findReference.ts';
import { readTexts } from '../../../test-support/readTexts/readTexts.ts';
import { setViewport } from '../../../test-support/setViewport/setViewport.ts';
import { waitTwoFrames } from '../../../test-support/waitTwoFrames/waitTwoFrames.ts';
import { BalanceCheckNotice } from '../BalanceCheckNotice/BalanceCheckNotice.tsx';
import { PreviewStep } from './PreviewStep.tsx';

// ImportWizard.dc.html, the second step: --space-6 between its parts and
// between the four tiles.
const GAP = 20.4;
// --sb-negative, raised to #ed8c80 (D1): an amount below zero.
const NEGATIVE = '#ed8c80';

const WIDE = { width: 1160, height: 1000 };

const ROWS_LABEL = 'Rows in file';
const NEW_LABEL = 'New rows';
const NEW_HINT = 'Will be added to the account';
const DUPLICATES_LABEL = 'Duplicates';
const SPENDING_LABEL = 'Total spending';
const SPENDING_HINT = 'Across the new rows';
const LABELS = [ROWS_LABEL, NEW_LABEL, DUPLICATES_LABEL, SPENDING_LABEL];

const NOTICE_TITLE = 'Balance check: difference of \u22121,50\u00a0€';
const LIST_KICKER = 'Suspected duplicates';
const MAPPING_KICKER = 'Column mapping';
// One text of each part, in the order of the parts.
const PART_TEXTS = [ROWS_LABEL, NOTICE_TITLE, LIST_KICKER, MAPPING_KICKER];

const PENDING_TITLE = '2 rows left out';
const PENDING_MESSAGE =
  'Marked “Umsatz vorgemerkt” by your bank: not booked yet. A later file brings what is booked.';
const OTHER_FILE = 'Another file';

const UNREADABLE_TITLE = "Couldn't read 3 of 25 rows";
// Followed by the lines of the Unreadable rows.
const UNREADABLE_MESSAGE =
  'Check the column mapping, or the file for a stray semicolon.';

const SAVED_TITLE = 'Saved profile · Sparkasse CSV-CAMT V2';
const SHOW = 'Show mapping';
const FOLDED_TEXTS = [
  MAPPING_KICKER,
  SAVED_TITLE,
  'The saved profile is used. Mapping is only asked the first time per bank.',
  SHOW,
];

// The five rows the sample's own mapping gives, as they read.
const SAMPLE_ROWS = [
  ['Date', 'Buchungstag', '25.10.2026'],
  ['Amount', 'Betrag', '-6,80'],
  ['Merchant', 'Beguenstigter/Zahlungspflichtiger', 'Bäckerei Kamps'],
  ['Purpose', 'Verwendungszweck', 'Kartenzahlung'],
  ['Balance (optional)', 'Saldo', '1.529,60'],
];

// Another mapping than the sample's: merchant and purpose change places, and no
// column holds the balance.
const OTHER_MAPPING: ColumnMapping = {
  date: 0,
  amount: 2,
  merchant: 4,
  purpose: 3,
  balance: null,
};
const OTHER_ROWS = [
  ['Date', 'Buchungstag', '25.10.2026'],
  ['Amount', 'Betrag', '-6,80'],
  ['Merchant', 'Verwendungszweck', 'Kartenzahlung'],
  ['Purpose', 'Beguenstigter/Zahlungspflichtiger', 'Bäckerei Kamps'],
  ['Balance (optional)', '(none)', ''],
];

// A file with 1.001 Duplicates, all but one of them kept. The rows in the file
// are not the sum of the new and the skipped ones: each count is read from its
// own field.
const LARGE_PREVIEW: ImportPreview = {
  ...SAMPLE_PREVIEW,
  rowCount: 2_469,
  pendingCount: 11,
  newCount: 2_457,
  duplicates: Array.from({ length: 1_001 }, (_, index) => ({
    place: 1_456 + index,
    day: '2026-09-15',
    cents: toCents(-680),
    merchant: 'Bäckerei Kamps',
    purpose: `Kartenzahlung ${String(index)}`,
  })),
  skippedCount: 1,
};

// Both balances are equal and no row is suspected: neither the notice nor the
// list renders anything.
const CLEAN_PREVIEW: ImportPreview = {
  ...SAMPLE_PREVIEW,
  newCount: 25,
  duplicates: [],
  skippedCount: 0,
  balanceCheck: {
    day: '2026-10-25',
    stated: toCents(152_960),
    calculated: toCents(152_960),
  },
};

// A known bank's file of 25 rows, three of them damaged.
const UNREADABLE_PREVIEW: ImportPreview = {
  ...KNOWN_BANK_PREVIEW,
  unreadableLines: [3, 7, 9],
  newCount: 17,
};

// A known bank's file of this many rows, none of them readable: the header row
// is its first line.
function previewWithoutReadableRow(rowCount: number): ImportPreview {
  return {
    ...KNOWN_BANK_PREVIEW,
    rowCount,
    unreadableLines: Array.from({ length: rowCount }, (_, place) => place + 2),
    period: null,
    newCount: 0,
    duplicates: [],
    skippedCount: 0,
    totalSpending: toCents(0),
    balanceCheck: null,
  };
}

// The ticket's seven props, each required, and no other. Typecheck fails when
// one is missing, turns optional or changes its type, or when another is added.
type PreviewStepProps = ComponentProps<typeof PreviewStep>;
type ListedProps = {
  preview: ImportPreview;
  mapping: ColumnMapping;
  mappingShown: boolean;
  keptDuplicates: readonly number[];
  onMapping: (mapping: ColumnMapping) => void;
  onShowMapping: () => void;
  onKeptDuplicates: (kept: readonly number[]) => void;
};
type Exactly<Actual, Expected> = [Actual] extends [Expected]
  ? [Expected] extends [Actual]
    ? true
    : false
  : false;
const ONLY_THE_LISTED_PROPS: Exactly<
  keyof PreviewStepProps,
  keyof ListedProps
> = true;
const THE_LISTED_TYPES: Exactly<PreviewStepProps, ListedProps> = true;

// Holds the step out of the pointer's reach, for the resting colour: Chromium
// on Linux can apply :hover without pointer movement.
const OutOfReach = styled.div`
  pointer-events: none;
`;

function boxOf(element: Element): DOMRect {
  return element.getBoundingClientRect();
}

function theHolder(canvasElement: HTMLElement): HTMLElement {
  return within(canvasElement).getByTestId('holder');
}

// The tiles come first and show these texts, in this order.
async function expectTileTexts(
  canvasElement: HTMLElement,
  texts: string[],
): Promise<void> {
  await expect(
    readTexts(theHolder(canvasElement)).slice(0, texts.length),
    'the texts of the tiles',
  ).toEqual(texts);
}

// The third tile, between the one of the New rows and the last one, reads this
// value and this hint.
async function expectDuplicatesTile(
  canvasElement: HTMLElement,
  value: string,
  hint: string,
): Promise<void> {
  await expect(
    readTexts(theHolder(canvasElement)).slice(5, 10),
    'the tile of the Duplicates between its neighbours',
  ).toEqual([NEW_HINT, DUPLICATES_LABEL, value, hint, SPENDING_LABEL]);
}

// The step holds the parts with these texts, in this order, and no other.
async function expectParts(
  canvasElement: HTMLElement,
  texts: string[],
): Promise<void> {
  await expect(
    readTexts(theHolder(canvasElement)).filter((text) =>
      PART_TEXTS.includes(text),
    ),
    'the parts',
  ).toEqual(texts);
}

// The row of the tiles: the smallest element around all four labels.
function theTileRow(canvasElement: HTMLElement): Element {
  const holder = within(theHolder(canvasElement));
  const labels = LABELS.map((label) => holder.getByText(label));
  let row: Element | null | undefined = labels[0];
  while (row && !labels.every((label) => row?.contains(label))) {
    row = row.parentElement;
  }
  if (!row) {
    throw new Error('no row around the four labels');
  }
  return row;
}

// The one element of the step that matches.
function theOnly(
  canvasElement: HTMLElement,
  name: string,
  matches: (element: HTMLElement) => boolean,
): HTMLElement {
  const found = [
    ...theHolder(canvasElement).querySelectorAll<HTMLElement>('*'),
  ].filter(matches);
  const [element] = found;
  if (element === undefined || found.length > 1) {
    throw new Error(`${String(found.length)} times ${name} instead of once`);
  }
  return element;
}

function theNotice(canvasElement: HTMLElement): HTMLElement {
  const reference = findReference(canvasElement, 'notice-reference');
  return theOnly(canvasElement, 'the notice', (element) =>
    element.isEqualNode(reference),
  );
}

// The Card with padding lg that holds this kicker.
function theCard(canvasElement: HTMLElement, kicker: string): HTMLElement {
  const frame = findReference(canvasElement, 'card-reference').cloneNode(false);
  return theOnly(
    canvasElement,
    `the card "${kicker}"`,
    (element) =>
      element.cloneNode(false).isEqualNode(frame) &&
      within(element).queryByText(kicker) !== null,
  );
}

// These parts fill the step: each as wide as the step, the first at its top, the
// last at its bottom, and 20,4 px between one and the next.
async function expectStack(
  canvasElement: HTMLElement,
  parts: Element[],
): Promise<void> {
  // Read at once, so no late font moves one part between two readings.
  const step = boxOf(theHolder(canvasElement));
  const boxes = parts.map(boxOf);
  let above = step.top - GAP;
  for (const [index, box] of boxes.entries()) {
    const name = `part ${String(index + 1)}`;
    await expect(box.left, `${name}, its left`).toBeCloseTo(step.left, 1);
    await expect(box.right, `${name}, its right`).toBeCloseTo(step.right, 1);
    await expect(box.top - above, `the gap above ${name}`).toBeCloseTo(GAP, 1);
    above = box.bottom;
  }
  await expect(step.bottom - above, 'nothing below').toBeCloseTo(0, 1);
}

// The rows of the mapping as they read: the field, the column its Select shows
// and the first value. None while the mapping is folded away.
function readMapping(canvasElement: HTMLElement): (string | undefined)[][] {
  return within(theHolder(canvasElement))
    .queryAllByRole<HTMLSelectElement>('combobox')
    .map((select) => {
      const cells = select.closest('tr')?.cells;
      return [
        cells?.[0]?.textContent,
        select.selectedOptions[0]?.textContent,
        cells?.[2]?.textContent,
      ];
    });
}

// The merchant of each Duplicate listed, and whether its row is checked.
function readChoices(canvasElement: HTMLElement): (string | null)[][] {
  return within(theHolder(canvasElement))
    .queryAllByRole('checkbox')
    .map((box) => {
      const row = box.closest('tr');
      const merchant = row === null ? undefined : readTexts(row)[1];
      return [merchant ?? null, box.getAttribute('aria-checked')];
    });
}

// This callback was called once, and neither of the others.
async function expectOnlyCalled(
  args: PreviewStepProps,
  called: 'onMapping' | 'onShowMapping' | 'onKeptDuplicates',
): Promise<void> {
  const { onMapping, onShowMapping, onKeptDuplicates } = args;
  const callbacks = { onMapping, onShowMapping, onKeptDuplicates };
  for (const [name, callback] of Object.entries(callbacks)) {
    await expect(callback, `calls of ${name}`).toHaveBeenCalledTimes(
      name === called ? 1 : 0,
    );
  }
}

function theSnackbars(canvasElement: HTMLElement): HTMLElement[] {
  return within(theHolder(canvasElement)).queryAllByRole('status');
}

// The step holds one Snackbar, which says this title and why the rows were left
// out: the info one, without an action or a close button.
async function expectLeftOut(
  canvasElement: HTMLElement,
  title: string,
): Promise<void> {
  const snackbars = theSnackbars(canvasElement);
  await expect(snackbars.map(readTexts), 'the Snackbar').toEqual([
    [title, PENDING_MESSAGE],
  ]);
  const reference = findReference(canvasElement, 'snackbar-reference');
  await expect(
    snackbars[0]?.isEqualNode(reference),
    'the info Snackbar with its texts alone',
  ).toBe(true);
}

// The step beside the Snackbar it is compared with, which has this title.
function renderBesideSnackbar(args: PreviewStepProps, title: string) {
  return (
    <>
      <div data-testid="holder">
        <PreviewStep {...args} />
      </div>
      <div data-testid="snackbar-reference" hidden>
        <Snackbar tone="info" title={title} message={PENDING_MESSAGE} />
      </div>
    </>
  );
}

function theAlerts(canvasElement: HTMLElement): HTMLElement[] {
  return within(theHolder(canvasElement)).queryAllByRole('alert');
}

// The step holds one alert, which says this title, what to check and these
// lines: the error Snackbar, without an action or a close button.
async function expectUnreadable(
  canvasElement: HTMLElement,
  title: string,
  lines: string,
): Promise<void> {
  const alerts = theAlerts(canvasElement);
  await expect(alerts.map(readTexts), 'the Snackbar').toEqual([
    [title, `${UNREADABLE_MESSAGE} ${lines}`],
  ]);
  const reference = findReference(canvasElement, 'error-reference');
  await expect(
    alerts[0]?.isEqualNode(reference),
    'the error Snackbar with its texts alone',
  ).toBe(true);
}

// The step beside the error Snackbar it is compared with, which has this title
// and names these lines.
function renderBesideError(
  args: PreviewStepProps,
  title: string,
  lines: string,
) {
  return (
    <>
      <div data-testid="holder">
        <PreviewStep {...args} />
      </div>
      <div data-testid="error-reference" hidden>
        <Snackbar
          tone="error"
          title={title}
          message={`${UNREADABLE_MESSAGE} ${lines}`}
        />
      </div>
    </>
  );
}

// The step with the preview it was given until the button is pressed, then with
// the next one: the sample's, which has no Pending row, unless another is given.
function StepOfTwoFiles({
  next = SAMPLE_PREVIEW,
  ...args
}: PreviewStepProps & { next?: ImportPreview }) {
  const [preview, setPreview] = useState(args.preview);
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setPreview(next);
        }}
      >
        {OTHER_FILE}
      </button>
      <div data-testid="holder">
        <PreviewStep {...args} preview={preview} />
      </div>
    </>
  );
}

const meta = {
  title: 'Features/PreviewStep',
  component: PreviewStep,
  args: {
    preview: SAMPLE_PREVIEW,
    mapping: SAMPLE_PREVIEW.mapping,
    mappingShown: false,
    keptDuplicates: [],
    onMapping: fn(),
    onShowMapping: fn(),
    onKeptDuplicates: fn(),
  },
  render: (args) => (
    <>
      <div data-testid="holder">
        <PreviewStep {...args} />
      </div>
      <div data-testid="notice-reference" hidden>
        <BalanceCheckNotice check={args.preview.balanceCheck} />
      </div>
      <div data-testid="card-reference" hidden>
        <Card padding="lg">{null}</Card>
      </div>
    </>
  ),
  beforeEach: async () => {
    await setViewport(WIDE.width, WIDE.height);
  },
} satisfies Meta<typeof PreviewStep>;

export default meta;

type Story = StoryObj<typeof meta>;

// The sample's four figures with their labels and hints, the spending in red.
export const Sample: Story = {
  render: (args) => (
    <OutOfReach data-testid="holder">
      <PreviewStep {...args} />
    </OutOfReach>
  ),
  play: async ({ canvasElement }) => {
    await expect(ONLY_THE_LISTED_PROPS).toBe(true);
    await expect(THE_LISTED_TYPES).toBe(true);

    await expectTileTexts(canvasElement, [
      ROWS_LABEL,
      '25',
      '15 Sep 2026 – 25 Oct 2026',
      NEW_LABEL,
      '20',
      NEW_HINT,
      DUPLICATES_LABEL,
      '5 found',
      '0 imported anyway',
      SPENDING_LABEL,
      '\u2212557,83\u00a0€',
      SPENDING_HINT,
    ]);
    await expectRestingColour(
      theHolder(canvasElement),
      '\u2212557,83\u00a0€',
      NEGATIVE,
    );
  },
};

export const LargeCounts: Story = {
  args: { preview: LARGE_PREVIEW },
  play: async ({ canvasElement }) => {
    await expectTileTexts(canvasElement, [
      ROWS_LABEL,
      '2.469',
      '15 Sep 2026 – 25 Oct 2026',
      NEW_LABEL,
      '2.457',
      NEW_HINT,
      DUPLICATES_LABEL,
      '1.001 found',
      '1.000 imported anyway',
    ]);
  },
};

// Without a Duplicate the tile is there all the same.
export const NoDuplicateFound: Story = {
  args: { preview: CLEAN_PREVIEW },
  play: async ({ canvasElement }) => {
    await expectDuplicatesTile(canvasElement, '0 found', '0 imported anyway');
  },
};

export const SomeDuplicatesKept: Story = {
  args: {
    preview: { ...SAMPLE_PREVIEW, newCount: 22, skippedCount: 3 },
    keptDuplicates: [21, 24],
  },
  play: async ({ canvasElement }) => {
    await expectDuplicatesTile(canvasElement, '5 found', '2 imported anyway');
  },
};

// Every Duplicate kept: none is skipped, and the tile still says that the file
// holds them.
export const EveryDuplicateKept: Story = {
  args: {
    preview: { ...SAMPLE_PREVIEW, newCount: 25, skippedCount: 0 },
    keptDuplicates: [20, 21, 22, 23, 24],
  },
  play: async ({ canvasElement }) => {
    await expectDuplicatesTile(canvasElement, '5 found', '5 imported anyway');
  },
};

// Without a period the first tile has no hint: the next label follows its count.
export const NoPeriod: Story = {
  args: { preview: { ...SAMPLE_PREVIEW, period: null } },
  play: async ({ canvasElement }) => {
    await expectTileTexts(canvasElement, [ROWS_LABEL, '25', NEW_LABEL, '20']);
  },
};

export const NoSpending: Story = {
  args: { preview: { ...SAMPLE_PREVIEW, totalSpending: toCents(0) } },
  play: async ({ canvasElement }) => {
    const texts = readTexts(theHolder(canvasElement));
    const start = texts.indexOf(SPENDING_LABEL);
    await expect(texts.slice(start, start + 3), 'the last tile').toEqual([
      SPENDING_LABEL,
      '0,00\u00a0€',
      SPENDING_HINT,
    ]);
  },
};

// Four tiles side by side, equally wide, 20,4 px apart, over the whole width.
export const TileColumns: Story = {
  play: async ({ canvasElement }) => {
    await expect(
      readTexts(theHolder(canvasElement)).filter((text) =>
        LABELS.includes(text),
      ),
      'the labels',
    ).toEqual(LABELS);

    const step = boxOf(theHolder(canvasElement));
    const tiles = [...theTileRow(canvasElement).children].map(boxOf);
    await expect(tiles, 'four tiles').toHaveLength(LABELS.length);
    const width = (step.width - (LABELS.length - 1) * GAP) / LABELS.length;
    for (const [index, tile] of tiles.entries()) {
      const name = `tile ${String(index + 1)}`;
      await expect(tile.top - step.top, `${name}, its top`).toBeCloseTo(0, 1);
      await expect(tile.width, `${name}, its width`).toBeCloseTo(width, 1);
      await expect(tile.left - step.left, `${name}, its left`).toBeCloseTo(
        index * (width + GAP),
        1,
      );
    }
  },
};

export const Order: Story = {
  play: async ({ canvasElement }) => {
    await expectParts(canvasElement, PART_TEXTS);
    await expectStack(canvasElement, [
      theTileRow(canvasElement),
      theNotice(canvasElement),
      theCard(canvasElement, LIST_KICKER),
      theCard(canvasElement, MAPPING_KICKER),
    ]);
  },
};

// The notice and the list that render nothing leave no gap of their own.
export const NothingToWarnOf: Story = {
  args: { preview: CLEAN_PREVIEW },
  play: async ({ canvasElement }) => {
    await expectParts(canvasElement, [ROWS_LABEL, MAPPING_KICKER]);
    await expectStack(canvasElement, [
      theTileRow(canvasElement),
      theCard(canvasElement, MAPPING_KICKER),
    ]);
  },
};

// The mapping the caller shows, over the preview's columns and first row, while
// the preview still answers the one before it.
export const OtherMapping: Story = {
  args: { mapping: OTHER_MAPPING },
  play: async ({ canvasElement }) => {
    await expect(readMapping(canvasElement), 'the mapping').toEqual(OTHER_ROWS);
  },
};

// The choice the caller shows, while the preview still counts every Duplicate as
// skipped.
export const OtherChoice: Story = {
  args: { keptDuplicates: [21, 24] },
  play: async ({ canvasElement }) => {
    await expect(readChoices(canvasElement), 'the choice').toEqual([
      ['Bäckerei Kamps', 'false'],
      ['REWE Markt', 'true'],
      ['Sample Person', 'false'],
      ['Spotify', 'false'],
      ['Tankstelle Nord', 'true'],
    ]);
    await expectTileTexts(canvasElement, [
      ROWS_LABEL,
      '25',
      '15 Sep 2026 – 25 Oct 2026',
      NEW_LABEL,
      '20',
      NEW_HINT,
      DUPLICATES_LABEL,
      '5 found',
      '0 imported anyway',
    ]);
  },
};

// A known bank's mapping, shown because the caller says so.
export const ShownMapping: Story = {
  args: { preview: KNOWN_BANK_PREVIEW, mappingShown: true },
  play: async ({ canvasElement }) => {
    await expect(readMapping(canvasElement), 'the mapping').toEqual(
      SAMPLE_ROWS,
    );
    await expect(
      readTexts(theHolder(canvasElement)),
      'the name of the profile',
    ).toContain(SAVED_TITLE);
  },
};

// A column chosen is reported with the rest of the shown mapping; the step
// itself goes on showing the one it was given.
export const ChooseColumn: Story = {
  args: { mapping: OTHER_MAPPING },
  play: async ({ args, canvasElement }) => {
    await expect(readMapping(canvasElement), 'before').toEqual(OTHER_ROWS);
    await chooseOption(
      within(theHolder(canvasElement)).getByRole('combobox', { name: 'Date' }),
      'Valutadatum',
    );
    await waitTwoFrames();
    await expectOnlyCalled(args, 'onMapping');
    await expect(args.onMapping).toHaveBeenCalledWith({
      ...OTHER_MAPPING,
      date: 1,
    });
    await expect(readMapping(canvasElement), 'after').toEqual(OTHER_ROWS);
  },
};

// A known bank's mapping is folded away. Show mapping asks for it, and the step
// itself keeps it folded.
export const ShowMapping: Story = {
  args: { preview: KNOWN_BANK_PREVIEW },
  play: async ({ args, canvasElement }) => {
    const holder = theHolder(canvasElement);
    const readLast = () => readTexts(holder).slice(-FOLDED_TEXTS.length);
    await expect(readLast(), 'folded before').toEqual(FOLDED_TEXTS);
    await userEvent.click(within(holder).getByRole('button', { name: SHOW }));
    await waitTwoFrames();
    await expectOnlyCalled(args, 'onShowMapping');
    await expect(readLast(), 'folded after').toEqual(FOLDED_TEXTS);
  },
};

// Import anyway reports the shown choice with this row added; the step itself
// goes on showing the choice it was given.
export const KeepDuplicate: Story = {
  args: { keptDuplicates: [24] },
  play: async ({ args, canvasElement }) => {
    const given = [
      ['Bäckerei Kamps', 'false'],
      ['REWE Markt', 'false'],
      ['Sample Person', 'false'],
      ['Spotify', 'false'],
      ['Tankstelle Nord', 'true'],
    ];
    await expect(readChoices(canvasElement), 'before').toEqual(given);
    const row = within(theHolder(canvasElement)).getByRole('row', {
      name: /REWE Markt/,
    });
    await userEvent.click(
      within(row).getByRole('checkbox', { name: 'Import anyway' }),
    );
    await waitTwoFrames();
    await expectOnlyCalled(args, 'onKeptDuplicates');
    await expect(args.onKeptDuplicates).toHaveBeenCalledWith([24, 21]);
    await expect(readChoices(canvasElement), 'after').toEqual(given);
  },
};

// Two of the file's 27 rows are marked as not booked yet.
export const PendingRows: Story = {
  args: { preview: PENDING_PREVIEW },
  render: (args) => renderBesideSnackbar(args, PENDING_TITLE),
  play: async ({ canvasElement }) => {
    await expectLeftOut(canvasElement, PENDING_TITLE);
  },
};

export const OnePendingRow: Story = {
  args: { preview: { ...SAMPLE_PREVIEW, rowCount: 26, pendingCount: 1 } },
  render: (args) => renderBesideSnackbar(args, '1 row left out'),
  play: async ({ canvasElement }) => {
    await expectLeftOut(canvasElement, '1 row left out');
  },
};

// The rows left out are not what the other counts leave of the rows in the
// file: the number is the preview's own.
export const ManyPendingRows: Story = {
  args: {
    preview: { ...SAMPLE_PREVIEW, rowCount: 3_702, pendingCount: 1_234 },
  },
  render: (args) => renderBesideSnackbar(args, '1.234 rows left out'),
  play: async ({ canvasElement }) => {
    await expectLeftOut(canvasElement, '1.234 rows left out');
  },
};

// A preview without a Pending row takes the Snackbar away again.
export const NoPendingRow: Story = {
  args: { preview: PENDING_PREVIEW },
  render: (args) => <StepOfTwoFiles {...args} />,
  play: async ({ canvasElement }) => {
    await expect(theSnackbars(canvasElement), 'before').toHaveLength(1);
    await userEvent.click(
      within(canvasElement).getByRole('button', { name: OTHER_FILE }),
    );
    await waitTwoFrames();
    await expect(theSnackbars(canvasElement), 'after').toHaveLength(0);
  },
};

// Below the notice and above the list, 20,4 px from both.
export const PendingRowsOrder: Story = {
  args: { preview: PENDING_PREVIEW },
  play: async ({ canvasElement }) => {
    const snackbars = theSnackbars(canvasElement);
    await expect(snackbars, 'the Snackbar').toHaveLength(1);
    await expectStack(canvasElement, [
      theTileRow(canvasElement),
      theNotice(canvasElement),
      ...snackbars,
      theCard(canvasElement, LIST_KICKER),
      theCard(canvasElement, MAPPING_KICKER),
    ]);
  },
};

// Three of a known bank's 25 rows: the mapping is open though the caller does
// not show it.
export const UnreadableRows: Story = {
  args: { preview: UNREADABLE_PREVIEW, mappingShown: false },
  render: (args) =>
    renderBesideError(args, UNREADABLE_TITLE, 'Lines 3, 7 and 9.'),
  play: async ({ canvasElement }) => {
    await expect(readMapping(canvasElement), 'the open mapping').toEqual(
      SAMPLE_ROWS,
    );
    await expectUnreadable(
      canvasElement,
      UNREADABLE_TITLE,
      'Lines 3, 7 and 9.',
    );
  },
};

export const EveryRowUnreadable: Story = {
  args: { preview: previewWithoutReadableRow(25), mappingShown: false },
  render: (args) =>
    renderBesideError(args, "Couldn't read 25 of 25 rows", 'Lines 2–26.'),
  play: async ({ canvasElement }) => {
    await expectUnreadable(
      canvasElement,
      "Couldn't read 25 of 25 rows",
      'Lines 2–26.',
    );
    await expect(readMapping(canvasElement), 'the open mapping').toEqual(
      SAMPLE_ROWS,
    );
  },
};

// The rows are counted with a thousands separator, the line is named without
// one, as an editor shows it.
export const OneUnreadableRowOfMany: Story = {
  args: {
    preview: {
      ...KNOWN_BANK_PREVIEW,
      rowCount: 1_234,
      unreadableLines: [1_021],
    },
  },
  render: (args) =>
    renderBesideError(args, "Couldn't read 1 of 1.234 rows", 'Line 1021.'),
  play: async ({ canvasElement }) => {
    await expectUnreadable(
      canvasElement,
      "Couldn't read 1 of 1.234 rows",
      'Line 1021.',
    );
  },
};

// Both counts have a thousands separator, the last line of the run has none.
export const EveryRowOfManyUnreadable: Story = {
  args: { preview: previewWithoutReadableRow(1_234) },
  render: (args) =>
    renderBesideError(
      args,
      "Couldn't read 1.234 of 1.234 rows",
      'Lines 2–1235.',
    ),
  play: async ({ canvasElement }) => {
    await expectUnreadable(
      canvasElement,
      "Couldn't read 1.234 of 1.234 rows",
      'Lines 2–1235.',
    );
  },
};

export const OneUnreadableLine: Story = {
  args: { preview: { ...UNREADABLE_PREVIEW, unreadableLines: [17] } },
  render: (args) =>
    renderBesideError(args, "Couldn't read 1 of 25 rows", 'Line 17.'),
  play: async ({ canvasElement }) => {
    await expectUnreadable(
      canvasElement,
      "Couldn't read 1 of 25 rows",
      'Line 17.',
    );
  },
};

export const TwoUnreadableLinesApart: Story = {
  args: { preview: { ...UNREADABLE_PREVIEW, unreadableLines: [17, 21] } },
  render: (args) =>
    renderBesideError(args, "Couldn't read 2 of 25 rows", 'Lines 17 and 21.'),
  play: async ({ canvasElement }) => {
    await expectUnreadable(
      canvasElement,
      "Couldn't read 2 of 25 rows",
      'Lines 17 and 21.',
    );
  },
};

export const TwoConsecutiveUnreadableLines: Story = {
  args: { preview: { ...UNREADABLE_PREVIEW, unreadableLines: [17, 18] } },
  render: (args) =>
    renderBesideError(args, "Couldn't read 2 of 25 rows", 'Lines 17–18.'),
  play: async ({ canvasElement }) => {
    await expectUnreadable(
      canvasElement,
      "Couldn't read 2 of 25 rows",
      'Lines 17–18.',
    );
  },
};

// The correction's own example: a single line and a run.
export const UnreadableLineAndRun: Story = {
  args: {
    preview: { ...UNREADABLE_PREVIEW, unreadableLines: [17, 21, 22, 23] },
  },
  render: (args) =>
    renderBesideError(
      args,
      "Couldn't read 4 of 25 rows",
      'Lines 17 and 21–23.',
    ),
  play: async ({ canvasElement }) => {
    await expectUnreadable(
      canvasElement,
      "Couldn't read 4 of 25 rows",
      'Lines 17 and 21–23.',
    );
  },
};

// A run between single lines.
export const UnreadableRunBetweenLines: Story = {
  args: {
    preview: { ...UNREADABLE_PREVIEW, unreadableLines: [3, 7, 11, 12, 13, 20] },
  },
  render: (args) =>
    renderBesideError(
      args,
      "Couldn't read 6 of 25 rows",
      'Lines 3, 7, 11–13 and 20.',
    ),
  play: async ({ canvasElement }) => {
    await expectUnreadable(
      canvasElement,
      "Couldn't read 6 of 25 rows",
      'Lines 3, 7, 11–13 and 20.',
    );
  },
};

// Below the list and right above the mapping, 20,4 px from both.
export const UnreadableRowsOrder: Story = {
  args: { preview: UNREADABLE_PREVIEW },
  play: async ({ canvasElement }) => {
    const alerts = theAlerts(canvasElement);
    await expect(alerts, 'the Snackbar').toHaveLength(1);
    await expectStack(canvasElement, [
      theTileRow(canvasElement),
      theNotice(canvasElement),
      theCard(canvasElement, LIST_KICKER),
      ...alerts,
      theCard(canvasElement, MAPPING_KICKER),
    ]);
  },
};

// A preview without an Unreadable row takes the Snackbar away again, and the
// caller's choice folds the mapping.
export const NoUnreadableRow: Story = {
  args: { preview: UNREADABLE_PREVIEW, mappingShown: false },
  render: (args) => <StepOfTwoFiles {...args} next={KNOWN_BANK_PREVIEW} />,
  play: async ({ canvasElement }) => {
    await expect(theAlerts(canvasElement), 'before').toHaveLength(1);
    await expect(readMapping(canvasElement), 'open before').toEqual(
      SAMPLE_ROWS,
    );
    await userEvent.click(
      within(canvasElement).getByRole('button', { name: OTHER_FILE }),
    );
    await waitTwoFrames();
    await expect(theAlerts(canvasElement), 'after').toHaveLength(0);
    await expect(
      readTexts(theHolder(canvasElement)).slice(-FOLDED_TEXTS.length),
      'folded after',
    ).toEqual(FOLDED_TEXTS);
  },
};

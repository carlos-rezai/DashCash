import type { ComponentProps } from 'react';
import type { Category, Channel } from '@dashcash/contract';
import type { Meta, StoryObj } from '@storybook/react-vite';
import styled from 'styled-components';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { Card } from '../../../components/Card/Card.tsx';
import { Snackbar } from '../../../components/Snackbar/Snackbar.tsx';
import { SnackbarsProvider } from '../../../hooks/useSnackbars/useSnackbars.tsx';
import { Button } from '../../../primitives/Button/Button.tsx';
import { Tag } from '../../../primitives/Tag/Tag.tsx';
import type { FakeBridge } from '../../../test-support/fakeBridge/fakeBridge.ts';
import {
  installFakeCategories,
  SAMPLE_CATEGORIES,
} from '../../../test-support/fakeCategories/fakeCategories.ts';
import { findReference } from '../../../test-support/findReference/findReference.ts';
import { Notifications } from '../../../test-support/Notifications/Notifications.tsx';
import { readComputedColour } from '../../../test-support/readComputedColour/readComputedColour.ts';
import { readHoveredStyle } from '../../../test-support/readHoveredStyle/readHoveredStyle.ts';
import { readTexts } from '../../../test-support/readTexts/readTexts.ts';
import { setViewport } from '../../../test-support/setViewport/setViewport.ts';
import { waitForSnackbars } from '../../../test-support/waitForSnackbars/waitForSnackbars.ts';
import { CategoriesProvider } from '../useCategories/useCategories.tsx';
import { CategoryList } from './CategoryList.tsx';

// The colours a reader sees, written out from styles.css, dashcash-dark.css
// and CategoryList.dc.html, apart from the Theme. The mixes stay color-mix()
// strings, so each colour is compared through what Chromium computes for it.
// --color-text: a name and a transaction count
const INK = '#e9f1fa';
// --sb-text-muted: the line above the table and a rule count
const TEXT_MUTED = 'color-mix(in srgb, #e9f1fa 62%, transparent)';
// --color-divider: the line under the header cells
const DIVIDER = 'color-mix(in srgb, #e9f1fa 16%, transparent)';
// styles.css, .table td: the line under a cell
const CELL_LINE = 'color-mix(in srgb, #e9f1fa 8%, transparent)';
// styles.css, .table tbody tr:hover: a row under the pointer
const ROW_HOVER = 'color-mix(in srgb, #e9f1fa 4%, transparent)';
const TRANSPARENT = 'transparent';

// CategoryList.dc.html: --space-3 (10.2 px at 0.85x density) between the line
// and the button, and between the Card's parts; the 13 px line; the 10 px
// swatch, 10 px before the name; the tags 4 px apart; the 72 px actions column
// with its buttons 2 px apart.
const SPACE_3 = 10.2;
const LINE_SIZE = '13px';
const SWATCH_SIZE = 10;
const SWATCH_GAP = 10;
const TAG_GAP = 4;
const ACTIONS_WIDTH = 72;
const ACTIONS_GAP = 2;
// styles.css, .table: 14 px, its header cells 11 px, both padded --space-2. A
// row is as high as its 28 px buttons, that padding and the 1 px line.
const TABLE_SIZE = '14px';
const HEAD_SIZE = '11px';
const CELL_PADDING = 6.8;
const ROW_HEIGHT = 42.6;
// The Card's 1 px border and its padding lg, --space-6.
const CARD_INSET = 21.4;

// Wide enough that every column has room beside its text, and tall enough for
// the 17 samples.
const WIDE = { width: 1160, height: 1000 };
// Too narrow for the line on one row beside the button.
const NARROW = { width: 520, height: 1000 };

const KICKER = 'Categories';
const TITLE = '17 categories';
const LINE = 'Renaming updates everywhere. Deleting merges into a replacement.';
const NEW_CATEGORY = 'New category';
const HEADERS = ['Name', 'Kind', 'Transactions', 'Rules'];
const BUILT_IN = 'Built-in';
const RENAME = 'Rename';
const DELETE_AND_MERGE = 'Delete and merge';
const CANNOT_BE_DELETED = 'Built-in category, cannot be deleted';
const READ_ERROR = "Couldn't load your categories";
const KIND_LABELS = ['Variable', 'Fixed', 'Income'];
// The form New category opens: its name field and its two buttons.
const NAME_LABEL = 'Name';
const CREATE = 'Create';
const CANCEL = 'Cancel';

// The invented category a user creates beside the 17 samples: it gets the
// first free colour, --sb-cat-18, and the kind the form starts with.
const CREATED_NAME = 'Invented Books';
const CREATED_COLOUR = '#2bc4cf';
const CREATED_KIND = 'Variable';
const TITLE_AFTER_CREATE = '18 categories';

// The form Rename opens: its title and its button.
const RENAME_TITLE = 'Rename category';
const SAVE = 'Save';
// The title of the error a refused save shows.
const UPDATE_ERROR = "Couldn't save the changes";
// The invented names a user gives a category, and the free colour picked for
// it, --sb-cat-18, as the picker names it and as the swatch shows it.
const NEW_NAME = 'Invented Animals';
const NEW_CASH_NAME = 'Invented Coins';
// Typed in a dialog opened while an earlier write is pending.
const LATER_NAME = 'Invented Trains';
const FREE_COLOUR = 'Colour 18';
const FREE_COLOUR_SHOWN = '#2bc4cf';
// What the picker names the value: Rent's own colour, the first free one
// beside the 17 samples, and the one Groceries had.
const RENT_COLOUR_SELECTED = 'Colour 11 (selected)';
const FREE_COLOUR_SELECTED = 'Colour 18 (selected)';
const GROCERIES_COLOUR_SELECTED = 'Colour 1 (selected)';

// The dialog Delete and merge opens: its field, the text it shows for Rent,
// and the title of the list once one of the 17 samples is merged away.
const REPLACEMENT = 'Replacement category';
const RENT_MERGE_TEXT =
  'Its 34 transactions and 0 rules move to the replacement category.';
const TITLE_AFTER_MERGE = '16 categories';
// The counts of Groceries, 214 and 2, with those of Pets, 39 and 1.
const MERGED_TRANSACTIONS = '253';
const MERGED_RULES = '3';

// The 17 samples as the table shows them, written out from store.js and
// --sb-cat-1 to --sb-cat-17: name, swatch, kind, transactions, rules.
const SHOWN_SAMPLES: [string, string, string, string, string][] = [
  ['Groceries', '#f08f87', 'Variable', '214', '2'],
  ['Dining out', '#5cc697', 'Variable', '61', '1'],
  ['Shopping', '#ba9cef', 'Variable', '88', '1'],
  ['Leisure', '#d8a44e', 'Variable', '47', '0'],
  ['Pets', '#36c1dd', 'Variable', '39', '1'],
  ['Transport', '#e88db5', 'Variable', '72', '2'],
  ['Hobbies', '#95bd6a', 'Variable', '18', '1'],
  ['Health', '#8dabfa', 'Variable', '26', '0'],
  ['Gifts', '#ed946c', 'Variable', '14', '0'],
  ['Cash', '#39c6b4', 'Variable', '21', '1'],
  ['Rent', '#d094dd', 'Fixed', '34', '0'],
  ['Utilities', '#c3ae4c', 'Fixed', '34', '1'],
  ['Phone & internet', '#57baef', 'Fixed', '34', '1'],
  ['Insurance', '#ef8d99', 'Fixed', '34', '1'],
  ['Subscriptions', '#72c385', 'Fixed', '61', '1'],
  ['Salary', '#aaa1f6', 'Income', '34', '0'],
  ['Wohngeld', '#e29d56', 'Income', '22', '0'],
];
const CASH = 'Cash';
const CASH_COLOUR = '#39c6b4';
const GROCERIES = 'Groceries';
const PETS = 'Pets';
const RENT = 'Rent';

// A fresh Database's one category.
const ONLY_CASH: Category[] = [
  {
    id: 'cash',
    name: CASH,
    colour: 10,
    kind: 'variable',
    builtIn: true,
    transactionCount: 0,
    ruleCount: 0,
  },
];

// Invented categories with counts over 999, in an order no sort would give.
const LARGE_COUNTS: Category[] = [
  {
    id: 'c103',
    name: 'Invented Books',
    colour: 21,
    kind: 'variable',
    builtIn: false,
    transactionCount: 1234,
    ruleCount: 2345,
  },
  {
    id: 'c101',
    name: 'Invented Wages',
    colour: 5,
    kind: 'income',
    builtIn: false,
    transactionCount: 1111,
    ruleCount: 1111,
  },
  {
    id: 'c102',
    name: 'Invented Coins',
    colour: 33,
    kind: 'fixed',
    builtIn: false,
    transactionCount: 8888,
    ruleCount: 8888,
  },
];

// The list takes no props. Typecheck fails when one is added.
type CategoryListProps = ComponentProps<typeof CategoryList>;
const TAKES_NO_PROPS: [keyof CategoryListProps] extends [never] ? true : false =
  true;

// The Fake bridge of the running story.
let bridge: FakeBridge | undefined;

// The list's place in the canvas, as wide as the canvas. While its resting
// colours are read, it holds the list out of the pointer's reach: Chromium on
// Linux can apply :hover without pointer movement.
const Holder = styled.div`
  width: 100%;

  &[data-resting] {
    pointer-events: none;
  }
`;

function theHolder(canvasElement: HTMLElement): HTMLElement {
  return within(canvasElement).getByTestId('holder');
}

// Lets the pointer reach the list again.
function release(canvasElement: HTMLElement): void {
  theHolder(canvasElement).removeAttribute('data-resting');
}

// The table, once the provider has read the categories.
async function findTable(canvasElement: HTMLElement): Promise<HTMLElement> {
  return within(theHolder(canvasElement)).findByRole('table');
}

// The table's header cells, the unnamed one included.
function headCellsOf(table: HTMLElement): HTMLElement[] {
  const [headRow] = within(table).getAllByRole('row');
  return [...(headRow?.children ?? [])].filter(
    (cell) => cell instanceof HTMLElement,
  );
}

type Row = {
  row: HTMLElement;
  name: HTMLElement;
  kind: HTMLElement;
  transactions: HTMLElement;
  rules: HTMLElement;
  actions: HTMLElement;
};

// The table's body rows in order, each with its five cells.
function rowsOf(table: HTMLElement): Row[] {
  const [, ...rows] = within(table).getAllByRole('row');
  return rows.map((row) => {
    const [name, kind, transactions, rules, actions, ...more] =
      within(row).getAllByRole('cell');
    if (
      name === undefined ||
      kind === undefined ||
      transactions === undefined ||
      rules === undefined ||
      actions === undefined ||
      more.length > 0
    ) {
      throw new Error('a row without exactly five cells');
    }
    return { row, name, kind, transactions, rules, actions };
  });
}

function firstRowOf(table: HTMLElement): Row {
  const [row] = rowsOf(table);
  if (row === undefined) {
    throw new Error('no row');
  }
  return row;
}

// The row of the category with this name.
function rowNamed(table: HTMLElement, name: string): Row {
  const row = rowsOf(table).find((each) => each.name.textContent === name);
  if (row === undefined) {
    throw new Error(`no row ${name}`);
  }
  return row;
}

function swatchOf(cell: HTMLElement): HTMLElement {
  const swatch = cell.querySelector('[aria-hidden="true"]');
  if (!(swatch instanceof HTMLElement)) {
    throw new Error('no swatch');
  }
  return swatch;
}

function box(element: Element): DOMRect {
  return element.getBoundingClientRect();
}

function middleY(rect: DOMRect): number {
  return (rect.top + rect.bottom) / 2;
}

// Where an element's text stands, apart from the element's own box.
function textBox(element: Element): DOMRect {
  const range = document.createRange();
  range.selectNodeContents(element);
  return range.getBoundingClientRect();
}

// The colour of the element that holds this text, held at rest.
async function expectRestingColour(
  cell: HTMLElement,
  text: string,
  colour: string,
): Promise<void> {
  const element = within(cell).getByText(text);
  await expect(element.matches(':hover'), `${text} hovered`).toBe(false);
  await expect(getComputedStyle(element).color, `${text} colour`).toBe(
    readComputedColour(colour),
  );
}

// The cell's text ends at its right padding, with room on its left.
async function expectTextAtRight(cell: HTMLElement): Promise<void> {
  const name = cell.textContent;
  const text = textBox(cell);
  await expect(
    text.left - box(cell).left,
    `${name}: room beside the text`,
  ).toBeGreaterThan(CELL_PADDING + 10);
  await expect(text.right, `${name} at the right`).toBeCloseTo(
    box(cell).right - CELL_PADDING,
    1,
  );
}

// Two animation frames: a render React scheduled at the time has painted.
async function waitTwoFrames(): Promise<void> {
  for (let frame = 0; frame < 2; frame += 1) {
    await new Promise((resolve) => {
      requestAnimationFrame(resolve);
    });
  }
}

// The form with this title, once the button pressed has opened it.
async function findForm(
  canvasElement: HTMLElement,
  title: string,
  pressed: string,
): Promise<HTMLElement> {
  await waitFor(async () => {
    await expect(
      within(canvasElement).queryByRole('dialog', { name: title }),
      `${pressed} opened the form`,
    ).not.toBeNull();
  });
  return within(canvasElement).getByRole('dialog', { name: title });
}

// Presses New category and returns the form, once it has opened, named by its
// title.
async function openForm(canvasElement: HTMLElement): Promise<HTMLElement> {
  await userEvent.click(
    within(theHolder(canvasElement)).getByRole('button', {
      name: NEW_CATEGORY,
    }),
  );
  return findForm(canvasElement, NEW_CATEGORY, NEW_CATEGORY);
}

// Presses Rename on the row of the category with this name and returns the
// form, once it has opened, named by its title.
async function openRename(
  canvasElement: HTMLElement,
  name: string,
): Promise<HTMLElement> {
  const { actions } = rowNamed(await findTable(canvasElement), name);
  await userEvent.click(within(actions).getByRole('button', { name: RENAME }));
  return findForm(canvasElement, RENAME_TITLE, RENAME);
}

// Presses Delete and merge on the row of the category with this name and
// returns the dialog, once it has opened, named by that category.
async function openMerge(
  canvasElement: HTMLElement,
  name: string,
): Promise<HTMLElement> {
  const { actions } = rowNamed(await findTable(canvasElement), name);
  await userEvent.click(
    within(actions).getByRole('button', { name: DELETE_AND_MERGE }),
  );
  return findForm(canvasElement, `Delete “${name}”`, DELETE_AND_MERGE);
}

// Merges the category with this name into the replacement through the dialog,
// which closes.
async function mergeInto(
  canvasElement: HTMLElement,
  name: string,
  replacement: string,
): Promise<void> {
  const dialog = await openMerge(canvasElement, name);
  await userEvent.selectOptions(
    within(dialog).getByLabelText(REPLACEMENT),
    replacement,
  );
  await userEvent.click(
    within(dialog).getByRole('button', { name: DELETE_AND_MERGE }),
  );
  await expectNoForm(canvasElement);
}

// Opens both modals by keyboard: the focus stays on the row's Delete and merge
// under its dialog, and the row's Rename is one Shift+Tab before it. The
// Delete and merge dialog is the one in front.
async function openBoth(
  canvasElement: HTMLElement,
): Promise<{ rename: HTMLElement; merge: HTMLElement }> {
  const merge = await openMerge(canvasElement, PETS);
  await userEvent.tab({ shift: true });
  await userEvent.keyboard('{Enter}');
  const rename = await findForm(canvasElement, RENAME_TITLE, RENAME);
  return { rename, merge };
}

// Presses Esc as a keyboard does. userEvent of storybook/test sends the key
// from script, which runs every listener before React renders; after a real key
// React renders between two listeners. vitest/browser is imported on the call:
// in the Storybook UI, where no Vitest exists, that import throws.
async function pressRealEscape(): Promise<void> {
  let real: typeof import('vitest/browser').userEvent;
  try {
    ({ userEvent: real } = await import('vitest/browser'));
  } catch {
    await userEvent.keyboard('{Escape}');
    return;
  }
  await real.keyboard('{Escape}');
}

// The names of the colours the form's picker shows as picked.
function pickedColoursOf(form: HTMLElement): string[] {
  return within(form)
    .getAllByRole('button', { pressed: true })
    .map((button) => button.title);
}

// The form New category opens, empty, with this colour picked.
async function expectEmptyCreateForm(
  form: HTMLElement,
  colour: string,
): Promise<void> {
  await expect(
    within(form).getByLabelText(NAME_LABEL),
    'an empty name',
  ).toHaveValue('');
  await expect(pickedColoursOf(form), 'the first free colour').toEqual([
    colour,
  ]);
  await expect(
    within(form).getByRole('button', { name: CREATE }),
    'the create button',
  ).toBeVisible();
}

// Copies of the body rows as they stand.
function copyRows(table: HTMLElement): HTMLElement[] {
  return rowsOf(table).map(({ row }) => {
    const copy = row.cloneNode(true);
    if (!(copy instanceof HTMLElement)) {
      throw new Error('no copy of a row');
    }
    return copy;
  });
}

// The row that stood at this place among the copied ones now has this name and
// this swatch there; its other cells and every other row are as they were.
async function expectRenamedInPlace(
  table: HTMLElement,
  before: HTMLElement[],
  place: number,
  name: string,
  colour: string,
): Promise<void> {
  const rows = rowsOf(table);
  await expect(rows, 'as many rows').toHaveLength(before.length);
  for (const [index, copy] of before.entries()) {
    const now = rows[index];
    if (now === undefined) {
      throw new Error('no row');
    }
    if (index !== place) {
      await expect(
        now.row.isEqualNode(copy),
        `row ${String(index)} as it was`,
      ).toBe(true);
      continue;
    }
    await expect(now.name.textContent, 'the new name').toBe(name);
    await expect(
      getComputedStyle(swatchOf(now.name)).backgroundColor,
      'the swatch',
    ).toBe(readComputedColour(colour));
    const cells = [now.kind, now.transactions, now.rules, now.actions];
    for (const [cellIndex, cell] of cells.entries()) {
      await expect(
        cell.isEqualNode(copy.children[cellIndex + 1] ?? null),
        `cell ${String(cellIndex + 1)} of the renamed row as it was`,
      ).toBe(true);
    }
  }
}

// The place of the sample with this name in the list.
function placeOf(name: string): number {
  return SHOWN_SAMPLES.findIndex(([each]) => each === name);
}

// The form has closed.
async function expectNoForm(canvasElement: HTMLElement): Promise<void> {
  await waitFor(async () => {
    await expect(
      within(canvasElement).queryByRole('dialog'),
      'the form closed',
    ).toBeNull();
  });
}

// How many requests the Fake bridge recorded on this Channel.
function countRequests(channel: string): number {
  return (bridge?.requests ?? []).filter(
    (request) => request.channel === channel,
  ).length;
}

function countCreates(): number {
  return countRequests('categories:create');
}

function countMerges(): number {
  return countRequests('categories:merge');
}

// The sample categories, with the requests on this Channel held until
// finishWrite lets them go.
function holdWritesOn(channel: Channel): () => void {
  return () => {
    bridge = installFakeCategories(SAMPLE_CATEGORIES, { pending: [channel] });
  };
}

// Lets the write held on this Channel finish, and returns once the list has
// been read again and painted.
async function finishWrite(channel: Channel): Promise<void> {
  bridge?.release(channel);
  await waitFor(async () => {
    await expect(countRequests('categories:list'), 'read again').toBe(2);
  });
  await waitTwoFrames();
}

// Puts this name in the form's Name field and returns the field.
async function typeName(form: HTMLElement, name: string): Promise<HTMLElement> {
  const field = within(form).getByLabelText(NAME_LABEL);
  await userEvent.clear(field);
  await userEvent.type(field, name);
  return field;
}

// Saves the category with this name under a new one through its Rename form,
// and returns that form.
async function saveRename(
  canvasElement: HTMLElement,
  name: string,
): Promise<HTMLElement> {
  const form = await openRename(canvasElement, name);
  await typeName(form, NEW_NAME);
  await userEvent.click(within(form).getByRole('button', { name: SAVE }));
  return form;
}

// Merges Pets away while the save its Rename form sent is held, then lets that
// save go: the error shows, alone, and Pets does not come back under any name.
async function expectRefusedOnceMerged(
  canvasElement: HTMLElement,
): Promise<void> {
  await mergeInto(canvasElement, PETS, GROCERIES);
  bridge?.release('categories:update');

  await waitForSnackbars(canvasElement, [UPDATE_ERROR]);
  await waitTwoFrames();
  await expect(
    rowsOf(await findTable(canvasElement)).map((row) => row.name.textContent),
    'every name but the merged one, in order',
  ).toEqual(
    SHOWN_SAMPLES.map(([name]) => name).filter((name) => name !== PETS),
  );
}

// Closes the dialog with its Cancel.
async function cancel(
  canvasElement: HTMLElement,
  dialog: HTMLElement,
): Promise<void> {
  await userEvent.click(within(dialog).getByRole('button', { name: CANCEL }));
  await expectNoForm(canvasElement);
}

// The list inside its providers, and beside it, never shown, the parts
// CategoryList.dc.html draws it from, for the comparison.
function renderList() {
  return (
    <>
      <Holder data-testid="holder" data-resting="">
        <SnackbarsProvider>
          <CategoriesProvider>
            <CategoryList />
          </CategoriesProvider>
        </SnackbarsProvider>
      </Holder>
      <div hidden data-testid="card-reference">
        <Card kicker={KICKER} title={TITLE} padding="lg">
          {null}
        </Card>
      </div>
      <div hidden data-testid="new-reference">
        <Button
          variant="secondary"
          size="sm"
          icon="plus"
          label={NEW_CATEGORY}
        />
      </div>
      {KIND_LABELS.map((label) => (
        <div hidden key={label} data-testid={`tag-${label}`}>
          <Tag label={label} tone="neutral" />
        </div>
      ))}
      <div hidden data-testid="built-in-reference">
        <Tag label={BUILT_IN} tone="outline" />
      </div>
      <div hidden data-testid="rename-reference">
        <Button variant="ghost" size="sm" icon="pencil" title={RENAME} />
      </div>
      <div hidden data-testid="merge-reference">
        <Button
          variant="ghost"
          size="sm"
          icon="merge"
          title={DELETE_AND_MERGE}
        />
      </div>
      <div hidden data-testid="no-merge-reference">
        <Button
          variant="ghost"
          size="sm"
          icon="merge"
          title={CANNOT_BE_DELETED}
          disabled
        />
      </div>
      <div hidden data-testid="error-reference">
        <Snackbar tone="error" title={READ_ERROR} />
      </div>
    </>
  );
}

// The list with the app's snackbar stack beside it, for what a write shows.
function renderWithNotifications() {
  return (
    <SnackbarsProvider>
      <CategoriesProvider>
        <Holder data-testid="holder" data-resting="">
          <CategoryList />
        </Holder>
        <Notifications />
      </CategoriesProvider>
    </SnackbarsProvider>
  );
}

const meta = {
  title: 'Features/CategoryList',
  component: CategoryList,
  parameters: { layout: 'fullscreen' },
  render: renderList,
  beforeEach: async () => {
    bridge = installFakeCategories(SAMPLE_CATEGORIES);
    await setViewport(WIDE.width, WIDE.height);
  },
} satisfies Meta<typeof CategoryList>;

export default meta;

type Story = StoryObj<typeof meta>;

// While the read is pending the list renders nothing: no card, no error.
export const Loading: Story = {
  beforeEach: () => {
    bridge = installFakeCategories(SAMPLE_CATEGORIES, {
      pending: ['categories:list'],
    });
  },
  play: async ({ canvasElement }) => {
    await expect(TAKES_NO_PROPS).toBe(true);

    await waitFor(async () => {
      await expect(
        (bridge?.requests ?? []).map((request) => request.channel),
        'the categories asked for',
      ).toContain('categories:list');
    });
    await waitTwoFrames();
    const holder = theHolder(canvasElement);
    await expect(holder.childElementCount, 'no element').toBe(0);
    await expect(holder.textContent, 'no text').toBe('');
  },
};

// A failed read shows the inline error Snackbar with its title alone, and no
// card: no title, no table and no button.
export const FailedRead: Story = {
  beforeEach: () => {
    bridge = installFakeCategories(SAMPLE_CATEGORIES, {
      failing: ['categories:list'],
    });
  },
  play: async ({ canvasElement }) => {
    const holder = theHolder(canvasElement);
    const alert = await within(holder).findByRole('alert');
    await expect(within(alert).getByText(READ_ERROR)).toBeVisible();
    await expect(
      alert.isEqualNode(findReference(canvasElement, 'error-reference')),
      'the error Snackbar with the title alone, no message, action or close',
    ).toBe(true);
    await expect(readTexts(holder), 'the title and nothing else').toEqual([
      READ_ERROR,
    ]);

    // Instead of the card: the Snackbar is the list's one element, in the page
    // flow at the list's corner, as wide as the list.
    await expect([...holder.children], 'the Snackbar alone').toEqual([alert]);
    await expect(box(alert).top, 'in the flow, top').toBeCloseTo(
      box(holder).top,
      1,
    );
    await expect(box(alert).left, 'in the flow, left').toBeCloseTo(
      box(holder).left,
      1,
    );
    await expect(box(alert).width, 'as wide as the list').toBeCloseTo(
      box(holder).width,
      1,
    );
  },
};

// The 17 samples in order under "17 categories": each with its name, its 10 px
// swatch in its Category colour, its kind as a neutral Tag and its two counts.
export const SeventeenCategories: Story = {
  play: async ({ canvasElement }) => {
    const table = await findTable(canvasElement);
    await expect(
      within(theHolder(canvasElement)).getByText(TITLE),
    ).toBeVisible();

    const headCells = headCellsOf(table);
    await expect(
      headCells,
      'four named columns and an unnamed one',
    ).toHaveLength(HEADERS.length + 1);
    await expect(
      headCells.map((cell) => cell.textContent),
      'the column headers',
    ).toEqual([...HEADERS, '']);

    const rows = rowsOf(table);
    await expect(
      rows.map((row) => row.name.textContent),
      'the names in order',
    ).toEqual(SHOWN_SAMPLES.map(([name]) => name));
    for (const [index, sample] of SHOWN_SAMPLES.entries()) {
      const [name, colour, kind, transactions, rules] = sample;
      const row = rows[index];
      if (row === undefined) {
        throw new Error(`no row ${name}`);
      }
      const swatch = swatchOf(row.name);
      await expect(
        getComputedStyle(swatch).backgroundColor,
        `${name}: swatch colour`,
      ).toBe(readComputedColour(colour));
      await expect(box(swatch).width, `${name}: swatch width`).toBeCloseTo(
        SWATCH_SIZE,
        1,
      );
      await expect(box(swatch).height, `${name}: swatch height`).toBeCloseTo(
        SWATCH_SIZE,
        1,
      );
      const kindTag = within(row.kind).getByText(kind).parentElement;
      await expect(
        kindTag?.isEqualNode(findReference(canvasElement, `tag-${kind}`)),
        `${name}: a neutral Tag ${kind}`,
      ).toBe(true);
      await expect(row.transactions.textContent, `${name}: transactions`).toBe(
        transactions,
      );
      await expect(row.rules.textContent, `${name}: rules`).toBe(rules);
    }
  },
};

// The Card with padding lg, its kicker and its title; in it the muted 13 px
// line at the left and the secondary sm button at the right, then the table,
// --space-3 between them.
export const CardAndButton: Story = {
  play: async ({ canvasElement }) => {
    const table = await findTable(canvasElement);
    const holder = theHolder(canvasElement);
    const card = holder.firstElementChild;
    const reference = findReference(canvasElement, 'card-reference');
    if (card === null) {
      throw new Error('no card');
    }
    await expect(
      card.cloneNode(false).isEqualNode(reference.cloneNode(false)),
      'a Card with padding lg',
    ).toBe(true);
    await expect(
      card.firstElementChild?.isEqualNode(reference.firstElementChild),
      "the Card's kicker and title",
    ).toBe(true);

    const line = within(holder).getByText(LINE);
    await expect(getComputedStyle(line).fontSize, 'line size').toBe(LINE_SIZE);
    await expectRestingColour(holder, LINE, TEXT_MUTED);

    const button = within(holder).getByRole('button', { name: NEW_CATEGORY });
    await expect(
      button.isEqualNode(findReference(canvasElement, 'new-reference')),
      'the secondary sm Button with the plus',
    ).toBe(true);

    await expect(textBox(line).left, 'the line at the left').toBeCloseTo(
      box(card).left + CARD_INSET,
      1,
    );
    await expect(box(button).right, 'the button at the right').toBeCloseTo(
      box(card).right - CARD_INSET,
      1,
    );
    await expect(
      box(table).top - box(button).bottom,
      'the button to the table',
    ).toBeCloseTo(SPACE_3, 1);
  },
};

// With no room for the line on one row it wraps, still --space-3 from the
// button, which stays centred beside it.
export const NarrowCard: Story = {
  beforeEach: async () => {
    await setViewport(NARROW.width, NARROW.height);
  },
  play: async ({ canvasElement }) => {
    await findTable(canvasElement);
    const holder = theHolder(canvasElement);
    const line = within(holder).getByText(LINE);
    const button = within(holder).getByRole('button', { name: NEW_CATEGORY });
    await expect(
      box(line).height,
      'the line wraps past the button',
    ).toBeGreaterThan(box(button).height);
    await expect(
      box(button).left - box(line).right,
      'the line to the button',
    ).toBeCloseTo(SPACE_3, 1);
    await expect(middleY(box(button)), 'centred on the line').toBeCloseTo(
      middleY(box(line)),
      1,
    );
  },
};

// The table has the base styles: 14 px cells over the 8 % line, 11 px header
// cells in upper case over the divider, and a row tinted under the pointer.
export const TableStyles: Story = {
  play: async ({ canvasElement }) => {
    const table = await findTable(canvasElement);
    await expect(getComputedStyle(table).fontSize, 'text size').toBe(
      TABLE_SIZE,
    );
    for (const cell of headCellsOf(table)) {
      const name = cell.textContent;
      const style = getComputedStyle(cell);
      await expect(style.fontSize, `header ${name} size`).toBe(HEAD_SIZE);
      // innerText is the text as it is shown, its case included.
      await expect(cell.innerText, `header ${name} in upper case`).toBe(
        name.toUpperCase(),
      );
      await expect(style.borderBottomColor, `header ${name} divider`).toBe(
        readComputedColour(DIVIDER),
      );
    }

    const { row, name, transactions, rules, ...others } = firstRowOf(table);
    for (const cell of [
      name,
      others.kind,
      transactions,
      rules,
      others.actions,
    ]) {
      await expect(
        getComputedStyle(cell).borderBottomColor,
        `${cell.textContent}: the line below`,
      ).toBe(readComputedColour(CELL_LINE));
    }
    await expect(box(row).height, 'row height').toBeCloseTo(ROW_HEIGHT, 0);

    await expectRestingColour(name, name.textContent, INK);
    await expectRestingColour(transactions, transactions.textContent, INK);
    await expectRestingColour(rules, rules.textContent, TEXT_MUTED);

    await expect(row.matches(':hover'), 'row hovered').toBe(false);
    await expect(getComputedStyle(row).backgroundColor, 'no tint at rest').toBe(
      readComputedColour(TRANSPARENT),
    );
    await expect(
      readHoveredStyle(row, (style) => style.backgroundColor),
      'the tint under the pointer',
    ).toBe(readComputedColour(ROW_HOVER));
  },
};

// Where each column's content stands: the swatch at the left with the name 10
// px after it, centred on each other; the kind at the left; both counts and
// their headers at the right; and the two buttons 2 px apart at the right of a
// column of 72 px.
export const Columns: Story = {
  play: async ({ canvasElement }) => {
    const table = await findTable(canvasElement);
    const [, , transactionsHead, rulesHead, actionsHead] = headCellsOf(table);
    if (
      transactionsHead === undefined ||
      rulesHead === undefined ||
      actionsHead === undefined
    ) {
      throw new Error('fewer than five columns');
    }
    await expectTextAtRight(transactionsHead);
    await expectTextAtRight(rulesHead);
    await expect(box(actionsHead).width, 'the actions column').toBeCloseTo(
      ACTIONS_WIDTH,
      1,
    );

    for (const row of rowsOf(table)) {
      const name = row.name.textContent;
      const swatchBox = box(swatchOf(row.name));
      const nameBox = textBox(within(row.name).getByText(name));
      await expect(swatchBox.left, `${name}: swatch at the left`).toBeCloseTo(
        box(row.name).left + CELL_PADDING,
        1,
      );
      await expect(
        nameBox.left - swatchBox.right,
        `${name}: swatch to name`,
      ).toBeCloseTo(SWATCH_GAP, 1);
      await expect(
        Math.abs(middleY(swatchBox) - middleY(nameBox)),
        `${name}: swatch centred on the name`,
      ).toBeLessThan(1);

      const [kindText] = readTexts(row.kind);
      const kindTag = within(row.kind).getByText(kindText ?? '').parentElement;
      await expect(
        kindTag?.getBoundingClientRect().left,
        `${name}: kind at the left`,
      ).toBeCloseTo(box(row.kind).left + CELL_PADDING, 1);

      await expectTextAtRight(row.transactions);
      await expectTextAtRight(row.rules);

      const [rename, merge] = within(row.actions).getAllByRole('button');
      if (rename === undefined || merge === undefined) {
        throw new Error(`${name}: fewer than two buttons`);
      }
      await expect(
        box(merge).right,
        `${name}: buttons at the right`,
      ).toBeCloseTo(box(row.actions).right - CELL_PADDING, 1);
      await expect(
        box(merge).left - box(rename).right,
        `${name}: between the buttons`,
      ).toBeCloseTo(ACTIONS_GAP, 1);
    }
  },
};

// Cash, the Built-in category, carries the outline Tag "Built-in" 4 px after
// its kind, and its second button is disabled and says why. Every other row
// has its kind alone and both buttons enabled.
export const BuiltInCategory: Story = {
  play: async ({ canvasElement }) => {
    const table = await findTable(canvasElement);
    for (const row of rowsOf(table)) {
      const name = row.name.textContent;
      const isCash = name === CASH;
      await expect(readTexts(row.kind), `${name}: tags`).toHaveLength(
        isCash ? 2 : 1,
      );

      const buttons = within(row.actions).getAllByRole('button');
      await expect(buttons, `${name}: two buttons`).toHaveLength(2);
      const [rename, merge] = buttons;
      await expect(rename, `${name}: Rename`).toHaveAccessibleName(RENAME);
      await expect(rename, `${name}: Rename`).toBeEnabled();
      await expect(
        rename?.isEqualNode(findReference(canvasElement, 'rename-reference')),
        `${name}: a ghost sm pencil Button`,
      ).toBe(true);
      await expect(
        merge?.isEqualNode(
          findReference(
            canvasElement,
            isCash ? 'no-merge-reference' : 'merge-reference',
          ),
        ),
        `${name}: a ghost sm merge Button`,
      ).toBe(true);
      if (isCash) {
        await expect(merge, name).toBeDisabled();
        await expect(merge, name).toHaveAttribute('title', CANNOT_BE_DELETED);
      } else {
        await expect(merge, name).toBeEnabled();
        await expect(merge, name).toHaveAttribute('title', DELETE_AND_MERGE);
      }
    }

    const { kind } = rowNamed(table, CASH);
    const kindTag = within(kind).getByText('Variable').parentElement;
    const builtInTag = within(kind).getByText(BUILT_IN).parentElement;
    if (kindTag === null || builtInTag === null) {
      throw new Error('no tag');
    }
    await expect(
      builtInTag.isEqualNode(
        findReference(canvasElement, 'built-in-reference'),
      ),
      'an outline Tag',
    ).toBe(true);
    await expect(
      box(builtInTag).left - box(kindTag).right,
      'kind to Built-in',
    ).toBeCloseTo(TAG_GAP, 1);
  },
};

// Counts over 999 read "1.234", in figures of one width, so 1.111 is as wide
// as 8.888; the categories stay in the order of the list.
export const LargeCounts: Story = {
  beforeEach: () => {
    bridge = installFakeCategories(LARGE_COUNTS);
  },
  play: async ({ canvasElement }) => {
    const rows = rowsOf(await findTable(canvasElement));
    await expect(
      rows.map((row) => [
        row.name.textContent,
        row.transactions.textContent,
        row.rules.textContent,
      ]),
      'names and counts in order',
    ).toEqual([
      ['Invented Books', '1.234', '2.345'],
      ['Invented Wages', '1.111', '1.111'],
      ['Invented Coins', '8.888', '8.888'],
    ]);

    const [, ones, eights] = rows;
    if (ones === undefined || eights === undefined) {
      throw new Error('fewer than three rows');
    }
    for (const column of ['transactions', 'rules'] as const) {
      await expect(
        textBox(ones[column]).width,
        `${column}: tabular figures`,
      ).toBeCloseTo(textBox(eights[column]).width, 1);
    }
  },
};

// A fresh app: Cash alone under "1 category", with 0 and 0, and every text the
// list shows.
export const OnlyCash: Story = {
  beforeEach: () => {
    bridge = installFakeCategories(ONLY_CASH);
  },
  play: async ({ canvasElement }) => {
    const table = await findTable(canvasElement);
    await expect(rowsOf(table), 'one row').toHaveLength(1);
    await expect(readTexts(theHolder(canvasElement)), 'every text').toEqual([
      KICKER,
      '1 category',
      LINE,
      NEW_CATEGORY,
      ...HEADERS,
      CASH,
      'Variable',
      BUILT_IN,
      '0',
      '0',
    ]);
  },
};

// New category opens CategoryFormModal for a new category: "New category" with
// an empty name and Create. No form stands there before.
export const OpeningCreate: Story = {
  play: async ({ canvasElement }) => {
    await findTable(canvasElement);
    release(canvasElement);
    await expect(
      within(canvasElement).queryByRole('dialog'),
      'no form before New category is pressed',
    ).toBeNull();

    const form = await openForm(canvasElement);
    await expect(
      within(form).getByLabelText(NAME_LABEL),
      'an empty name',
    ).toHaveValue('');
    await expect(
      within(form).getByRole('button', { name: CREATE }),
      'the create button',
    ).toBeVisible();
  },
};

// Create closes the form and adds the category's row at the end, with 0
// transactions and 0 rules, after the 17 rows as they were; the title counts
// it.
export const CreatingACategory: Story = {
  play: async ({ canvasElement }) => {
    const table = await findTable(canvasElement);
    release(canvasElement);
    const before = rowsOf(table).map(({ row }) => row.cloneNode(true));

    const form = await openForm(canvasElement);
    await userEvent.type(within(form).getByLabelText(NAME_LABEL), CREATED_NAME);
    await userEvent.click(within(form).getByRole('button', { name: CREATE }));

    await expectNoForm(canvasElement);
    await expect(countCreates(), 'one create').toBe(1);
    const rows = rowsOf(await findTable(canvasElement));
    await expect(rows, 'one row more').toHaveLength(before.length + 1);
    for (const [index, copy] of before.entries()) {
      await expect(
        rows[index]?.row.isEqualNode(copy),
        `row ${String(index)} as it was`,
      ).toBe(true);
    }

    const created = rows.at(-1);
    if (created === undefined) {
      throw new Error('no row');
    }
    await expect(created.name.textContent, 'the new name').toBe(CREATED_NAME);
    await expect(
      getComputedStyle(swatchOf(created.name)).backgroundColor,
      'the new swatch',
    ).toBe(readComputedColour(CREATED_COLOUR));
    await expect(readTexts(created.kind), 'its kind alone').toEqual([
      CREATED_KIND,
    ]);
    await expect(created.transactions.textContent, '0 transactions').toBe('0');
    await expect(created.rules.textContent, '0 rules').toBe('0');

    await expect(
      within(theHolder(canvasElement)).getByText(TITLE_AFTER_CREATE),
      'the title counts it',
    ).toBeVisible();
  },
};

// Cancel closes the form with the table and its title as they were and nothing
// created.
export const CancellingCreate: Story = {
  play: async ({ canvasElement }) => {
    const table = await findTable(canvasElement);
    release(canvasElement);
    const before = table.cloneNode(true);

    const form = await openForm(canvasElement);
    await userEvent.type(within(form).getByLabelText(NAME_LABEL), CREATED_NAME);
    await userEvent.click(within(form).getByRole('button', { name: CANCEL }));

    await expectNoForm(canvasElement);
    await waitTwoFrames();
    await expect(countCreates(), 'nothing created').toBe(0);
    await expect(
      (await findTable(canvasElement)).isEqualNode(before),
      'the table as it was',
    ).toBe(true);
    await expect(
      within(theHolder(canvasElement)).getByText(TITLE),
      'the title as it was',
    ).toBeVisible();
  },
};

// Rename on a row opens CategoryFormModal for that category: "Rename category"
// with its name, its colour and Save.
export const OpeningRename: Story = {
  play: async ({ canvasElement }) => {
    await findTable(canvasElement);
    release(canvasElement);

    const form = await openRename(canvasElement, RENT);
    await expect(
      within(form).getByLabelText(NAME_LABEL),
      "the category's name",
    ).toHaveValue(RENT);
    await expect(pickedColoursOf(form), "the category's colour").toEqual([
      RENT_COLOUR_SELECTED,
    ]);
    await expect(
      within(form).getByRole('button', { name: SAVE }),
      'the save button',
    ).toBeVisible();
  },
};

// Save closes the form, and the row shows the new name and the new colour in
// its place, the rest of the table as it was.
export const RenamingACategory: Story = {
  play: async ({ canvasElement }) => {
    const before = copyRows(await findTable(canvasElement));
    release(canvasElement);

    const form = await openRename(canvasElement, PETS);
    const name = within(form).getByLabelText(NAME_LABEL);
    await userEvent.clear(name);
    await userEvent.type(name, NEW_NAME);
    await userEvent.click(
      within(form).getByRole('button', { name: FREE_COLOUR }),
    );
    await userEvent.click(within(form).getByRole('button', { name: SAVE }));

    await expectNoForm(canvasElement);
    await expectRenamedInPlace(
      await findTable(canvasElement),
      before,
      placeOf(PETS),
      NEW_NAME,
      FREE_COLOUR_SHOWN,
    );
  },
};

// Cash under another name is still the Built-in category: it keeps its tag.
export const RenamingCash: Story = {
  play: async ({ canvasElement }) => {
    const before = copyRows(await findTable(canvasElement));
    release(canvasElement);

    const form = await openRename(canvasElement, CASH);
    const name = within(form).getByLabelText(NAME_LABEL);
    await userEvent.clear(name);
    await userEvent.type(name, NEW_CASH_NAME);
    await userEvent.click(within(form).getByRole('button', { name: SAVE }));

    await expectNoForm(canvasElement);
    const table = await findTable(canvasElement);
    await expectRenamedInPlace(
      table,
      before,
      placeOf(CASH),
      NEW_CASH_NAME,
      CASH_COLOUR,
    );
    await expect(
      readTexts(rowNamed(table, NEW_CASH_NAME).kind),
      'its kind and its Built-in tag',
    ).toEqual(['Variable', BUILT_IN]);
  },
};

// The colour a recoloured category had is free again: once Groceries has
// another, New category opens the empty create form with colour 1 picked.
export const RecolouringFreesTheColour: Story = {
  play: async ({ canvasElement }) => {
    await findTable(canvasElement);
    release(canvasElement);

    const form = await openRename(canvasElement, GROCERIES);
    await userEvent.click(
      within(form).getByRole('button', { name: FREE_COLOUR }),
    );
    await userEvent.click(within(form).getByRole('button', { name: SAVE }));
    await expectNoForm(canvasElement);

    await expectEmptyCreateForm(
      await openForm(canvasElement),
      GROCERIES_COLOUR_SELECTED,
    );
  },
};

// New category after a cancelled Rename opens the empty create form, not the
// category renamed before.
export const CreateAfterRename: Story = {
  play: async ({ canvasElement }) => {
    await findTable(canvasElement);
    release(canvasElement);

    const form = await openRename(canvasElement, RENT);
    await userEvent.click(within(form).getByRole('button', { name: CANCEL }));
    await expectNoForm(canvasElement);

    await expectEmptyCreateForm(
      await openForm(canvasElement),
      FREE_COLOUR_SELECTED,
    );
  },
};

// Delete and merge on a row opens CategoryMergeModal for that category, named
// in the title, with its own counts and no replacement picked.
export const OpeningMerge: Story = {
  play: async ({ canvasElement }) => {
    await findTable(canvasElement);
    release(canvasElement);

    const dialog = await openMerge(canvasElement, RENT);
    await expect(
      within(dialog).getByText(RENT_MERGE_TEXT),
      "the category's counts",
    ).toBeVisible();
    await expect(
      within(dialog).getByLabelText(REPLACEMENT),
      'no replacement picked',
    ).toHaveValue('');
  },
};

// The merge closes the dialog and removes the row; the Replacement category's
// row stays with both counts added to its own, every other row is as it was,
// and the title counts one less.
export const MergingACategory: Story = {
  play: async ({ canvasElement }) => {
    const before = copyRows(await findTable(canvasElement));
    release(canvasElement);

    await mergeInto(canvasElement, PETS, GROCERIES);

    await expect(countMerges(), 'one merge').toBe(1);
    const rows = rowsOf(await findTable(canvasElement));
    const names = SHOWN_SAMPLES.map(([name]) => name);
    await expect(
      rows.map((row) => row.name.textContent),
      'every name but the merged one, in order',
    ).toEqual(names.filter((name) => name !== PETS));

    for (const { row, name, kind, transactions, rules, actions } of rows) {
      const copy = before[placeOf(name.textContent)];
      if (name.textContent !== GROCERIES) {
        await expect(
          row.isEqualNode(copy ?? null),
          `${name.textContent} as it was`,
        ).toBe(true);
        continue;
      }
      await expect(transactions.textContent, 'the transactions added').toBe(
        MERGED_TRANSACTIONS,
      );
      await expect(rules.textContent, 'the rules added').toBe(MERGED_RULES);
      const [nameCopy, kindCopy, , , actionsCopy] = copy?.children ?? [];
      for (const [cell, cellCopy] of [
        [name, nameCopy],
        [kind, kindCopy],
        [actions, actionsCopy],
      ] as const) {
        await expect(
          cell.isEqualNode(cellCopy ?? null),
          "the replacement's name, swatch, kind and buttons as they were",
        ).toBe(true);
      }
    }

    await expect(
      within(theHolder(canvasElement)).getByText(TITLE_AFTER_MERGE),
      'the title counts one less',
    ).toBeVisible();
  },
};

// Cancel closes the dialog, a replacement picked, with the table and its title
// as they were and nothing merged.
export const CancellingMerge: Story = {
  play: async ({ canvasElement }) => {
    const table = await findTable(canvasElement);
    release(canvasElement);
    const before = table.cloneNode(true);

    const dialog = await openMerge(canvasElement, PETS);
    await userEvent.selectOptions(
      within(dialog).getByLabelText(REPLACEMENT),
      GROCERIES,
    );
    await userEvent.click(within(dialog).getByRole('button', { name: CANCEL }));

    await expectNoForm(canvasElement);
    await waitTwoFrames();
    await expect(countMerges(), 'nothing merged').toBe(0);
    await expect(
      (await findTable(canvasElement)).isEqualNode(before),
      'the table as it was',
    ).toBe(true);
    await expect(
      within(theHolder(canvasElement)).getByText(TITLE),
      'the title as it was',
    ).toBeVisible();
  },
};

// The colour of a category merged away is a Free colour again: once Groceries
// is gone, New category opens the empty create form with colour 1 picked.
export const MergingFreesTheColour: Story = {
  play: async ({ canvasElement }) => {
    await findTable(canvasElement);
    release(canvasElement);

    await mergeInto(canvasElement, GROCERIES, CASH);

    await expectEmptyCreateForm(
      await openForm(canvasElement),
      GROCERIES_COLOUR_SELECTED,
    );
  },
};

// A second merge, after one that went through, opens for its own category with
// no replacement picked.
export const SecondMerge: Story = {
  play: async ({ canvasElement }) => {
    await findTable(canvasElement);
    release(canvasElement);

    await mergeInto(canvasElement, PETS, CASH);

    const dialog = await openMerge(canvasElement, RENT);
    await expect(
      within(dialog).getByLabelText(REPLACEMENT),
      'no replacement picked',
    ).toHaveValue('');
    await expect(
      within(dialog).getByRole('button', { name: DELETE_AND_MERGE }),
      'nothing to merge into yet',
    ).toBeDisabled();
  },
};

// Esc with both modals open closes both.
export const EscapeClosesBoth: Story = {
  play: async ({ canvasElement }) => {
    await findTable(canvasElement);
    release(canvasElement);

    await openBoth(canvasElement);
    await pressRealEscape();

    await expectNoForm(canvasElement);
  },
};

// Cancel in the Delete and merge dialog, in front, closes the covered Rename
// form with it.
export const CancellingMergeClosesBoth: Story = {
  play: async ({ canvasElement }) => {
    await findTable(canvasElement);
    release(canvasElement);

    const { merge } = await openBoth(canvasElement);
    await userEvent.click(within(merge).getByRole('button', { name: CANCEL }));

    await expectNoForm(canvasElement);
  },
};

// Cancel in the covered Rename form, which the keyboard reaches, closes the
// Delete and merge dialog with it.
export const CancellingRenameClosesBoth: Story = {
  play: async ({ canvasElement }) => {
    await findTable(canvasElement);
    release(canvasElement);

    const { rename } = await openBoth(canvasElement);
    await userEvent.click(within(rename).getByRole('button', { name: CANCEL }));

    await expectNoForm(canvasElement);
  },
};

// A merge closes its dialog alone: the Rename form of another category stays
// open with the name typed in it.
export const MergingKeepsRename: Story = {
  play: async ({ canvasElement }) => {
    await findTable(canvasElement);
    release(canvasElement);

    const rename = await openRename(canvasElement, RENT);
    const name = within(rename).getByLabelText(NAME_LABEL);
    await userEvent.clear(name);
    await userEvent.type(name, NEW_NAME);
    const merge = await openMerge(canvasElement, PETS);
    await userEvent.selectOptions(
      within(merge).getByLabelText(REPLACEMENT),
      GROCERIES,
    );
    await userEvent.click(
      within(merge).getByRole('button', { name: DELETE_AND_MERGE }),
    );

    await waitFor(async () => {
      await expect(merge, 'the merge dialog closed').not.toBeInTheDocument();
    });
    await waitTwoFrames();
    await expect(rename, 'the Rename form still open').toBeInTheDocument();
    await expect(name, 'the typed name').toHaveValue(NEW_NAME);
  },
};

// A save closes its form alone: the Delete and merge dialog stays open with the
// replacement picked in it.
export const SavingKeepsMerge: Story = {
  play: async ({ canvasElement }) => {
    await findTable(canvasElement);
    release(canvasElement);

    const merge = await openMerge(canvasElement, PETS);
    const replacement = within(merge).getByLabelText(REPLACEMENT);
    await userEvent.selectOptions(replacement, GROCERIES);
    const rename = await openRename(canvasElement, RENT);
    const name = within(rename).getByLabelText(NAME_LABEL);
    await userEvent.clear(name);
    await userEvent.type(name, NEW_NAME);
    await userEvent.click(within(rename).getByRole('button', { name: SAVE }));

    await waitFor(async () => {
      await expect(rename, 'the Rename form closed').not.toBeInTheDocument();
    });
    await waitTwoFrames();
    await expect(merge, 'the merge dialog still open').toBeInTheDocument();
    await expect(replacement, 'the picked replacement').toHaveDisplayValue(
      GROCERIES,
    );
  },
};

// A Rename form cancelled while its save is pending is gone for good: the save,
// once finished, leaves the next form open with what was typed in it.
export const LateRenameKeepsTheNextRename: Story = {
  beforeEach: holdWritesOn('categories:update'),
  play: async ({ canvasElement }) => {
    await findTable(canvasElement);
    release(canvasElement);
    await cancel(canvasElement, await saveRename(canvasElement, PETS));

    const next = await openRename(canvasElement, RENT);
    const name = await typeName(next, LATER_NAME);
    await finishWrite('categories:update');

    await expect(next, 'the next form still open').toBeInTheDocument();
    await expect(name, 'the typed name').toHaveValue(LATER_NAME);
  },
};

// The same for the form of the same category: it was opened anew.
export const LateRenameKeepsTheSameRenameReopened: Story = {
  beforeEach: holdWritesOn('categories:update'),
  play: async ({ canvasElement }) => {
    await findTable(canvasElement);
    release(canvasElement);
    await cancel(canvasElement, await saveRename(canvasElement, PETS));

    const next = await openRename(canvasElement, PETS);
    const name = await typeName(next, LATER_NAME);
    await finishWrite('categories:update');

    await expect(next, 'the next form still open').toBeInTheDocument();
    await expect(name, 'the typed name').toHaveValue(LATER_NAME);
  },
};

// And for the create form: two forms for a new category are two forms.
export const LateCreateKeepsTheNextCreate: Story = {
  beforeEach: holdWritesOn('categories:create'),
  play: async ({ canvasElement }) => {
    await findTable(canvasElement);
    release(canvasElement);
    const form = await openForm(canvasElement);
    await typeName(form, CREATED_NAME);
    await userEvent.click(within(form).getByRole('button', { name: CREATE }));
    await cancel(canvasElement, form);

    const next = await openForm(canvasElement);
    const name = await typeName(next, LATER_NAME);
    await finishWrite('categories:create');

    await expect(next, 'the next form still open').toBeInTheDocument();
    await expect(name, 'the typed name').toHaveValue(LATER_NAME);
  },
};

// A cancelled Delete and merge dialog whose merge is pending leaves the next
// one open with its replacement picked.
export const LateMergeKeepsTheNextMerge: Story = {
  beforeEach: holdWritesOn('categories:merge'),
  play: async ({ canvasElement }) => {
    await findTable(canvasElement);
    release(canvasElement);
    const dialog = await openMerge(canvasElement, PETS);
    await userEvent.selectOptions(
      within(dialog).getByLabelText(REPLACEMENT),
      CASH,
    );
    await userEvent.click(
      within(dialog).getByRole('button', { name: DELETE_AND_MERGE }),
    );
    await cancel(canvasElement, dialog);

    const next = await openMerge(canvasElement, RENT);
    const replacement = within(next).getByLabelText(REPLACEMENT);
    await userEvent.selectOptions(replacement, GROCERIES);
    await finishWrite('categories:merge');

    await expect(next, 'the next dialog still open').toBeInTheDocument();
    await expect(replacement, 'the picked replacement').toHaveDisplayValue(
      GROCERIES,
    );
  },
};

// The form need not be cancelled: a Rename opened over one whose save is
// pending is another form, and stays when that save finishes.
export const LateSaveKeepsARenameOpenedOverIt: Story = {
  beforeEach: holdWritesOn('categories:update'),
  play: async ({ canvasElement }) => {
    await findTable(canvasElement);
    release(canvasElement);
    await saveRename(canvasElement, PETS);

    const next = await openRename(canvasElement, RENT);
    await expect(
      within(next).getByLabelText(NAME_LABEL),
      "Rent's form",
    ).toHaveValue(RENT);
    const name = await typeName(next, LATER_NAME);
    await finishWrite('categories:update');

    await expect(next, 'the next form still open').toBeInTheDocument();
    await expect(name, 'the typed name').toHaveValue(LATER_NAME);
  },
};

// A category merged away while its rename is pending: the form goes with it, and
// the rename, once finished, shows the error.
export const LateRenameOfAMergedCategory: Story = {
  beforeEach: holdWritesOn('categories:update'),
  render: renderWithNotifications,
  play: async ({ canvasElement }) => {
    await findTable(canvasElement);
    release(canvasElement);
    await saveRename(canvasElement, PETS);

    await expectRefusedOnceMerged(canvasElement);
  },
};

// The same for a new colour under the name it has.
export const LateRecolourOfAMergedCategory: Story = {
  beforeEach: holdWritesOn('categories:update'),
  render: renderWithNotifications,
  play: async ({ canvasElement }) => {
    await findTable(canvasElement);
    release(canvasElement);
    const form = await openRename(canvasElement, PETS);
    await userEvent.click(
      within(form).getByRole('button', { name: FREE_COLOUR }),
    );
    await userEvent.click(within(form).getByRole('button', { name: SAVE }));

    await expectRefusedOnceMerged(canvasElement);
  },
};

// New category pressed again under its open form keeps that form, so the
// create it sent still closes it.
export const NewCategoryAgainKeepsTheForm: Story = {
  beforeEach: holdWritesOn('categories:create'),
  play: async ({ canvasElement }) => {
    await findTable(canvasElement);
    release(canvasElement);
    const form = await openForm(canvasElement);
    const name = await typeName(form, CREATED_NAME);
    await userEvent.click(within(form).getByRole('button', { name: CREATE }));

    await expect(await openForm(canvasElement), 'the same form').toBe(form);
    await expect(name, 'the typed name').toHaveValue(CREATED_NAME);
    await finishWrite('categories:create');

    await expectNoForm(canvasElement);
  },
};

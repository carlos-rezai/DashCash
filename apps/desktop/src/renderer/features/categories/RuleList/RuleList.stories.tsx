import type { ComponentProps } from 'react';
import type { Rule, RuleDelete } from '@dashcash/contract';
import type { Meta, StoryObj } from '@storybook/react-vite';
import styled from 'styled-components';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { Card } from '../../../components/Card/Card.tsx';
import { Snackbar } from '../../../components/Snackbar/Snackbar.tsx';
import { SnackbarHost } from '../../../components/SnackbarHost/SnackbarHost.tsx';
import { SnackbarsProvider } from '../../../hooks/useSnackbars/useSnackbars.tsx';
import { Button } from '../../../primitives/Button/Button.tsx';
import { Input } from '../../../primitives/Input/Input.tsx';
import { Segmented } from '../../../primitives/Segmented/Segmented.tsx';
import { Tag } from '../../../primitives/Tag/Tag.tsx';
import { chooseOption } from '../../../test-support/chooseOption/chooseOption.ts';
import type { FakeBridge } from '../../../test-support/fakeBridge/fakeBridge.ts';
import {
  installFakeCategories,
  SAMPLE_CATEGORIES,
  SAMPLE_RULES,
} from '../../../test-support/fakeCategories/fakeCategories.ts';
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
import { readComputedColour } from '../../../test-support/readComputedColour/readComputedColour.ts';
import { readHoveredStyle } from '../../../test-support/readHoveredStyle/readHoveredStyle.ts';
import { readTexts } from '../../../test-support/readTexts/readTexts.ts';
import { setViewport } from '../../../test-support/setViewport/setViewport.ts';
import { waitForSnackbars } from '../../../test-support/waitForSnackbars/waitForSnackbars.ts';
import { CategoryList } from '../CategoryList/CategoryList.tsx';
import { CategoriesProvider } from '../useCategories/useCategories.tsx';
import { RuleList } from './RuleList.tsx';

// The colours a reader sees, written out from styles.css, dashcash-dark.css
// and RuleList.dc.html, apart from the Theme. The mixes stay color-mix()
// strings, so each colour is compared through what Chromium computes for it.
// --color-text: a pattern and a category's name
const INK = '#e9f1fa';
// --sb-text-muted: the line above the table, a rule field, the hits and the
// line of a search that finds nothing
const TEXT_MUTED = 'color-mix(in srgb, #e9f1fa 62%, transparent)';
// --color-divider: the line under the header cells
const DIVIDER = 'color-mix(in srgb, #e9f1fa 16%, transparent)';
// styles.css, .table td: the line under a cell
const CELL_LINE = 'color-mix(in srgb, #e9f1fa 8%, transparent)';
// styles.css, .table tbody tr:hover: a row under the pointer
const ROW_HOVER = 'color-mix(in srgb, #e9f1fa 4%, transparent)';
const TRANSPARENT = 'transparent';

// RuleList.dc.html: the 13 px line, --space-3 (10.2 px at 0.85x density)
// between the Card's parts, the 90 px Match column, the 10 px swatch, 8 px
// before the name, the Tag "Built-in" 6 px after the pattern, and the 72 px
// column of the two buttons, 2 px apart.
const LINE_SIZE = '13px';
// RuleList.dc.html: the line of a search that finds nothing.
const NO_MATCH_SIZE = '14px';
const SPACE_3 = 10.2;
// RuleList.dc.html: the least width of the search beside the filter.
const SEARCH_MIN_WIDTH = 200;
const MATCH_WIDTH = 90;
const SWATCH_SIZE = 10;
const SWATCH_GAP = 8;
const TAG_GAP = 6;
const ACTIONS_WIDTH = 72;
const ACTIONS_GAP = 2;
// styles.css, .table: 14 px, its header cells 11 px, both padded --space-2.
const TABLE_SIZE = '14px';
const HEAD_SIZE = '11px';
const CELL_PADDING = 6.8;
// The Card's 1 px border and its padding lg, --space-6.
const CARD_INSET = 21.4;

// Wide enough that every column has room beside its text, and tall enough for
// the 13 samples.
const WIDE = { width: 1160, height: 1000 };
// Too narrow for a long pattern and the Tag "Built-in" side by side.
const NARROW = { width: 520, height: 1000 };

const KICKER = 'Rules';
const TITLE = '13 rules · one list';
const LINE =
  'Matching runs on the normalised merchant name (lower case, legal suffixes and reference numbers removed). For PayPal and Klarna it uses the purpose text.';
const SEARCH = 'Search pattern or category';
const FILTERS = ['All', 'Exact', 'Contains'];
const NO_MATCH = /^No rules match/;
const HEADERS = ['Match', 'Pattern', 'Field', 'Category', 'Hits'];
const NO_CATEGORY = 'None';
const BUILT_IN = 'Built-in';
const EDIT_RULE = 'Edit rule';
const DELETE_RULE = 'Delete rule';
const CANNOT_BE_DELETED = 'Built-in cash rule, cannot be deleted';
const READ_ERROR = "Couldn't load your rules";

// The 13 samples as the table shows them, written out from store.js and
// --sb-cat-1 to --sb-cat-15: match, pattern, field, category, swatch, hits.
const SHOWN_SAMPLES: [string, string, string, string, string, string][] = [
  [
    'Contains',
    'Bargeld · Geldautomat · ATM',
    'Merchant + purpose',
    'Cash',
    '#39c6b4',
    '21',
  ],
  ['Exact', 'rewe markt', 'Merchant', 'Groceries', '#f08f87', '96'],
  ['Contains', 'LIDL', 'Merchant', 'Groceries', '#f08f87', '71'],
  ['Contains', 'AMAZON', 'Merchant', 'Shopping', '#ba9cef', '64'],
  ['Exact', 'zooplus', 'Merchant', 'Pets', '#36c1dd', '31'],
  ['Contains', 'DB VERTRIEB', 'Merchant', 'Transport', '#e88db5', '28'],
  ['Contains', 'ARAL', 'Merchant', 'Transport', '#e88db5', '19'],
  ['Contains', 'spotify', 'Purpose · PayPal', 'Subscriptions', '#72c385', '27'],
  ['Contains', 'lieferando', 'Purpose · Klarna', 'Dining out', '#5cc697', '22'],
  ['Exact', 'kickstarter', 'Merchant', 'Hobbies', '#95bd6a', '9'],
  ['Exact', 'stadtwerke nord', 'Merchant', 'Utilities', '#c3ae4c', '34'],
  [
    'Exact',
    'telefonica germany',
    'Merchant',
    'Phone & internet',
    '#57baef',
    '34',
  ],
  ['Exact', 'petprotect', 'Merchant', 'Insurance', '#ef8d99', '34'],
];
const GROCERIES = 'Groceries';
// The pattern of the Built-in rule among the samples.
const BUILT_IN_PATTERN = 'Bargeld · Geldautomat · ATM';

// An invented rule on Groceries.
const ONE_RULE: Rule[] = [
  {
    id: 'r1',
    match: 'exact',
    pattern: 'invented bakery',
    field: 'merchant',
    categoryId: 'groceries',
    builtIn: false,
    hits: 0,
  },
];

// Invented rules with hits over 999 and patterns of figures, in an order no
// sort would give.
const LARGE_HITS: Rule[] = [
  {
    id: 'r3',
    match: 'contains',
    pattern: 'invented bakery',
    field: 'merchant',
    categoryId: 'groceries',
    builtIn: false,
    hits: 1234,
  },
  {
    id: 'r1',
    match: 'contains',
    pattern: '1111',
    field: 'merchant',
    categoryId: 'pets',
    builtIn: false,
    hits: 1111,
  },
  {
    id: 'r2',
    match: 'contains',
    pattern: '8888',
    field: 'merchant',
    categoryId: 'hobbies',
    builtIn: false,
    hits: 8888,
  },
];

// An invented rule whose category the list does not hold, before one whose
// category it does.
const UNKNOWN_CATEGORY: Rule[] = [
  {
    id: 'r2',
    match: 'contains',
    pattern: 'invented kiosk',
    field: 'merchant',
    categoryId: 'no-such-category',
    builtIn: false,
    hits: 3,
  },
  ...ONE_RULE,
];

// An invented built-in rule with a long pattern.
const LONG_PATTERN =
  'invented cash machine · invented bank branch · invented till';
const LONG_BUILT_IN: Rule[] = [
  {
    id: 'r1',
    match: 'contains',
    pattern: LONG_PATTERN,
    field: 'merchant',
    categoryId: 'groceries',
    builtIn: true,
    hits: 3,
  },
];

// Two invented built-in rules with patterns of figures.
const BUILT_IN_FIGURES: Rule[] = ['1111', '8888'].map((pattern) => ({
  id: pattern,
  match: 'contains',
  pattern,
  field: 'merchant',
  categoryId: 'groceries',
  builtIn: true,
  hits: 3,
}));

// The seven samples that match by "Contains", LIDL on Groceries among them.
const CONTAINS_ONLY: Rule[] = SAMPLE_RULES.filter(
  (rule) => rule.match === 'contains',
);

// The form *Edit rule* opens: its fields, by their labels, and its two buttons.
const PATTERN_LABEL = 'Pattern';
const FIELD_LABEL = 'Field';
const CATEGORY_LABEL = 'Category';
const CANCEL = 'Cancel';
const SAVE_RULE = 'Save rule';

// Two samples that share none of the form's four values.
const LIEFERANDO = 'lieferando';
const STADTWERKE = 'stadtwerke nord';
// One of the two samples on Groceries, and the one on Shopping.
const LIDL = 'LIDL';
const AMAZON = 'AMAZON';
const SHOPPING = 'Shopping';

// What a story turns the sample DB VERTRIEB into: another value in each of the
// four fields, with the swatch of its new category. Its 28 hits stay.
const DB_VERTRIEB = 'DB VERTRIEB';
const EDITED: [string, string, string, string, string, string] = [
  'Exact',
  'Invented Books',
  'Purpose · PayPal',
  'Hobbies',
  '#95bd6a',
  '28',
];
// An invented pattern typed into a second form.
const LATER_PATTERN = 'Invented Kiosk';

// The category of DB VERTRIEB, which another sample is on too, and what
// *Delete rule* sends for two samples on different categories.
const TRANSPORT = 'Transport';
const DELETE_DB_VERTRIEB: RuleDelete = { id: 'u5' };
const DELETE_LIDL: RuleDelete = { id: 'u2' };

// The error a rejected delete shows in the Notifications region, with its key.
const DELETE_ERROR = "Couldn't delete the rule";
const DELETE_ERROR_KEY = 'rules-delete';

// The list takes no props. Typecheck fails when one is added.
type RuleListProps = ComponentProps<typeof RuleList>;
const TAKES_NO_PROPS: [keyof RuleListProps] extends [never] ? true : false =
  true;

// The Fake bridge of the running story.
let bridge: FakeBridge | undefined;

// The list's place in the canvas, as wide as the canvas. It holds the list out
// of the pointer's reach, for the resting colours: Chromium on Linux can apply
// :hover without pointer movement.
const Holder = styled.div`
  width: 100%;
  pointer-events: none;
`;

function theHolder(canvasElement: HTMLElement): HTMLElement {
  return within(canvasElement).getByTestId('holder');
}

// The table, once both reads have answered: a category's name is on screen
// only when the rules and the categories are. Each story that uses this has a
// rule on Groceries.
async function findTable(canvasElement: HTMLElement): Promise<HTMLElement> {
  const holder = within(theHolder(canvasElement));
  await holder.findAllByText(GROCERIES);
  return holder.getByRole('table');
}

// Two animation frames: a render React scheduled at the time has painted.
async function waitTwoFrames(): Promise<void> {
  for (let frame = 0; frame < 2; frame += 1) {
    await new Promise((resolve) => {
      requestAnimationFrame(resolve);
    });
  }
}

function headCellsOf(table: HTMLElement): HTMLElement[] {
  const [headRow] = within(table).getAllByRole('row');
  return [...(headRow?.children ?? [])].filter(
    (cell) => cell instanceof HTMLElement,
  );
}

type Row = {
  row: HTMLElement;
  match: HTMLElement;
  pattern: HTMLElement;
  field: HTMLElement;
  category: HTMLElement;
  hits: HTMLElement;
};

// The table's body rows in order, each with its five cells of text. The sixth,
// of the buttons, is findActions' to read.
function rowsOf(table: HTMLElement): Row[] {
  const [, ...rows] = within(table).getAllByRole('row');
  return rows.map((row) => {
    const [match, pattern, field, category, hits] =
      within(row).getAllByRole('cell');
    if (
      match === undefined ||
      pattern === undefined ||
      field === undefined ||
      category === undefined ||
      hits === undefined
    ) {
      throw new Error('a row with fewer than five cells');
    }
    return { row, match, pattern, field, category, hits };
  });
}

function firstRowOf(table: HTMLElement): Row {
  const [row] = rowsOf(table);
  if (row === undefined) {
    throw new Error('no row');
  }
  return row;
}

// The sixth and last cell of a row, which holds its buttons.
async function findActions(row: HTMLElement): Promise<HTMLElement> {
  const cells = within(row).getAllByRole('cell');
  await expect(cells, 'the cells of a row').toHaveLength(6);
  const [, , , , , actions] = cells;
  if (actions === undefined) {
    throw new Error('no sixth cell');
  }
  return actions;
}

// The two buttons of a row, *Edit rule* first.
async function findButtons(
  row: HTMLElement,
): Promise<{ edit: HTMLElement; remove: HTMLElement }> {
  const buttons = within(await findActions(row)).getAllByRole('button');
  await expect(buttons, 'the buttons of a row').toHaveLength(2);
  const [edit, remove] = buttons;
  if (edit === undefined || remove === undefined) {
    throw new Error('fewer than two buttons');
  }
  return { edit, remove };
}

// The pattern's own element and the Tag "Built-in" after it, in the pattern
// cell of a built-in rule.
async function findPatternAndTag(
  cell: HTMLElement,
  pattern: string,
): Promise<{ patternText: HTMLElement; tag: HTMLElement }> {
  await expect(readTexts(cell), `${pattern}: the pattern and the Tag`).toEqual([
    pattern,
    BUILT_IN,
  ]);
  const tag = within(cell).getByText(BUILT_IN).parentElement;
  if (tag === null) {
    throw new Error('no tag');
  }
  return { patternText: within(cell).getByText(pattern), tag };
}

// The search, the list's one text field.
async function findSearch(canvasElement: HTMLElement): Promise<HTMLElement> {
  const fields = within(theHolder(canvasElement)).queryAllByRole('textbox');
  await expect(fields, 'the search alone').toHaveLength(1);
  const [field] = fields;
  if (field === undefined) {
    throw new Error('no search');
  }
  return field;
}

// Types the query into the search once the rules are on screen, and returns
// the table. The Holder's pointer-events do not keep the search from it.
async function searchFor(
  canvasElement: HTMLElement,
  query: string,
): Promise<HTMLElement> {
  const table = await findTable(canvasElement);
  const field = await findSearch(canvasElement);
  await userEvent.type(field, query, { pointerEventsCheck: 0 });
  await expect(field, 'the query as typed').toHaveValue(query);
  return table;
}

// The search found these patterns, in list order, and no line says it found
// none. The title goes on counting the 13 samples.
async function expectFound(
  canvasElement: HTMLElement,
  table: HTMLElement,
  patterns: string[],
): Promise<void> {
  await expect(
    rowsOf(table).map((row) => readTexts(row.pattern)[0]),
    'the patterns found, in order',
  ).toEqual(patterns);
  const holder = within(theHolder(canvasElement));
  await expect(holder.queryByText(NO_MATCH), 'no line').toBeNull();
  await expect(holder.getByText(TITLE), 'the title').toBeVisible();
}

// The search found nothing: the table keeps its head alone, and the line below
// it has the query as typed. Returns that line.
async function expectNoneFound(
  canvasElement: HTMLElement,
  table: HTMLElement,
  query: string,
): Promise<HTMLElement> {
  await expect(within(table).getAllByRole('row'), 'the head').toHaveLength(1);
  await expect(
    headCellsOf(table).map((cell) => cell.textContent),
    'the column headers',
  ).toEqual([...HEADERS, '']);
  for (const cell of headCellsOf(table)) {
    await expect(cell, `header ${cell.textContent}`).toBeVisible();
  }
  const line = within(theHolder(canvasElement)).getByText(NO_MATCH);
  await expect(line).toBeVisible();
  // textContent keeps the spaces around the query, which getByText trims.
  await expect(line.textContent, 'the query as typed').toBe(
    `No rules match “${query}”.`,
  );
  return line;
}

// The search's Input, the box around its text field.
async function findSearchInput(
  canvasElement: HTMLElement,
): Promise<HTMLElement> {
  const input = (await findSearch(canvasElement)).parentElement;
  if (input === null) {
    throw new Error('no input');
  }
  return input;
}

// The filter, the list's one group of options.
async function findFilter(canvasElement: HTMLElement): Promise<HTMLElement> {
  const groups = within(theHolder(canvasElement)).queryAllByRole('radiogroup');
  await expect(groups, 'the filter alone').toHaveLength(1);
  const [group] = groups;
  if (group === undefined) {
    throw new Error('no filter');
  }
  return group;
}

function selectedIn(filter: HTMLElement): string[] {
  return within(filter)
    .queryAllByRole('radio', { checked: true })
    .map((option) => option.textContent);
}

// Clicks the option once the rules are on screen; it alone is selected then.
async function chooseFilter(
  canvasElement: HTMLElement,
  label: string,
): Promise<void> {
  const filter = await findFilter(canvasElement);
  await userEvent.click(within(filter).getByRole('radio', { name: label }), {
    pointerEventsCheck: 0,
  });
  await expect(selectedIn(filter), 'the option selected').toEqual([label]);
}

// The patterns of the samples with one of these matches, in list order.
function patternsOf(...matches: string[]): string[] {
  return SHOWN_SAMPLES.filter(([match]) => matches.includes(match)).map(
    ([, pattern]) => pattern,
  );
}

// Of CONTAINS_ONLY the table shows its head alone, with no line below it, under
// the title that counts them all.
async function expectHeadWithoutLine(
  canvasElement: HTMLElement,
  table: HTMLElement,
): Promise<void> {
  await expect(within(table).getAllByRole('row'), 'the head').toHaveLength(1);
  await expect(
    headCellsOf(table).map((cell) => cell.textContent),
    'the column headers',
  ).toEqual([...HEADERS, '']);
  const holder = within(theHolder(canvasElement));
  await expect(holder.queryByText(NO_MATCH), 'no line').toBeNull();
  await expect(holder.getByText('7 rules · one list')).toBeVisible();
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
  container: HTMLElement,
  text: string,
  colour: string,
): Promise<void> {
  const element = within(container).getByText(text);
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

// The category cell holds a 10 px swatch of this colour at the left, and the
// name 8 px after it, centred on each other.
async function expectSwatchAndName(
  cell: HTMLElement,
  name: string,
  colour: string,
): Promise<void> {
  const swatch = swatchOf(cell);
  const swatchBox = box(swatch);
  const nameBox = textBox(within(cell).getByText(name));
  await expect(
    getComputedStyle(swatch).backgroundColor,
    `${name}: swatch colour`,
  ).toBe(readComputedColour(colour));
  await expect(swatchBox.width, `${name}: swatch width`).toBeCloseTo(
    SWATCH_SIZE,
    1,
  );
  await expect(swatchBox.height, `${name}: swatch height`).toBeCloseTo(
    SWATCH_SIZE,
    1,
  );
  await expect(swatchBox.left, `${name}: swatch at the left`).toBeCloseTo(
    box(cell).left + CELL_PADDING,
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
}

// Once both reads have been asked for and what has answered has rendered, the
// list renders nothing: no card, no error.
async function expectNothing(canvasElement: HTMLElement): Promise<void> {
  await waitFor(async () => {
    await expect(
      (bridge?.requests ?? []).map((request) => request.channel),
      'both lists asked for',
    ).toEqual(expect.arrayContaining(['categories:list', 'rules:list']));
  });
  await waitTwoFrames();
  const holder = theHolder(canvasElement);
  await expect(holder.childElementCount, 'no element').toBe(0);
  await expect(holder.textContent, 'no text').toBe('');
}

// The list shows the inline error Snackbar with its title alone, and no card:
// no title, no table and no button.
async function expectErrorAlone(canvasElement: HTMLElement): Promise<void> {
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
}

// The place of the sample with this pattern in the list.
function placeOf(pattern: string): number {
  return SHOWN_SAMPLES.findIndex(([, each]) => each === pattern);
}

// Presses Edit rule on the row with this pattern and returns the form, once it
// has opened, named by its title.
async function openEdit(
  canvasElement: HTMLElement,
  pattern: string,
): Promise<HTMLElement> {
  const row = rowsOf(await findTable(canvasElement)).find(
    (each) => readTexts(each.pattern)[0] === pattern,
  );
  if (row === undefined) {
    throw new Error(`no row ${pattern}`);
  }
  const { edit } = await findButtons(row.row);
  await userEvent.click(edit);
  await waitFor(async () => {
    await expect(
      within(canvasElement).queryByRole('dialog', { name: EDIT_RULE }),
      `Edit rule on ${pattern} opened the form`,
    ).not.toBeNull();
  });
  return within(canvasElement).getByRole('dialog', { name: EDIT_RULE });
}

// The form holds the four values of the sample with this pattern.
async function expectFilledWith(
  form: HTMLElement,
  pattern: string,
): Promise<void> {
  const sample = SHOWN_SAMPLES[placeOf(pattern)];
  if (sample === undefined) {
    throw new Error(`no sample ${pattern}`);
  }
  const [match, , field, category] = sample;
  const inForm = within(form);
  await expect(
    inForm.getByRole('radio', { name: match }),
    `${pattern}: its match`,
  ).toBeChecked();
  await expect(
    inForm.getByLabelText(PATTERN_LABEL),
    `${pattern}: its pattern`,
  ).toHaveValue(pattern);
  await expect(
    inForm.getByRole('combobox', { name: FIELD_LABEL }),
    `${pattern}: its field`,
  ).toHaveDisplayValue(field);
  await expect(
    inForm.getByRole('combobox', { name: CATEGORY_LABEL }),
    `${pattern}: its category`,
  ).toHaveDisplayValue(category);
}

// Puts this pattern in the form's Pattern field and returns the field.
async function typePattern(
  form: HTMLElement,
  pattern: string,
): Promise<HTMLElement> {
  const field = within(form).getByLabelText(PATTERN_LABEL);
  await userEvent.clear(field);
  await userEvent.type(field, pattern);
  return field;
}

// Chooses the option in the form's Select with this label.
async function choose(
  form: HTMLElement,
  label: string,
  option: string,
): Promise<void> {
  const select = within(form).getByRole('combobox', { name: label });
  await chooseOption(select, option);
}

// Fills the form with the four values of EDITED.
async function fillEdited(form: HTMLElement): Promise<void> {
  const [match, pattern, field, category] = EDITED;
  await userEvent.click(within(form).getByRole('radio', { name: match }));
  await typePattern(form, pattern);
  await choose(form, FIELD_LABEL, field);
  await choose(form, CATEGORY_LABEL, category);
}

async function press(form: HTMLElement, name: string): Promise<void> {
  await userEvent.click(within(form).getByRole('button', { name }));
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

// The row at this place now shows EDITED, with its buttons as they were; every
// other row is as it was, and there are as many.
async function expectEditedInPlace(
  table: HTMLElement,
  before: HTMLElement[],
  place: number,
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
    const [match, pattern, field, category, colour, hits] = EDITED;
    await expect(
      [now.match, now.pattern, now.field, now.category, now.hits].map(
        (cell) => cell.textContent,
      ),
      'the changed row in its place',
    ).toEqual([match, pattern, field, category, hits]);
    await expect(
      getComputedStyle(swatchOf(now.category)).backgroundColor,
      'the swatch of the new category',
    ).toBe(readComputedColour(colour));
    await expect(
      (await findActions(now.row)).isEqualNode(copy.lastElementChild),
      'the buttons as they were',
    ).toBe(true);
  }
}

// Each category in the CategoryList beside the list, in order, with the count
// in its Rules column.
function readRuleCounts(canvasElement: HTMLElement): [string, string][] {
  const table = within(
    within(canvasElement).getByTestId('category-list'),
  ).getByRole('table');
  const [, ...rows] = within(table).getAllByRole('row');
  return rows.map((row) => {
    const [name, , , rules] = within(row).getAllByRole('cell');
    if (name === undefined || rules === undefined) {
      throw new Error('a category without a Rules cell');
    }
    return [name.textContent, rules.textContent];
  });
}

// The error Snackbar the list shows, for the comparison, never shown.
function renderErrorReference() {
  return (
    <div hidden data-testid="error-reference">
      <Snackbar tone="error" title={READ_ERROR} />
    </div>
  );
}

// The list with CategoryList beside it, inside the one provider.
function renderBesideCategories() {
  return (
    <>
      <SnackbarsProvider>
        <CategoriesProvider>
          <Holder data-testid="holder">
            <RuleList />
          </Holder>
          <div data-testid="category-list">
            <CategoryList />
          </div>
        </CategoriesProvider>
      </SnackbarsProvider>
      {renderErrorReference()}
    </>
  );
}

// The same two lists with nothing held out of the pointer's reach, for the
// stories that press the rows' buttons and use the form they open.
function renderEditable() {
  return (
    <SnackbarsProvider>
      <CategoriesProvider>
        <div data-testid="holder">
          <RuleList />
        </div>
        <div data-testid="category-list">
          <CategoryList />
        </div>
      </CategoriesProvider>
    </SnackbarsProvider>
  );
}

// The same two lists with the app's snackbars beside them, the button that shows
// other snackbars, and the error of a rejected delete, never shown, for the
// comparison.
function renderDeletable() {
  return (
    <>
      <SnackbarsProvider>
        <CategoriesProvider>
          <div data-testid="holder">
            <RuleList />
          </div>
          <div data-testid="category-list">
            <CategoryList />
          </div>
        </CategoriesProvider>
        <OtherSnackbars earlierKey={DELETE_ERROR_KEY} />
        <Notifications />
      </SnackbarsProvider>
      <div hidden data-testid="delete-error">
        <SnackbarHost
          items={[{ id: 'delete-error', tone: 'error', title: DELETE_ERROR }]}
          onDismiss={() => undefined}
        />
      </div>
    </>
  );
}

// Presses the second button of the row with this pattern, *Delete rule* on
// every row but the Built-in rule's.
async function pressDelete(
  canvasElement: HTMLElement,
  pattern: string,
): Promise<void> {
  const row = rowsOf(await findTable(canvasElement)).find(
    (each) => readTexts(each.pattern)[0] === pattern,
  );
  if (row === undefined) {
    throw new Error(`no row ${pattern}`);
  }
  const { remove } = await findButtons(row.row);
  await userEvent.click(remove);
}

// The deletes the Fake bridge was asked for, in order.
function deletesSent(): unknown[] {
  return (bridge?.requests ?? [])
    .filter(({ channel }) => channel === 'rules:delete')
    .map(({ request }) => request);
}

// Waits until these deletes, and no others, were sent.
async function waitForDeletes(requests: RuleDelete[]): Promise<void> {
  await waitFor(async () => {
    await expect(deletesSent(), 'the deletes sent').toEqual(requests);
  });
}

// What a delete changes: the body rows, and the counts of CategoryList.
type Shown = { rows: HTMLElement[]; counts: [string, string][] };

// Both lists as they stand, once they have been read.
async function copyShown(canvasElement: HTMLElement): Promise<Shown> {
  const rows = copyRows(await findTable(canvasElement));
  return { rows, counts: readRuleCounts(canvasElement) };
}

// The table holds these rows, unchanged and in this order, and no others.
async function expectRows(
  canvasElement: HTMLElement,
  copies: HTMLElement[],
  when: string,
): Promise<void> {
  const rows = rowsOf(await findTable(canvasElement));
  await expect(rows, `${when}: the rows`).toHaveLength(copies.length);
  for (const [index, copy] of copies.entries()) {
    await expect(
      rows[index]?.row.isEqualNode(copy),
      `${when}: row ${String(index)} as it was`,
    ).toBe(true);
  }
}

// Every row, the title and every category's count are as they were.
async function expectUnchanged(
  canvasElement: HTMLElement,
  before: Shown,
  when: string,
): Promise<void> {
  await expectRows(canvasElement, before.rows, when);
  await expect(
    within(theHolder(canvasElement)).getByText(TITLE),
    `${when}: the title as it was`,
  ).toBeVisible();
  await expect(
    readRuleCounts(canvasElement),
    `${when}: the counts as they were`,
  ).toEqual(before.counts);
}

// The samples with these patterns, each on a category of its own, are gone: the
// other rows are as they were, the title counts the rows left, and each of the
// categories has one rule fewer.
async function expectDeleted(
  canvasElement: HTMLElement,
  before: Shown,
  patterns: string[],
): Promise<void> {
  const places = patterns.map(placeOf);
  const left = before.rows.filter((_, index) => !places.includes(index));
  await waitFor(async () => {
    await expect(
      rowsOf(await findTable(canvasElement)),
      `without ${patterns.join(' and ')}`,
    ).toHaveLength(left.length);
  });
  await expectRows(canvasElement, left, 'after the delete');
  await expect(
    within(theHolder(canvasElement)).getByText(
      `${String(left.length)} rules · one list`,
    ),
    'the title counts the rules left',
  ).toBeVisible();

  const categories = places.map((place) => SHOWN_SAMPLES[place]?.[3]);
  // The categories are read again after the rules.
  await waitFor(async () => {
    await expect(
      readRuleCounts(canvasElement),
      `one rule fewer on ${categories.join(' and ')}`,
    ).toEqual(
      before.counts.map(([name, count]) => [
        name,
        categories.includes(name) ? String(Number(count) - 1) : count,
      ]),
    );
  });
}

const meta = {
  title: 'Features/RuleList',
  component: RuleList,
  parameters: { layout: 'fullscreen' },
  // The list inside its providers, and beside it, never shown, the parts
  // RuleList.dc.html draws it from, for the comparison.
  render: () => (
    <>
      <Holder data-testid="holder">
        <SnackbarsProvider>
          <CategoriesProvider>
            <RuleList />
          </CategoriesProvider>
        </SnackbarsProvider>
      </Holder>
      <div hidden data-testid="card-reference">
        <Card kicker={KICKER} title={TITLE} padding="lg">
          {null}
        </Card>
      </div>
      <div hidden data-testid="search-reference">
        <Input
          value=""
          onChange={() => undefined}
          placeholder={SEARCH}
          icon="search"
          size="sm"
        />
      </div>
      <div hidden data-testid="filter-reference">
        <Segmented
          value="All"
          options={FILTERS.map((label) => ({ value: label, label }))}
          onChange={() => undefined}
        />
      </div>
      <div hidden data-testid="tag-Exact">
        <Tag label="Exact" tone="accent" />
      </div>
      <div hidden data-testid="tag-Contains">
        <Tag label="Contains" tone="outline" />
      </div>
      <div hidden data-testid="built-in-reference">
        <Tag label={BUILT_IN} tone="outline" />
      </div>
      <div hidden data-testid="edit-reference">
        <Button variant="ghost" size="sm" icon="pencil" title={EDIT_RULE} />
      </div>
      <div hidden data-testid="delete-reference">
        <Button variant="ghost" size="sm" icon="trash" title={DELETE_RULE} />
      </div>
      <div hidden data-testid="no-delete-reference">
        <Button
          variant="ghost"
          size="sm"
          icon="trash"
          title={CANNOT_BE_DELETED}
          disabled
        />
      </div>
      {renderErrorReference()}
    </>
  ),
  beforeEach: async () => {
    bridge = installFakeCategories(SAMPLE_CATEGORIES, { rules: SAMPLE_RULES });
    await setViewport(WIDE.width, WIDE.height);
  },
} satisfies Meta<typeof RuleList>;

export default meta;

type Story = StoryObj<typeof meta>;

// The 13 samples in order under the five column names and the unnamed column:
// each with its match as an accent or outline Tag, its pattern as stored, its
// field, its category after the swatch in the Category colour, and its hits.
export const ThirteenRules: Story = {
  play: async ({ canvasElement }) => {
    await expect(TAKES_NO_PROPS).toBe(true);

    const table = await findTable(canvasElement);
    await expect(
      within(theHolder(canvasElement)).getByText(TITLE),
    ).toBeVisible();
    await expect(
      headCellsOf(table).map((cell) => cell.textContent),
      'the column headers',
    ).toEqual([...HEADERS, '']);

    const rows = rowsOf(table);
    await expect(
      rows.map((row) => [
        row.match.textContent,
        readTexts(row.pattern)[0],
        row.field.textContent,
        row.category.textContent,
        row.hits.textContent,
      ]),
      'the texts of every row in order',
    ).toEqual(
      SHOWN_SAMPLES.map(([match, pattern, field, category, , hits]) => [
        match,
        pattern,
        field,
        category,
        hits,
      ]),
    );
    for (const [index, sample] of SHOWN_SAMPLES.entries()) {
      const [match, pattern, , category, colour] = sample;
      const row = rows[index];
      if (row === undefined) {
        throw new Error(`no row ${pattern}`);
      }
      const tag = within(row.match).getByText(match).parentElement;
      await expect(
        tag?.isEqualNode(findReference(canvasElement, `tag-${match}`)),
        `${pattern}: the Tag ${match} in its tone`,
      ).toBe(true);
      await expect(
        getComputedStyle(swatchOf(row.category)).backgroundColor,
        `${pattern}: swatch colour of ${category}`,
      ).toBe(readComputedColour(colour));
    }
  },
};

// The Card with padding lg, its kicker and its title; in it the muted 13 px
// line, then the table, --space-3 between them.
export const CardAndLine: Story = {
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
    await expect(textBox(line).left, 'the line at the left').toBeCloseTo(
      box(card).left + CARD_INSET,
      1,
    );
    await expect(
      box(table).top - box(line).bottom,
      'the line to the table',
    ).toBeCloseTo(SPACE_3, 1);
  },
};

// The table has the base styles: 14 px cells over the 8 % line, 11 px header
// cells in upper case over the divider, and a row tinted under the pointer.
// The field and the hits are muted, the pattern and the category are not.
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

    const { row, match, pattern, field, category, hits } = firstRowOf(table);
    const actions = await findActions(row);
    for (const cell of [match, pattern, field, category, hits, actions]) {
      await expect(
        getComputedStyle(cell).borderBottomColor,
        `${cell.textContent}: the line below`,
      ).toBe(readComputedColour(CELL_LINE));
    }

    await expectRestingColour(pattern, BUILT_IN_PATTERN, INK);
    await expectRestingColour(field, field.textContent, TEXT_MUTED);
    await expectRestingColour(category, category.textContent, INK);
    await expectRestingColour(hits, hits.textContent, TEXT_MUTED);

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

// Where each column's content stands: a Match column of 90 px; the swatch at
// the left with the name 8 px after it, centred on each other; the hits and
// their header at the right; and the two buttons 2 px apart at the right of a
// column of 72 px, which has no name.
export const Columns: Story = {
  play: async ({ canvasElement }) => {
    const table = await findTable(canvasElement);
    const headCells = headCellsOf(table);
    await expect(headCells, 'the columns').toHaveLength(6);
    const [matchHead, , , , hitsHead, actionsHead] = headCells;
    if (
      matchHead === undefined ||
      hitsHead === undefined ||
      actionsHead === undefined
    ) {
      throw new Error('fewer than six columns');
    }
    await expect(box(matchHead).width, 'the Match column').toBeCloseTo(
      MATCH_WIDTH,
      1,
    );
    await expectTextAtRight(hitsHead);
    await expect(box(actionsHead).width, 'the buttons column').toBeCloseTo(
      ACTIONS_WIDTH,
      1,
    );
    await expect(
      within(table).getAllByRole('columnheader'),
      'a header cell for each named column alone',
    ).toHaveLength(HEADERS.length);

    const rows = rowsOf(table);
    for (const [index, sample] of SHOWN_SAMPLES.entries()) {
      const [, pattern, , category, colour] = sample;
      const row = rows[index];
      if (row === undefined) {
        throw new Error(`no row ${pattern}`);
      }
      await expectSwatchAndName(row.category, category, colour);
      await expectTextAtRight(row.hits);

      const { edit, remove } = await findButtons(row.row);
      await expect(
        box(remove).right,
        `${pattern}: buttons at the right`,
      ).toBeCloseTo(box(await findActions(row.row)).right - CELL_PADDING, 1);
      await expect(
        box(remove).left - box(edit).right,
        `${pattern}: between the buttons`,
      ).toBeCloseTo(ACTIONS_GAP, 1);
    }
  },
};

// Every row has a ghost sm pencil Button "Edit rule" and a ghost sm trash
// Button "Delete rule", both enabled. On the Built-in rule the second is
// disabled and says why, and *Edit rule* stays enabled.
export const RowButtons: Story = {
  play: async ({ canvasElement }) => {
    const rows = rowsOf(await findTable(canvasElement));
    await expect(rows, 'the samples').toHaveLength(SHOWN_SAMPLES.length);
    for (const { row, pattern } of rows) {
      const [name = ''] = readTexts(pattern);
      const isBuiltIn = name === BUILT_IN_PATTERN;
      const { edit, remove } = await findButtons(row);
      await expect(edit, `${name}: Edit rule`).toHaveAccessibleName(EDIT_RULE);
      await expect(edit, `${name}: Edit rule`).toHaveAttribute(
        'title',
        EDIT_RULE,
      );
      await expect(edit, `${name}: Edit rule`).toBeEnabled();
      await expect(
        edit.isEqualNode(findReference(canvasElement, 'edit-reference')),
        `${name}: a ghost sm pencil Button`,
      ).toBe(true);

      await expect(remove, `${name}: Delete rule`).toHaveAttribute(
        'title',
        isBuiltIn ? CANNOT_BE_DELETED : DELETE_RULE,
      );
      if (isBuiltIn) {
        await expect(remove, `${name}: Delete rule`).toBeDisabled();
      } else {
        await expect(remove, `${name}: Delete rule`).toBeEnabled();
      }
      await expect(
        remove.isEqualNode(
          findReference(
            canvasElement,
            isBuiltIn ? 'no-delete-reference' : 'delete-reference',
          ),
        ),
        `${name}: a ghost sm trash Button`,
      ).toBe(true);
    }
  },
};

// The Built-in rule carries the outline Tag "Built-in" 6 px after its pattern
// and centred on it. Every other row has its pattern alone.
export const BuiltInRule: Story = {
  play: async ({ canvasElement }) => {
    const rows = rowsOf(await findTable(canvasElement));
    await expect(
      rows.map((row) => readTexts(row.pattern)),
      'the Tag on the Built-in rule alone',
    ).toEqual(
      SHOWN_SAMPLES.map(([, pattern]) =>
        pattern === BUILT_IN_PATTERN ? [pattern, BUILT_IN] : [pattern],
      ),
    );

    const [builtIn] = rows;
    if (builtIn === undefined) {
      throw new Error('no row');
    }
    const { patternText, tag } = await findPatternAndTag(
      builtIn.pattern,
      BUILT_IN_PATTERN,
    );
    await expect(
      tag.isEqualNode(findReference(canvasElement, 'built-in-reference')),
      'an outline Tag',
    ).toBe(true);
    await expect(
      box(tag).left - textBox(patternText).right,
      'pattern to Built-in',
    ).toBeCloseTo(TAG_GAP, 1);
    await expect(
      Math.abs(middleY(box(tag)) - middleY(textBox(patternText))),
      'the Tag centred on the pattern',
    ).toBeLessThan(1);
  },
};

// In a narrow card the Tag "Built-in" stands below a long pattern, at the left
// like it and 6 px under it.
export const BuiltInRuleInANarrowCard: Story = {
  beforeEach: async () => {
    bridge = installFakeCategories(SAMPLE_CATEGORIES, { rules: LONG_BUILT_IN });
    await setViewport(NARROW.width, NARROW.height);
  },
  play: async ({ canvasElement }) => {
    const { pattern } = firstRowOf(await findTable(canvasElement));
    const { patternText, tag } = await findPatternAndTag(pattern, LONG_PATTERN);
    await expect(
      box(tag).top - box(patternText).bottom,
      'the Tag below the pattern',
    ).toBeCloseTo(TAG_GAP, 1);
    for (const [name, element] of [
      ['pattern', patternText],
      ['Tag', tag],
    ] as const) {
      await expect(box(element).left, `the ${name} at the left`).toBeCloseTo(
        box(pattern).left + CELL_PADDING,
        1,
      );
    }
  },
};

// Beside the Tag "Built-in" the patterns still stand in figures of one width,
// so the Tags after 1111 and 8888 stand in one line.
export const BuiltInFigures: Story = {
  beforeEach: () => {
    bridge = installFakeCategories(SAMPLE_CATEGORIES, {
      rules: BUILT_IN_FIGURES,
    });
  },
  play: async ({ canvasElement }) => {
    const [ones, eights] = rowsOf(await findTable(canvasElement));
    if (ones === undefined || eights === undefined) {
      throw new Error('fewer than two rows');
    }
    const onesTag = await findPatternAndTag(ones.pattern, '1111');
    const eightsTag = await findPatternAndTag(eights.pattern, '8888');
    await expect(box(onesTag.tag).left, 'tabular figures').toBeCloseTo(
      box(eightsTag.tag).left,
      1,
    );
  },
};

// Hits over 999 read "1.234". The hits and the patterns stand in figures of
// one width, so 1111 is as wide as 8888; the rules stay in the order of the
// list.
export const LargeHits: Story = {
  beforeEach: () => {
    bridge = installFakeCategories(SAMPLE_CATEGORIES, { rules: LARGE_HITS });
  },
  play: async ({ canvasElement }) => {
    const rows = rowsOf(await findTable(canvasElement));
    await expect(
      rows.map((row) => [row.pattern.textContent, row.hits.textContent]),
      'patterns and hits in order',
    ).toEqual([
      ['invented bakery', '1.234'],
      ['1111', '1.111'],
      ['8888', '8.888'],
    ]);

    const [, ones, eights] = rows;
    if (ones === undefined || eights === undefined) {
      throw new Error('fewer than three rows');
    }
    for (const column of ['pattern', 'hits'] as const) {
      await expect(
        textBox(ones[column]).width,
        `${column}: tabular figures`,
      ).toBeCloseTo(textBox(eights[column]).width, 1);
    }
  },
};

// One rule alone under "1 rule · one list", with 0 hits, and every text the
// list shows.
export const OneRule: Story = {
  beforeEach: () => {
    bridge = installFakeCategories(SAMPLE_CATEGORIES, { rules: ONE_RULE });
  },
  play: async ({ canvasElement }) => {
    const table = await findTable(canvasElement);
    await expect(rowsOf(table), 'one row').toHaveLength(1);
    await expect(readTexts(theHolder(canvasElement)), 'every text').toEqual([
      KICKER,
      '1 rule · one list',
      ...FILTERS,
      LINE,
      ...HEADERS,
      'Exact',
      'invented bakery',
      'Merchant',
      GROCERIES,
      '0',
    ]);
  },
};

// No rule: "0 rules · one list" and the line above the table's head alone.
export const NoRules: Story = {
  beforeEach: () => {
    bridge = installFakeCategories(SAMPLE_CATEGORIES, { rules: [] });
  },
  play: async ({ canvasElement }) => {
    await waitFor(async () => {
      await expect(
        (bridge?.requests ?? []).map((request) => request.channel),
        'the rules asked for',
      ).toContain('rules:list');
    });
    await waitTwoFrames();

    const holder = theHolder(canvasElement);
    const table = within(holder).getByRole('table');
    await expect(within(table).getAllByRole('row'), 'the head').toHaveLength(1);
    await expect(readTexts(holder), 'every text').toEqual([
      KICKER,
      '0 rules · one list',
      ...FILTERS,
      LINE,
      ...HEADERS,
    ]);
    for (const cell of headCellsOf(table)) {
      await expect(cell, `header ${cell.textContent}`).toBeVisible();
    }
  },
};

// A rule whose category the list does not hold reads "None" after a
// transparent swatch that keeps its place; the rule after it has its category.
export const UnknownCategory: Story = {
  beforeEach: () => {
    bridge = installFakeCategories(SAMPLE_CATEGORIES, {
      rules: UNKNOWN_CATEGORY,
    });
  },
  play: async ({ canvasElement }) => {
    const rows = rowsOf(await findTable(canvasElement));
    await expect(
      rows.map((row) => [row.pattern.textContent, row.category.textContent]),
      'patterns and categories in order',
    ).toEqual([
      ['invented kiosk', NO_CATEGORY],
      ['invented bakery', GROCERIES],
    ]);

    const [unknown] = rows;
    if (unknown === undefined) {
      throw new Error('no row');
    }
    await expectSwatchAndName(unknown.category, NO_CATEGORY, TRANSPARENT);
    await expectRestingColour(unknown.category, NO_CATEGORY, INK);
  },
};

// The empty search between the Card's title and the line: an sm Input with the
// search icon and its placeholder. It takes the row the filter leaves it, from
// the Card's padding at the left to --space-3 before the filter, which ends at
// the padding at the right.
export const EmptySearch: Story = {
  play: async ({ canvasElement }) => {
    await findTable(canvasElement);
    const holder = theHolder(canvasElement);
    const input = (await findSearch(canvasElement)).parentElement;
    const card = holder.firstElementChild;
    const header = card?.firstElementChild;
    if (input === null || card === null || !header) {
      throw new Error('no input, card or header');
    }
    await expect(
      input.isEqualNode(findReference(canvasElement, 'search-reference')),
      'an empty sm Input with the icon and the placeholder',
    ).toBe(true);

    await expect(box(input).left, 'at the left').toBeCloseTo(
      box(card).left + CARD_INSET,
      1,
    );
    const filter = await findFilter(canvasElement);
    await expect(
      box(filter).left - box(input).right,
      'the search to the filter',
    ).toBeCloseTo(SPACE_3, 1);
    await expect(box(filter).right, 'the filter at the right').toBeCloseTo(
      box(card).right - CARD_INSET,
      1,
    );
    await expect(
      box(input).top - box(header).bottom,
      'the title to the search',
    ).toBeCloseTo(SPACE_3, 1);
    await expect(
      box(within(holder).getByText(LINE)).top - box(input).bottom,
      'the search to the line',
    ).toBeCloseTo(SPACE_3, 1);
  },
};

// A query found in patterns alone, at their start and inside them: the one of
// the built-in rule and the one stored in capitals too.
export const SearchByPattern: Story = {
  play: async ({ canvasElement }) => {
    const table = await searchFor(canvasElement, 'ar');
    await expectFound(canvasElement, table, [
      BUILT_IN_PATTERN,
      'rewe markt',
      'ARAL',
      'kickstarter',
    ]);
  },
};

// A query found in a category's name alone, Transport: the rules of that
// category.
export const SearchByCategory: Story = {
  play: async ({ canvasElement }) => {
    const table = await searchFor(canvasElement, 'port');
    await expectFound(canvasElement, table, ['DB VERTRIEB', 'ARAL']);
  },
};

// A query in capitals with spaces around it, found in the category's name Pets
// and in the pattern petprotect.
export const SearchInAnotherCase: Story = {
  play: async ({ canvasElement }) => {
    const table = await searchFor(canvasElement, '  PET ');
    await expectFound(canvasElement, table, ['zooplus', 'petprotect']);
  },
};

// A query no rule has: under the table's head the muted 14 px line, --space-3
// below it at the left, with the query's capitals and spaces kept. The title
// goes on counting the 13 samples.
export const SearchWithoutMatch: Story = {
  play: async ({ canvasElement }) => {
    const query = '  Invented Bistro ';
    const table = await searchFor(canvasElement, query);
    const line = await expectNoneFound(canvasElement, table, query);
    await expect(getComputedStyle(line).fontSize, 'line size').toBe(
      NO_MATCH_SIZE,
    );
    await expect(line.matches(':hover'), 'line hovered').toBe(false);
    await expect(getComputedStyle(line).color, 'line colour').toBe(
      readComputedColour(TEXT_MUTED),
    );
    await expect(
      box(line).top - box(table).bottom,
      'the table to the line',
    ).toBeCloseTo(SPACE_3, 1);
    await expect(box(line).left, 'the line at the left').toBeCloseTo(
      box(table).left,
      1,
    );
    await expect(
      within(theHolder(canvasElement)).getByText(TITLE),
      'the title',
    ).toBeVisible();
  },
};

// A query of spaces alone is no query: every rule, and no line.
export const SearchForSpaces: Story = {
  play: async ({ canvasElement }) => {
    const table = await searchFor(canvasElement, '   ');
    await expectFound(
      canvasElement,
      table,
      SHOWN_SAMPLES.map(([, pattern]) => pattern),
    );
  },
};

// With no rule, as in a fresh app, a query of spaces alone is still no query:
// the head alone, and no line.
export const SearchForSpacesWithoutRules: Story = {
  beforeEach: () => {
    bridge = installFakeCategories(SAMPLE_CATEGORIES, { rules: [] });
  },
  play: async ({ canvasElement }) => {
    await waitFor(async () => {
      await expect(
        (bridge?.requests ?? []).map((request) => request.channel),
        'the rules asked for',
      ).toContain('rules:list');
    });
    await waitTwoFrames();

    const query = '   ';
    const field = await findSearch(canvasElement);
    await userEvent.type(field, query, { pointerEventsCheck: 0 });
    await expect(field, 'the query as typed').toHaveValue(query);

    const holder = within(theHolder(canvasElement));
    await expect(
      within(holder.getByRole('table')).getAllByRole('row'),
      'the head',
    ).toHaveLength(1);
    await expect(holder.queryByText(NO_MATCH), 'no line').toBeNull();
  },
};

// The word "None" of a category the list does not hold is no category's name:
// the search does not find its rule by it.
export const SearchForNone: Story = {
  beforeEach: () => {
    bridge = installFakeCategories(SAMPLE_CATEGORIES, {
      rules: UNKNOWN_CATEGORY,
    });
  },
  play: async ({ canvasElement }) => {
    const query = 'none';
    const table = await searchFor(canvasElement, query);
    await expectNoneFound(canvasElement, table, query);
  },
};

// The filter at first: an sm Segmented with "All", "Exact" and "Contains" in
// order, "All" selected, over every rule. It and the search are centred on one
// line.
export const FilterAtFirst: Story = {
  play: async ({ canvasElement }) => {
    const table = await findTable(canvasElement);
    const filter = await findFilter(canvasElement);
    await expect(readTexts(filter), 'the options in order').toEqual(FILTERS);
    await expect(selectedIn(filter), 'the option selected').toEqual(['All']);
    await expect(
      filter.isEqualNode(findReference(canvasElement, 'filter-reference')),
      'an sm Segmented on "All"',
    ).toBe(true);
    await expectFound(canvasElement, table, patternsOf('Exact', 'Contains'));

    const input = await findSearchInput(canvasElement);
    await expect(
      middleY(box(filter)),
      'the filter centred on the search',
    ).toBeCloseTo(middleY(box(input)), 1);
  },
};

// "Exact" shows the rules with that match alone.
export const FilterExact: Story = {
  play: async ({ canvasElement }) => {
    const table = await findTable(canvasElement);
    await chooseFilter(canvasElement, 'Exact');
    await expectFound(canvasElement, table, patternsOf('Exact'));
  },
};

// "Contains" shows the rules with that match alone, the built-in one included.
export const FilterContains: Story = {
  play: async ({ canvasElement }) => {
    const table = await findTable(canvasElement);
    await chooseFilter(canvasElement, 'Contains');
    await expectFound(canvasElement, table, patternsOf('Contains'));
  },
};

// Back on "All", every rule is there again.
export const FilterBackToAll: Story = {
  play: async ({ canvasElement }) => {
    const table = await findTable(canvasElement);
    await chooseFilter(canvasElement, 'Exact');
    await expectFound(canvasElement, table, patternsOf('Exact'));
    await chooseFilter(canvasElement, 'All');
    await expectFound(canvasElement, table, patternsOf('Exact', 'Contains'));
  },
};

// The filter and the search narrow the list together, whichever comes first.
// "groc" finds a category's name, "ar" patterns; each finds rules of both
// matches.
export const FilterAndSearch: Story = {
  play: async ({ canvasElement }) => {
    const table = await searchFor(canvasElement, 'groc');
    await expectFound(canvasElement, table, ['rewe markt', 'LIDL']);
    await chooseFilter(canvasElement, 'Exact');
    await expectFound(canvasElement, table, ['rewe markt']);

    const field = await findSearch(canvasElement);
    await userEvent.clear(field);
    await userEvent.type(field, 'ar', { pointerEventsCheck: 0 });
    await expectFound(canvasElement, table, ['rewe markt', 'kickstarter']);
    await chooseFilter(canvasElement, 'Contains');
    await expectFound(canvasElement, table, [BUILT_IN_PATTERN, 'ARAL']);
  },
};

// A query that finds rules, none of them with the filter's match: the head and
// the line with the query. With the other match they are there and the line is
// gone.
export const FilterAndSearchWithoutMatch: Story = {
  play: async ({ canvasElement }) => {
    const query = 'port';
    const table = await searchFor(canvasElement, query);
    await chooseFilter(canvasElement, 'Exact');
    await expectNoneFound(canvasElement, table, query);
    await expect(
      within(theHolder(canvasElement)).getByText(TITLE),
      'the title',
    ).toBeVisible();

    await chooseFilter(canvasElement, 'Contains');
    await expectFound(canvasElement, table, ['DB VERTRIEB', 'ARAL']);
  },
};

// A filter no rule has, with the search left empty: the head alone, no line,
// and the title still counts all rules.
export const FilterWithoutRow: Story = {
  beforeEach: () => {
    bridge = installFakeCategories(SAMPLE_CATEGORIES, { rules: CONTAINS_ONLY });
  },
  play: async ({ canvasElement }) => {
    const table = await findTable(canvasElement);
    await chooseFilter(canvasElement, 'Exact');
    await expect(await findSearch(canvasElement), 'no query').toHaveValue('');
    await expectHeadWithoutLine(canvasElement, table);
  },
};

// The same with a query of spaces alone, which is no query either.
export const FilterWithoutRowForSpaces: Story = {
  beforeEach: () => {
    bridge = installFakeCategories(SAMPLE_CATEGORIES, { rules: CONTAINS_ONLY });
  },
  play: async ({ canvasElement }) => {
    const table = await searchFor(canvasElement, '   ');
    await chooseFilter(canvasElement, 'Exact');
    await expectHeadWithoutLine(canvasElement, table);
  },
};

// The card narrows until the search has its 200 px and no more: the filter
// still stands beside it. One pixel less and the filter wraps below, --space-3
// under the search and at the left, and the search takes the whole row.
export const FilterInANarrowCard: Story = {
  play: async ({ canvasElement }) => {
    await findTable(canvasElement);
    const holder = theHolder(canvasElement);
    const filter = await findFilter(canvasElement);
    const input = await findSearchInput(canvasElement);
    const narrowest =
      2 * CARD_INSET + SEARCH_MIN_WIDTH + SPACE_3 + box(filter).width;

    holder.style.width = `${String(narrowest + 0.5)}px`;
    await expect(box(input).width, 'the search at its least').toBeCloseTo(
      SEARCH_MIN_WIDTH + 0.5,
      1,
    );
    await expect(
      box(filter).left - box(input).right,
      'the search to the filter beside it',
    ).toBeCloseTo(SPACE_3, 1);
    await expect(box(filter).top, 'the filter on the line').toBeCloseTo(
      box(input).top,
      1,
    );

    holder.style.width = `${String(narrowest - 0.5)}px`;
    await expect(
      box(filter).top - box(input).bottom,
      'the search to the filter below it',
    ).toBeCloseTo(SPACE_3, 1);
    await expect(box(filter).left, 'the filter at the left').toBeCloseTo(
      box(holder).left + CARD_INSET,
      1,
    );
    await expect(box(input).width, 'the search on the whole row').toBeCloseTo(
      box(holder).width - 2 * CARD_INSET,
      1,
    );
  },
};

// While the rules are pending the list renders nothing, though the categories
// are ready. The card comes with the rules.
export const RulesLoading: Story = {
  beforeEach: () => {
    bridge = installFakeCategories(SAMPLE_CATEGORIES, {
      rules: SAMPLE_RULES,
      pending: ['rules:list'],
    });
  },
  play: async ({ canvasElement }) => {
    await expectNothing(canvasElement);

    bridge?.release('rules:list');
    await expect(await findTable(canvasElement)).toBeVisible();
  },
};

// While the categories are pending the list renders nothing, though the rules
// are ready. The card comes with the categories.
export const CategoriesLoading: Story = {
  beforeEach: () => {
    bridge = installFakeCategories(SAMPLE_CATEGORIES, {
      rules: SAMPLE_RULES,
      pending: ['categories:list'],
    });
  },
  play: async ({ canvasElement }) => {
    await expectNothing(canvasElement);

    bridge?.release('categories:list');
    await expect(await findTable(canvasElement)).toBeVisible();
  },
};

// Only the rules fail: the list shows its error alone, and CategoryList beside
// it shows its table.
export const RulesFailed: Story = {
  render: renderBesideCategories,
  beforeEach: () => {
    bridge = installFakeCategories(SAMPLE_CATEGORIES, {
      rules: SAMPLE_RULES,
      failing: ['rules:list'],
    });
  },
  play: async ({ canvasElement }) => {
    await expectErrorAlone(canvasElement);

    const categoryList = within(
      within(canvasElement).getByTestId('category-list'),
    );
    await expect(await categoryList.findByText(GROCERIES)).toBeVisible();
    await expect(categoryList.getByRole('table')).toBeVisible();
    await expect(
      categoryList.queryByRole('alert'),
      'no error of its own',
    ).toBeNull();
  },
};

// Only the categories fail: the list shows the same error alone, though the
// rules are ready.
export const CategoriesFailed: Story = {
  beforeEach: () => {
    bridge = installFakeCategories(SAMPLE_CATEGORIES, {
      rules: SAMPLE_RULES,
      failing: ['categories:list'],
    });
  },
  play: async ({ canvasElement }) => {
    await expectErrorAlone(canvasElement);
  },
};

// The rules fail while the categories still load: the error does not wait for
// them.
export const RulesFailedCategoriesLoading: Story = {
  beforeEach: () => {
    bridge = installFakeCategories(SAMPLE_CATEGORIES, {
      rules: SAMPLE_RULES,
      failing: ['rules:list'],
      pending: ['categories:list'],
    });
  },
  play: async ({ canvasElement }) => {
    await expectErrorAlone(canvasElement);
  },
};

// The categories fail while the rules still load: the error does not wait for
// them either.
export const CategoriesFailedRulesLoading: Story = {
  beforeEach: () => {
    bridge = installFakeCategories(SAMPLE_CATEGORIES, {
      rules: SAMPLE_RULES,
      failing: ['categories:list'],
      pending: ['rules:list'],
    });
  },
  play: async ({ canvasElement }) => {
    await expectErrorAlone(canvasElement);
  },
};

// Edit rule on a row opens the form filled with that rule, and on another row,
// once the first form is cancelled, with the other.
export const OpeningTheForm: Story = {
  render: renderEditable,
  play: async ({ canvasElement }) => {
    const first = await openEdit(canvasElement, LIEFERANDO);
    await expectFilledWith(first, LIEFERANDO);
    await press(first, CANCEL);
    await expectNoForm(canvasElement);

    const second = await openEdit(canvasElement, STADTWERKE);
    await expectFilledWith(second, STADTWERKE);
  },
};

// The Built-in rule can be edited like any other: Edit rule opens the form
// filled with it, its field "Merchant + purpose" included.
export const OpeningTheFormOfTheBuiltInRule: Story = {
  render: renderEditable,
  play: async ({ canvasElement }) => {
    const form = await openEdit(canvasElement, BUILT_IN_PATTERN);
    await expectFilledWith(form, BUILT_IN_PATTERN);
  },
};

// Save rule closes the form, and the row shows the new match, pattern, field
// and category in its place, the rest of the table and the title as they were.
export const SavingARule: Story = {
  render: renderEditable,
  play: async ({ canvasElement }) => {
    const before = copyRows(await findTable(canvasElement));

    const form = await openEdit(canvasElement, DB_VERTRIEB);
    await fillEdited(form);
    await press(form, SAVE_RULE);

    await expectNoForm(canvasElement);
    await expectEditedInPlace(
      await findTable(canvasElement),
      before,
      placeOf(DB_VERTRIEB),
    );
    await expect(
      within(theHolder(canvasElement)).getByText(TITLE),
      'the title as it was',
    ).toBeVisible();
  },
};

// A rule saved on another category moves from the one's count to the other's in
// the CategoryList beside the list; every other count stays.
export const ChangingTheCategoryOfARule: Story = {
  render: renderEditable,
  play: async ({ canvasElement }) => {
    await findTable(canvasElement);
    const before = readRuleCounts(canvasElement);
    await expect(before, 'the counts before').toEqual(
      expect.arrayContaining([
        [GROCERIES, '2'],
        [SHOPPING, '1'],
      ]),
    );

    const form = await openEdit(canvasElement, LIDL);
    await choose(form, CATEGORY_LABEL, SHOPPING);
    await press(form, SAVE_RULE);

    await expectNoForm(canvasElement);
    await expect(
      readRuleCounts(canvasElement),
      'one fewer on Groceries, one more on Shopping',
    ).toEqual(
      before.map(([name, count]) => {
        if (name === GROCERIES) {
          return [name, '1'];
        }
        return [name, name === SHOPPING ? '2' : count];
      }),
    );
  },
};

// While a save is pending the list shows the rule as it was: every row, the
// title and the counts of CategoryList. The row changes once the save is stored.
export const ListUnchangedWhileSaving: Story = {
  render: renderEditable,
  beforeEach: () => {
    bridge = installFakeCategories(SAMPLE_CATEGORIES, {
      rules: SAMPLE_RULES,
      pending: ['rules:update'],
    });
  },
  play: async ({ canvasElement }) => {
    const before = await copyShown(canvasElement);

    const form = await openEdit(canvasElement, DB_VERTRIEB);
    await fillEdited(form);
    await press(form, SAVE_RULE);
    await waitFor(async () => {
      await expect(countRequests('rules:update'), 'the save sent').toBe(1);
    });
    await waitTwoFrames();
    await expectUnchanged(canvasElement, before, 'while the save is pending');

    bridge?.release('rules:update');
    await expectNoForm(canvasElement);
    await expectEditedInPlace(
      await findTable(canvasElement),
      before.rows,
      placeOf(DB_VERTRIEB),
    );
  },
};

// Cancel closes the form and stores nothing: the table and the title are as
// they were, though every field was changed.
export const CancellingTheForm: Story = {
  render: renderEditable,
  play: async ({ canvasElement }) => {
    const before = copyRows(await findTable(canvasElement));

    const form = await openEdit(canvasElement, DB_VERTRIEB);
    await fillEdited(form);
    await press(form, CANCEL);

    await expectNoForm(canvasElement);
    await waitTwoFrames();
    await expect(countRequests('rules:update'), 'no rules:update').toBe(0);
    const rows = rowsOf(await findTable(canvasElement));
    await expect(rows, 'as many rows').toHaveLength(before.length);
    for (const [index, copy] of before.entries()) {
      await expect(
        rows[index]?.row.isEqualNode(copy),
        `row ${String(index)} as it was`,
      ).toBe(true);
    }
    await expect(
      within(theHolder(canvasElement)).getByText(TITLE),
      'the title as it was',
    ).toBeVisible();
  },
};

// A form cancelled while its save is pending is gone for good: the save, once
// finished, changes its row and leaves the form of another rule open with what
// was typed in it.
export const LateSaveKeepsTheNextForm: Story = {
  render: renderEditable,
  beforeEach: () => {
    bridge = installFakeCategories(SAMPLE_CATEGORIES, {
      rules: SAMPLE_RULES,
      pending: ['rules:update'],
    });
  },
  play: async ({ canvasElement }) => {
    const saved = await openEdit(canvasElement, DB_VERTRIEB);
    await fillEdited(saved);
    await press(saved, SAVE_RULE);
    await waitFor(async () => {
      await expect(countRequests('rules:update'), 'the save sent').toBe(1);
    });
    await press(saved, CANCEL);
    await expectNoForm(canvasElement);

    const next = await openEdit(canvasElement, AMAZON);
    const pattern = await typePattern(next, LATER_PATTERN);
    bridge?.release('rules:update');
    // A save reads the categories again last, and only then is it finished.
    await waitFor(async () => {
      await expect(countRequests('categories:list'), 'read again').toBe(2);
    });
    await waitTwoFrames();

    await expect(
      rowsOf(await findTable(canvasElement)).map(
        (row) => readTexts(row.pattern)[0],
      ),
      'the late save in the table',
    ).toContain(EDITED[1]);
    await expect(next, 'the next form still open').toBeInTheDocument();
    await expect(pattern, 'the typed pattern').toHaveValue(LATER_PATTERN);
  },
};

// Delete rule deletes the rule of its own row at once, without a question: the
// row goes, the title and the count of its category fall by one, and nothing
// else changes. No snackbar shows.
export const DeletingARule: Story = {
  render: renderDeletable,
  play: async ({ canvasElement }) => {
    const before = await copyShown(canvasElement);
    await expect(before.counts, 'the counts before').toContainEqual([
      TRANSPORT,
      '2',
    ]);

    await pressDelete(canvasElement, DB_VERTRIEB);
    await expect(
      within(canvasElement).queryByRole('dialog'),
      'no question',
    ).toBeNull();

    await expectDeleted(canvasElement, before, [DB_VERTRIEB]);
    await expect(deletesSent(), 'one delete').toEqual([DELETE_DB_VERTRIEB]);
    await expect(
      within(canvasElement).queryByRole('dialog'),
      'no dialog afterwards',
    ).toBeNull();
    await expect(
      readTexts(findNotifications(canvasElement)),
      'no snackbar',
    ).toEqual([]);
  },
};

// While a delete is pending nothing on screen changes, and a second press of
// Delete rule on its row does nothing. The rule goes once the delete is stored.
export const SecondDeletePressWhilePending: Story = {
  render: renderDeletable,
  beforeEach: () => {
    bridge = installFakeCategories(SAMPLE_CATEGORIES, {
      rules: SAMPLE_RULES,
      pending: ['rules:delete'],
    });
  },
  play: async ({ canvasElement }) => {
    const before = await copyShown(canvasElement);

    await pressDelete(canvasElement, DB_VERTRIEB);
    await waitForDeletes([DELETE_DB_VERTRIEB]);
    await waitTwoFrames();
    await expectUnchanged(canvasElement, before, 'after the first press');

    await pressDelete(canvasElement, DB_VERTRIEB);
    await waitTwoFrames();
    await expect(deletesSent(), 'no second request').toEqual([
      DELETE_DB_VERTRIEB,
    ]);
    await expectUnchanged(canvasElement, before, 'after the second press');

    bridge?.release('rules:delete');
    await expectDeleted(canvasElement, before, [DB_VERTRIEB]);
    await expect(deletesSent(), 'still one request').toEqual([
      DELETE_DB_VERTRIEB,
    ]);
  },
};

// A pending delete blocks its own row only: another rule's delete is sent
// beside it, a further press on either row is not, and both rules go once both
// deletes are stored.
export const TwoDeletesAtOnce: Story = {
  render: renderDeletable,
  beforeEach: () => {
    bridge = installFakeCategories(SAMPLE_CATEGORIES, {
      rules: SAMPLE_RULES,
      pending: ['rules:delete'],
    });
  },
  play: async ({ canvasElement }) => {
    const before = await copyShown(canvasElement);

    await pressDelete(canvasElement, DB_VERTRIEB);
    await waitForDeletes([DELETE_DB_VERTRIEB]);
    await pressDelete(canvasElement, LIDL);
    await waitForDeletes([DELETE_DB_VERTRIEB, DELETE_LIDL]);

    await pressDelete(canvasElement, DB_VERTRIEB);
    await pressDelete(canvasElement, LIDL);
    await waitTwoFrames();
    await expect(deletesSent(), 'one request for each').toEqual([
      DELETE_DB_VERTRIEB,
      DELETE_LIDL,
    ]);
    await expectUnchanged(canvasElement, before, 'while both are pending');

    bridge?.release('rules:delete');
    await expectDeleted(canvasElement, before, [DB_VERTRIEB, LIDL]);
  },
};

// A press on the Built-in rule's disabled button sends nothing, while the same
// press on another row sends that row's delete.
export const BuiltInRuleIsNotDeleted: Story = {
  render: renderDeletable,
  play: async ({ canvasElement }) => {
    const before = await copyShown(canvasElement);

    await pressDelete(canvasElement, BUILT_IN_PATTERN);
    await waitTwoFrames();
    await expect(deletesSent(), 'nothing sent').toEqual([]);
    await expectUnchanged(canvasElement, before, 'after the press');

    await pressDelete(canvasElement, DB_VERTRIEB);
    await expectDeleted(canvasElement, before, [DB_VERTRIEB]);
    await expect(deletesSent(), 'the other row alone').toEqual([
      DELETE_DB_VERTRIEB,
    ]);
  },
};

// A rejected delete keeps the rule in both lists and shows the error snackbar
// in the Notifications region: tone error, "Couldn't delete the rule" and the
// close button only.
export const RejectedDelete: Story = {
  render: renderDeletable,
  beforeEach: () => {
    bridge = installFakeCategories(SAMPLE_CATEGORIES, {
      rules: SAMPLE_RULES,
      failing: ['rules:delete'],
    });
  },
  play: async ({ canvasElement }) => {
    const before = await copyShown(canvasElement);

    await pressDelete(canvasElement, DB_VERTRIEB);

    await waitForSnackbars(canvasElement, [DELETE_ERROR]);
    await expect(
      findNotifications(canvasElement).isEqualNode(
        findReference(canvasElement, 'delete-error'),
      ),
      'the error snackbar, its title and a close button only',
    ).toBe(true);
    await expect(deletesSent(), 'one delete').toEqual([DELETE_DB_VERTRIEB]);
    await expectUnchanged(canvasElement, before, 'after the rejection');
  },
};

// A rejected delete, then a successful one on the same row: the error takes the
// place of an earlier one under its key, the success removes the row and the
// error, and the other snackbars stay.
export const DeleteAfterRejectedDelete: Story = {
  render: renderDeletable,
  beforeEach: () => {
    bridge = installFakeCategories(SAMPLE_CATEGORIES, {
      rules: SAMPLE_RULES,
      failing: ['rules:delete'],
    });
  },
  play: async ({ canvasElement }) => {
    const before = await copyShown(canvasElement);
    await userEvent.click(
      within(canvasElement).getByRole('button', { name: SHOW_OTHERS }),
    );
    await waitForSnackbars(canvasElement, [
      OTHER_TITLE,
      OTHER_KEYED_TITLE,
      EARLIER_TITLE,
    ]);
    await pressDelete(canvasElement, DB_VERTRIEB);
    await waitForSnackbars(canvasElement, [
      OTHER_TITLE,
      OTHER_KEYED_TITLE,
      DELETE_ERROR,
    ]);
    await expectUnchanged(canvasElement, before, 'after the rejection');

    // The next delete succeeds.
    bridge = installFakeCategories(SAMPLE_CATEGORIES, { rules: SAMPLE_RULES });
    await pressDelete(canvasElement, DB_VERTRIEB);

    await expectDeleted(canvasElement, before, [DB_VERTRIEB]);
    await waitForSnackbars(canvasElement, [OTHER_TITLE, OTHER_KEYED_TITLE]);
    await expect(deletesSent(), 'one successful delete').toEqual([
      DELETE_DB_VERTRIEB,
    ]);
  },
};

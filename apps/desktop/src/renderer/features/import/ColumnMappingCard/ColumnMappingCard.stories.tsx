import { useState, type ComponentProps } from 'react';
import type { ColumnMapping } from '@dashcash/domain/import/columnMapping/columnMapping';
import type { Meta, StoryObj } from '@storybook/react-vite';
import styled from 'styled-components';
import { expect, fn, userEvent, within } from 'storybook/test';
import { Card } from '../../../components/Card/Card.tsx';
import { Button } from '../../../primitives/Button/Button.tsx';
import { chooseOption } from '../../../test-support/chooseOption/chooseOption.ts';
import { expectRestingColour } from '../../../test-support/expectRestingColour/expectRestingColour.ts';
import { SAMPLE_PREVIEW } from '../../../test-support/fakeImport/fakeImport.ts';
import { findReference } from '../../../test-support/findReference/findReference.ts';
import { readComputedColour } from '../../../test-support/readComputedColour/readComputedColour.ts';
import { readHoveredStyle } from '../../../test-support/readHoveredStyle/readHoveredStyle.ts';
import { readTextBox } from '../../../test-support/readTextBox/readTextBox.ts';
import { readTexts } from '../../../test-support/readTexts/readTexts.ts';
import { setViewport } from '../../../test-support/setViewport/setViewport.ts';
import { ColumnMappingCard } from './ColumnMappingCard.tsx';

// ImportWizard.dc.html, the table of the mapping, apart from the Theme.
// --color-text
const INK = '#e9f1fa';
// --sb-text-muted: a first value
const TEXT_MUTED = 'color-mix(in srgb, #e9f1fa 62%, transparent)';
// The base styles of the table: --color-divider under the header cells, the
// text colour at 8 % under a cell and at 4 % on a row under the pointer.
const DIVIDER = 'color-mix(in srgb, #e9f1fa 16%, transparent)';
const CELL_LINE = 'color-mix(in srgb, #e9f1fa 8%, transparent)';
const ROW_HOVER = 'color-mix(in srgb, #e9f1fa 4%, transparent)';
const TRANSPARENT = 'transparent';
const TABLE_SIZE = '14px';
const HEAD_SIZE = '11px';
const CELL_PADDING = 6.8;

const COLUMN_WIDTH = 280;
const SELECT_HEIGHT = 28;
// The Card's 1 px border and its padding lg, --space-6; the gap below its
// header, --space-3.
const CARD_INSET = 21.4;
const HEADER_GAP = 10.2;

// The folded row: at least --space-3 between its line and its button.
const LINE_SIZE = '14px';
const ROW_GAP = 10.2;

const WIDE = { width: 1160, height: 1000 };
const NARROW = { width: 400, height: 1000 };

const KICKER = 'Column mapping';
const TITLE = 'Map the columns once for this bank';
const KNOWN_BANK = 'Sparkasse CSV-CAMT V2';
const SAVED_TITLE = `Saved profile · ${KNOWN_BANK}`;
const LINE =
  'The saved profile is used. Mapping is only asked the first time per bank.';
const SHOW = 'Show mapping';
const HEADERS = ['DashCash field', 'CSV column', 'First row'];
const FIELDS = ['Date', 'Amount', 'Merchant', 'Purpose', 'Balance (optional)'];
const AMOUNT = 'Amount';
const NONE = '(none)';

// The sample's mapping: Buchungstag, Betrag, Beguenstigter/Zahlungspflichtiger,
// Verwendungszweck, Saldo.
const SAMPLE_MAPPING: ColumnMapping = {
  date: 0,
  amount: 2,
  merchant: 3,
  purpose: 4,
  balance: 5,
};

// The five rows that mapping gives, as they read.
const SAMPLE_ROWS = [
  ['Date', 'Buchungstag', '25.10.2026'],
  ['Amount', 'Betrag', '-6,80'],
  ['Merchant', 'Beguenstigter/Zahlungspflichtiger', 'Bäckerei Kamps'],
  ['Purpose', 'Verwendungszweck', 'Kartenzahlung'],
  ['Balance (optional)', 'Saldo', '1.529,60'],
];

// Postbank's Header row, and an invented first row below it.
const POSTBANK_COLUMNS = [
  'Buchungstag',
  'Wert',
  'Umsatzart',
  'Begünstigter / Auftraggeber',
  'Verwendungszweck',
  'IBAN / Kontonummer',
  'BIC',
  'Kundenreferenz',
  'Mandatsreferenz',
  'Gläubiger ID',
  'Fremde Gebühren',
  'Betrag',
  'Abweichender Empfänger',
  'Anzahl der Aufträge',
  'Anzahl der Schecks',
  'Soll',
  'Haben',
  'Währung',
];
const POSTBANK_FIRST_ROW = [
  '24.10.2026',
  '25.10.2026',
  'Kartenzahlung',
  'Buchladen Beispiel',
  'Einkauf Oktober',
  '',
  '',
  '',
  '',
  '',
  '',
  '-12,90',
  '',
  '1',
  '',
  '-12,90',
  '',
  'EUR',
];
const POSTBANK_MAPPING: ColumnMapping = {
  date: 0,
  amount: 11,
  merchant: 3,
  purpose: 4,
  balance: null,
};
const DEBIT_AND_CREDIT = ['Soll', 'Haben'];
const CURRENCY = 'Währung';
const CURRENCY_PLACE = '17';

// Two amounts of as many figures, which differ in width unless tabular.
const ONES = '1.111,11';
const EIGHTS = '8.888,88';

// An invented Header row with two columns without a name, one empty and one of
// spaces, between the others.
const NAMELESS_COLUMNS = [
  'Buchungstag',
  '',
  'Betrag',
  '   ',
  'Empfänger',
  'Verwendungszweck',
  'Saldo',
];
const NAMELESS_FIRST_ROW = [
  '24.10.2026',
  '',
  '-12,90',
  '',
  'Buchladen Beispiel',
  'Einkauf Oktober',
  '87,10',
];
const NAMELESS_MAPPING: ColumnMapping = {
  date: 0,
  amount: 2,
  merchant: 4,
  purpose: null,
  balance: null,
};

// An invented Header row with two columns of one name.
const TWIN = 'Text';
const TWIN_COLUMNS = ['Datum', TWIN, 'Betrag', TWIN];
const TWIN_FIRST_ROW = [
  '24.10.2026',
  'Buchladen Beispiel',
  '-12,90',
  'Einkauf Oktober',
];
const TWIN_MAPPING: ColumnMapping = {
  date: 0,
  amount: 2,
  merchant: 1,
  purpose: null,
  balance: null,
};

// The seven props, each required, and no other. Typecheck fails when one is
// missing, turns optional or changes its type, or when another is added.
type ColumnMappingCardProps = ComponentProps<typeof ColumnMappingCard>;
type ListedProps = {
  columns: string[];
  firstRow: string[];
  mapping: ColumnMapping;
  profileName: string | null;
  shown: boolean;
  onMapping: (mapping: ColumnMapping) => void;
  onShow: () => void;
};
type Exactly<Actual, Expected> = [Actual] extends [Expected]
  ? [Expected] extends [Actual]
    ? true
    : false
  : false;
const ONLY_THE_LISTED_PROPS: Exactly<
  keyof ColumnMappingCardProps,
  keyof ListedProps
> = true;
const THE_LISTED_TYPES: Exactly<ColumnMappingCardProps, ListedProps> = true;

// Holds the card out of the pointer's reach, for the resting colours: Chromium
// on Linux can apply :hover without pointer movement.
const Holder = styled.div`
  pointer-events: none;
`;

function theHolder(canvasElement: HTMLElement): HTMLElement {
  return within(canvasElement).getByTestId('holder');
}

function boxOf(element: Element): DOMRect {
  return element.getBoundingClientRect();
}

async function findTable(canvasElement: HTMLElement): Promise<HTMLElement> {
  const tables = within(theHolder(canvasElement)).queryAllByRole('table');
  await expect(tables, 'one table').toHaveLength(1);
  const [table] = tables;
  if (table === undefined) {
    throw new Error('no table');
  }
  return table;
}

type Row = {
  row: HTMLElement;
  field: HTMLElement;
  column: HTMLElement;
  firstValue: HTMLElement;
  select: HTMLSelectElement;
};

// The five rows below the header row, each with its three cells and the Select
// in the second.
async function findRows(canvasElement: HTMLElement): Promise<Row[]> {
  const table = await findTable(canvasElement);
  const [, ...rows] = within(table).getAllByRole('row');
  await expect(rows, 'the rows').toHaveLength(FIELDS.length);
  return rows.map((row) => {
    const cells = within(row).getAllByRole('cell');
    const [field, column, firstValue] = cells;
    if (
      field === undefined ||
      column === undefined ||
      firstValue === undefined ||
      cells.length > 3
    ) {
      throw new Error(`a row with ${String(cells.length)} cells, not three`);
    }
    const select = within(column).getByRole<HTMLSelectElement>('combobox');
    return { row, field, column, firstValue, select };
  });
}

// A row as it reads: its field, the column its Select shows and its first
// value.
function readRow({ field, select, firstValue }: Row): (string | null)[] {
  return [
    field.textContent,
    ...[...select.selectedOptions].map((option) => option.textContent),
    firstValue.textContent,
  ];
}

function optionNames(select: HTMLSelectElement): (string | null)[] {
  return [...select.options].map((option) => option.textContent);
}

// The cell's text starts at its left padding.
async function expectTextAtLeft(cell: HTMLElement): Promise<void> {
  await expect(
    readTextBox(cell).left - boxOf(cell).left,
    `${cell.textContent} at the left`,
  ).toBeCloseTo(CELL_PADDING, 1);
}

function selectOf(canvasElement: HTMLElement, field: string): HTMLElement {
  return within(theHolder(canvasElement)).getByRole('combobox', {
    name: field,
  });
}

// The row of one field, as it reads.
async function readRowOf(
  canvasElement: HTMLElement,
  field: string,
): Promise<(string | null)[] | undefined> {
  const rows = await findRows(canvasElement);
  return rows.map(readRow).find(([name]) => name === field);
}

// These mappings were reported, in this order, each once and no other.
async function expectReports(
  onMapping: ColumnMappingCardProps['onMapping'],
  reports: ColumnMapping[],
): Promise<void> {
  await expect(onMapping, 'the number of reports').toHaveBeenCalledTimes(
    reports.length,
  );
  for (const [index, report] of reports.entries()) {
    await expect(
      onMapping,
      `report ${String(index + 1)}`,
    ).toHaveBeenNthCalledWith(index + 1, report);
  }
}

type FoldedRow = { line: HTMLElement; button: HTMLElement };

// The folded card shows its titles, the line and the button, and nothing else.
async function findFoldedRow(canvasElement: HTMLElement): Promise<FoldedRow> {
  const holder = theHolder(canvasElement);
  await expect(readTexts(holder), 'every text').toEqual([
    KICKER,
    SAVED_TITLE,
    LINE,
    SHOW,
  ]);
  await expect(within(holder).queryAllByRole('table'), 'no table').toHaveLength(
    0,
  );
  return {
    line: within(holder).getByText(LINE),
    button: within(holder).getByRole('button', { name: SHOW }),
  };
}

// Texts are measured in their own fonts, never in the fallback.
async function loadFontsOf(...elements: HTMLElement[]): Promise<void> {
  for (const element of elements) {
    const faces = await document.fonts.load(getComputedStyle(element).font);
    await expect(
      faces,
      `the loaded faces of ${element.textContent}`,
    ).not.toHaveLength(0);
  }
}

function middleOf(box: DOMRect): number {
  return (box.top + box.bottom) / 2;
}

// The line at the left of the card and the button at its right, level with each
// other, and at least the gap between them.
async function expectFoldedPlaces(
  canvasElement: HTMLElement,
  { line, button }: FoldedRow,
): Promise<void> {
  const card = theHolder(canvasElement).firstElementChild;
  if (!card) {
    throw new Error('no card');
  }
  const outer = boxOf(card);
  const text = readTextBox(line);
  const control = boxOf(button);
  await expect(text.left - outer.left, 'the line at the left').toBeCloseTo(
    CARD_INSET,
    1,
  );
  await expect(
    outer.right - control.right,
    'the button at the right',
  ).toBeCloseTo(CARD_INSET, 1);
  await expect(
    control.left - text.right,
    'the gap between them',
  ).toBeGreaterThan(ROW_GAP - 0.1);
  await expect(
    Math.abs(middleOf(text) - middleOf(control)),
    'level with each other',
  ).toBeLessThan(1);
}

// The table is open under this title, without the line and the button of the
// folded card.
async function expectOpenUnder(
  canvasElement: HTMLElement,
  title: string,
): Promise<void> {
  const holder = theHolder(canvasElement);
  await expect(readTexts(holder).slice(0, 2), 'the titles').toEqual([
    KICKER,
    title,
  ]);
  await expect(
    (await findRows(canvasElement)).map(readRow),
    'the rows',
  ).toEqual(SAMPLE_ROWS);
  await expect(within(holder).queryByText(LINE), 'no line').toBeNull();
  await expect(
    within(holder).queryAllByRole('button'),
    'no button',
  ).toHaveLength(0);

  const table = boxOf(await findTable(canvasElement));
  const titleBox = boxOf(within(holder).getByText(title));
  await expect(table.top - titleBox.bottom, 'below the title').toBeCloseTo(
    HEADER_GAP,
    1,
  );
}

// Gives the card each mapping it reports, as the page will.
function CardWithPage({
  mapping: first,
  onMapping,
  ...rest
}: ColumnMappingCardProps) {
  const [mapping, setMapping] = useState(first);
  return (
    <div data-testid="holder">
      <ColumnMappingCard
        {...rest}
        mapping={mapping}
        onMapping={(next) => {
          onMapping(next);
          setMapping(next);
        }}
      />
    </div>
  );
}

const meta = {
  title: 'Features/ColumnMappingCard',
  component: ColumnMappingCard,
  args: {
    columns: SAMPLE_PREVIEW.columns,
    firstRow: SAMPLE_PREVIEW.firstRow,
    mapping: SAMPLE_MAPPING,
    profileName: null,
    shown: false,
    onMapping: fn(),
    onShow: fn(),
  },
  render: (args) => (
    <>
      <Holder data-testid="holder">
        <ColumnMappingCard {...args} />
      </Holder>
      <div data-testid="card-reference" hidden>
        <Card kicker={KICKER} title={TITLE} padding="lg">
          {null}
        </Card>
      </div>
    </>
  ),
  beforeEach: async () => {
    await setViewport(WIDE.width, WIDE.height);
  },
} satisfies Meta<typeof ColumnMappingCard>;

export default meta;

type Story = StoryObj<typeof meta>;

// The prototype's sample: the column names and the five fields, each with its
// column and that column's first value as the file has it.
export const Sample: Story = {
  play: async ({ canvasElement }) => {
    await expect(ONLY_THE_LISTED_PROPS).toBe(true);
    await expect(THE_LISTED_TYPES).toBe(true);

    const rows = await findRows(canvasElement);
    await expect(rows.map(readRow), 'the rows').toEqual([
      ['Date', 'Buchungstag', '25.10.2026'],
      ['Amount', 'Betrag', '-6,80'],
      ['Merchant', 'Beguenstigter/Zahlungspflichtiger', 'Bäckerei Kamps'],
      ['Purpose', 'Verwendungszweck', 'Kartenzahlung'],
      ['Balance (optional)', 'Saldo', '1.529,60'],
    ]);
    const headers = within(await findTable(canvasElement))
      .getAllByRole('columnheader')
      .map((header) => header.textContent);
    await expect(headers, 'the column names').toEqual(HEADERS);
  },
};

// A Card with padding lg, its kicker and its title; the table fills it below
// them.
export const CardAndTable: Story = {
  play: async ({ canvasElement }) => {
    const holder = theHolder(canvasElement);
    await expect(readTexts(holder).slice(0, 2), 'the titles').toEqual([
      KICKER,
      TITLE,
    ]);
    const card = holder.firstElementChild;
    const header = card?.firstElementChild;
    if (!card || !header) {
      throw new Error('no card with a header');
    }
    const reference = findReference(canvasElement, 'card-reference');
    await expect(
      card.cloneNode(false).isEqualNode(reference.cloneNode(false)),
      'a Card with padding lg',
    ).toBe(true);
    await expect(
      header.isEqualNode(reference.firstElementChild),
      "the Card's kicker and title",
    ).toBe(true);

    const outer = boxOf(card);
    const table = boxOf(await findTable(canvasElement));
    await expect(table.top - boxOf(header).bottom, 'below them').toBeCloseTo(
      HEADER_GAP,
      1,
    );
    await expect(table.left - outer.left, 'to the left').toBeCloseTo(
      CARD_INSET,
      1,
    );
    await expect(outer.right - table.right, 'to the right').toBeCloseTo(
      CARD_INSET,
      1,
    );
  },
};

// Every Select is named by its field and offers the six columns in file order,
// then "(none)". A column's value is its place in the file; that of "(none)" is
// neither empty nor a place.
export const Options: Story = {
  play: async ({ canvasElement }) => {
    const rows = await findRows(canvasElement);
    for (const [index, { select }] of rows.entries()) {
      const field = FIELDS[index] ?? '';
      await expect(select, field).toHaveAccessibleName(field);
      await expect(optionNames(select), `${field}: the options`).toEqual([
        'Buchungstag',
        'Valutadatum',
        'Betrag',
        'Beguenstigter/Zahlungspflichtiger',
        'Verwendungszweck',
        'Saldo',
        NONE,
      ]);
      const values = [...select.options].map((option) => option.value);
      const places = ['0', '1', '2', '3', '4', '5'];
      await expect(values.slice(0, -1), `${field}: the places`).toEqual(places);
      await expect(
        ['', ...places],
        `${field}: a value of its own for "(none)"`,
      ).not.toContain(values.at(-1));
    }
  },
};

// Postbank: "Soll" and "Haben" are no choice for the amount, and the column
// behind them keeps its own place. Every other field offers them.
export const DebitAndCredit: Story = {
  args: {
    columns: POSTBANK_COLUMNS,
    firstRow: POSTBANK_FIRST_ROW,
    mapping: POSTBANK_MAPPING,
  },
  play: async ({ canvasElement }) => {
    const rows = await findRows(canvasElement);
    await expect(rows.map(readRow), 'the rows').toEqual([
      ['Date', 'Buchungstag', '24.10.2026'],
      ['Amount', 'Betrag', '-12,90'],
      ['Merchant', 'Begünstigter / Auftraggeber', 'Buchladen Beispiel'],
      ['Purpose', 'Verwendungszweck', 'Einkauf Oktober'],
      ['Balance (optional)', NONE, ''],
    ]);
    for (const [index, { select }] of rows.entries()) {
      const field = FIELDS[index] ?? '';
      const offered =
        field === AMOUNT
          ? POSTBANK_COLUMNS.filter((name) => !DEBIT_AND_CREDIT.includes(name))
          : POSTBANK_COLUMNS;
      await expect(optionNames(select), `${field}: the options`).toEqual([
        ...offered,
        NONE,
      ]);
      const currency = within(select).getByRole<HTMLOptionElement>('option', {
        name: CURRENCY,
      });
      await expect(currency.value, `${field}: the currency's place`).toBe(
        CURRENCY_PLACE,
      );
    }
  },
};

// A field without a column: its Select shows "(none)" in the text colour, like
// any choice, and it has no first value.
export const NoColumn: Story = {
  args: { mapping: { ...SAMPLE_MAPPING, purpose: null } },
  play: async ({ canvasElement }) => {
    const rows = await findRows(canvasElement);
    await expect(rows.map(readRow), 'the rows').toEqual([
      ['Date', 'Buchungstag', '25.10.2026'],
      ['Amount', 'Betrag', '-6,80'],
      ['Merchant', 'Beguenstigter/Zahlungspflichtiger', 'Bäckerei Kamps'],
      ['Purpose', NONE, ''],
      ['Balance (optional)', 'Saldo', '1.529,60'],
    ]);
    for (const { field, select } of rows) {
      const name = field.textContent;
      await expect(select.matches(':hover'), `${name} hovered`).toBe(false);
      await expect(getComputedStyle(select).color, `${name}: colour`).toBe(
        readComputedColour(INK),
      );
    }
  },
};

// A first row that ends before the last two columns: their fields keep their
// column and have no first value.
export const ShortFirstRow: Story = {
  args: { firstRow: SAMPLE_PREVIEW.firstRow.slice(0, 4) },
  play: async ({ canvasElement }) => {
    const rows = await findRows(canvasElement);
    await expect(rows.map(readRow), 'the rows').toEqual([
      ['Date', 'Buchungstag', '25.10.2026'],
      ['Amount', 'Betrag', '-6,80'],
      ['Merchant', 'Beguenstigter/Zahlungspflichtiger', 'Bäckerei Kamps'],
      ['Purpose', 'Verwendungszweck', ''],
      ['Balance (optional)', 'Saldo', ''],
    ]);
  },
};

// The table has the base styles: 14 px cells over the 8 % line, 11 px header
// cells in upper case over the divider, and a row tinted under the pointer. The
// first values are muted, the fields are not.
export const TableStyles: Story = {
  play: async ({ canvasElement }) => {
    const table = await findTable(canvasElement);
    await expect(getComputedStyle(table).fontSize, 'text size').toBe(
      TABLE_SIZE,
    );
    for (const header of within(table).getAllByRole('columnheader')) {
      const name = header.textContent;
      const style = getComputedStyle(header);
      await expect(style.fontSize, `header ${name} size`).toBe(HEAD_SIZE);
      // innerText is the text as it is shown, its case included.
      await expect(header.innerText, `header ${name} in upper case`).toBe(
        name.toUpperCase(),
      );
      await expect(style.borderBottomColor, `header ${name} divider`).toBe(
        readComputedColour(DIVIDER),
      );
    }

    for (const cells of await findRows(canvasElement)) {
      const { row, field, column, firstValue } = cells;
      const name = field.textContent;
      for (const cell of [field, column, firstValue]) {
        await expect(
          getComputedStyle(cell).borderBottomColor,
          `${name}: the line below`,
        ).toBe(readComputedColour(CELL_LINE));
      }
      await expectRestingColour(row, name, INK);
      await expectRestingColour(row, firstValue.textContent, TEXT_MUTED);

      await expect(row.matches(':hover'), `${name} hovered`).toBe(false);
      await expect(
        getComputedStyle(row).backgroundColor,
        `${name}: no tint at rest`,
      ).toBe(readComputedColour(TRANSPARENT));
      await expect(
        readHoveredStyle(row, (style) => style.backgroundColor),
        `${name}: the tint under the pointer`,
      ).toBe(readComputedColour(ROW_HOVER));
    }
  },
};

// Where each column's content stands: every text at the left of its cell, and a
// CSV column of 280 px, filled by Selects 28 px high.
export const Columns: Story = {
  play: async ({ canvasElement }) => {
    for (const cells of await findRows(canvasElement)) {
      const { field, column, firstValue, select } = cells;
      const name = field.textContent;
      const cell = boxOf(column);
      const control = boxOf(select);
      await expect(cell.width, `${name}: the CSV column`).toBeCloseTo(
        COLUMN_WIDTH,
        1,
      );
      await expect(
        control.left - cell.left,
        `${name}: the Select from the left`,
      ).toBeCloseTo(CELL_PADDING, 1);
      await expect(
        cell.right - control.right,
        `${name}: the Select to the right`,
      ).toBeCloseTo(CELL_PADDING, 1);
      await expect(control.height, `${name}: the Select's height`).toBeCloseTo(
        SELECT_HEIGHT,
        1,
      );
      await expectTextAtLeft(field);
      await expectTextAtLeft(firstValue);
    }
    const table = within(await findTable(canvasElement));
    for (const header of table.getAllByRole('columnheader')) {
      await expectTextAtLeft(header);
    }
  },
};

// The first values are set in figures of one width, so 1.111,11 is as wide as
// 8.888,88.
export const TabularFigures: Story = {
  args: { firstRow: ['25.10.2026', '25.10.2026', ONES, '', '', EIGHTS] },
  play: async ({ canvasElement }) => {
    // Loaded first: the fallback font's figures have one width without the rule.
    const faces = await document.fonts.load('400 14px Barlow');
    await expect(faces, 'the loaded faces').not.toHaveLength(0);

    const table = within(await findTable(canvasElement));
    const ones = readTextBox(table.getByRole('cell', { name: ONES }));
    const eights = readTextBox(table.getByRole('cell', { name: EIGHTS }));
    await expect(ones.width, 'one width for all figures').toBeCloseTo(
      eights.width,
      1,
    );
  },
};

// Each field put on another column, one of them the first of the file: every
// choice reports the whole mapping once, the other four fields as they were.
// The page keeps the mapping it had here, and so the card still shows it.
export const OtherColumns: Story = {
  render: (args) => (
    <div data-testid="holder">
      <ColumnMappingCard {...args} />
    </div>
  ),
  play: async ({ args, canvasElement }) => {
    const before = (await findRows(canvasElement)).map(readRow);

    await chooseOption(selectOf(canvasElement, 'Date'), 'Valutadatum');
    await chooseOption(selectOf(canvasElement, AMOUNT), 'Saldo');
    await chooseOption(selectOf(canvasElement, 'Merchant'), 'Verwendungszweck');
    await chooseOption(selectOf(canvasElement, 'Purpose'), 'Buchungstag');
    await chooseOption(selectOf(canvasElement, 'Balance (optional)'), 'Betrag');

    await expectReports(args.onMapping, [
      { ...SAMPLE_MAPPING, date: 1 },
      { ...SAMPLE_MAPPING, amount: 5 },
      { ...SAMPLE_MAPPING, merchant: 4 },
      { ...SAMPLE_MAPPING, purpose: 0 },
      { ...SAMPLE_MAPPING, balance: 2 },
    ]);
    await expect(
      (await findRows(canvasElement)).map(readRow),
      'the mapping the card is given',
    ).toEqual(before);
  },
};

// "(none)" chosen: the field has no column any more.
export const NoneChosen: Story = {
  render: (args) => <CardWithPage {...args} />,
  play: async ({ args, canvasElement }) => {
    await chooseOption(selectOf(canvasElement, 'Purpose'), NONE);

    await expectReports(args.onMapping, [{ ...SAMPLE_MAPPING, purpose: null }]);
    await expect(
      await readRowOf(canvasElement, 'Purpose'),
      'the row after it',
    ).toEqual(['Purpose', NONE, '']);
  },
};

// From "(none)" back to a column.
export const ColumnAfterNone: Story = {
  args: { mapping: { ...SAMPLE_MAPPING, purpose: null } },
  render: (args) => <CardWithPage {...args} />,
  play: async ({ args, canvasElement }) => {
    await chooseOption(selectOf(canvasElement, 'Purpose'), 'Verwendungszweck');

    await expectReports(args.onMapping, [SAMPLE_MAPPING]);
    await expect(
      await readRowOf(canvasElement, 'Purpose'),
      'the row after it',
    ).toEqual(['Purpose', 'Verwendungszweck', 'Kartenzahlung']);
  },
};

// A column without a name is no choice for any field, whether its name is empty
// or only spaces. The columns behind it keep their own place.
export const NamelessColumns: Story = {
  args: {
    columns: NAMELESS_COLUMNS,
    firstRow: NAMELESS_FIRST_ROW,
    mapping: NAMELESS_MAPPING,
  },
  render: (args) => <CardWithPage {...args} />,
  play: async ({ args, canvasElement }) => {
    const offered = (await findRows(canvasElement)).map(({ select }) =>
      optionNames(select),
    );
    await expect(offered, 'the options of each field').toEqual(
      FIELDS.map(() => [
        'Buchungstag',
        'Betrag',
        'Empfänger',
        'Verwendungszweck',
        'Saldo',
        NONE,
      ]),
    );

    await chooseOption(selectOf(canvasElement, 'Balance (optional)'), 'Saldo');

    await expectReports(args.onMapping, [{ ...NAMELESS_MAPPING, balance: 6 }]);
    await expect(
      await readRowOf(canvasElement, 'Balance (optional)'),
      'the row after it',
    ).toEqual(['Balance (optional)', 'Saldo', '87,10']);
  },
};

// Two columns of one name: the second reports its own place, is the one shown
// as chosen and gives its own first value.
export const TwoColumnsOfOneName: Story = {
  args: {
    columns: TWIN_COLUMNS,
    firstRow: TWIN_FIRST_ROW,
    mapping: TWIN_MAPPING,
  },
  render: (args) => <CardWithPage {...args} />,
  play: async ({ args, canvasElement }) => {
    const select = selectOf(canvasElement, 'Merchant');
    const [, second] = within(select).getAllByRole<HTMLOptionElement>(
      'option',
      { name: TWIN },
    );
    if (second === undefined) {
      throw new Error('no second column of that name');
    }

    await userEvent.selectOptions(select, second);

    await expectReports(args.onMapping, [{ ...TWIN_MAPPING, merchant: 3 }]);
    await expect(second.selected, 'the second is chosen').toBe(true);
    await expect(
      await readRowOf(canvasElement, 'Merchant'),
      'the row after it',
    ).toEqual(['Merchant', TWIN, 'Einkauf Oktober']);
  },
};

// A known bank: the mapping is folded away under the profile's name. The row
// stands where the table would, 14 px and muted, with a ghost sm Button.
export const Folded: Story = {
  args: { profileName: KNOWN_BANK },
  render: (args) => (
    <>
      <Holder data-testid="holder">
        <ColumnMappingCard {...args} />
      </Holder>
      <div data-testid="show-reference" hidden>
        <Button
          variant="ghost"
          size="sm"
          label={SHOW}
          iconRight="chevronDown"
        />
      </div>
    </>
  ),
  play: async ({ canvasElement }) => {
    const row = await findFoldedRow(canvasElement);
    await expect(
      row.button.isEqualNode(findReference(canvasElement, 'show-reference')),
      'a ghost sm Button with chevronDown after its label',
    ).toBe(true);
    await expect(getComputedStyle(row.line).fontSize, 'text size').toBe(
      LINE_SIZE,
    );
    await expectRestingColour(theHolder(canvasElement), LINE, TEXT_MUTED);

    await loadFontsOf(row.line, row.button);
    await expectFoldedPlaces(canvasElement, row);
    const title = within(theHolder(canvasElement)).getByText(SAVED_TITLE);
    await expect(
      boxOf(row.button).top - boxOf(title).bottom,
      'below the title',
    ).toBeCloseTo(HEADER_GAP, 1);
  },
};

// In a narrow card the line wraps and the button stays whole at the right,
// level with the middle of the lines.
export const FoldedNarrow: Story = {
  args: { profileName: KNOWN_BANK },
  beforeEach: async () => {
    await setViewport(NARROW.width, NARROW.height);
  },
  play: async ({ canvasElement }) => {
    const row = await findFoldedRow(canvasElement);
    await loadFontsOf(row.line, row.button);
    await expect(
      readTextBox(row.line).height,
      'the line wraps, higher than the button',
    ).toBeGreaterThan(boxOf(row.button).height);
    await expectFoldedPlaces(canvasElement, row);
  },
};

// A card with room for the line and the button beside each other, but for only
// half the gap: the line wraps before the gap gives way.
export const FoldedGapKept: Story = {
  args: { profileName: KNOWN_BANK },
  play: async ({ canvasElement }) => {
    const row = await findFoldedRow(canvasElement);
    await loadFontsOf(row.line, row.button);
    const content = readTextBox(row.line).width + boxOf(row.button).width;
    const width = 2 * CARD_INSET + content + ROW_GAP / 2;
    theHolder(canvasElement).style.width = `${String(width)}px`;

    await expectFoldedPlaces(canvasElement, row);
  },
};

// "Show mapping" reports once. The card keeps no state: the page still says the
// mapping is not shown, and so it stays folded.
export const ShowMapping: Story = {
  args: { profileName: KNOWN_BANK },
  render: (args) => (
    <div data-testid="holder">
      <ColumnMappingCard {...args} />
    </div>
  ),
  play: async ({ args, canvasElement }) => {
    const { button } = await findFoldedRow(canvasElement);

    await userEvent.click(button);

    await expect(args.onShow, 'after the click').toHaveBeenCalledTimes(1);
    await findFoldedRow(canvasElement);
  },
};

// A known bank whose mapping is shown.
export const Shown: Story = {
  args: { profileName: KNOWN_BANK, shown: true },
  play: async ({ canvasElement }) => {
    await expectOpenUnder(canvasElement, SAVED_TITLE);
  },
};

// A New bank format is open though the page does not say so.
export const NewBankFormat: Story = {
  args: { profileName: null, shown: false },
  play: async ({ canvasElement }) => {
    await expectOpenUnder(canvasElement, TITLE);
  },
};

// An empty profile name is none.
export const EmptyProfileName: Story = {
  args: { profileName: '', shown: false },
  play: async ({ canvasElement }) => {
    await expectOpenUnder(canvasElement, TITLE);
  },
};

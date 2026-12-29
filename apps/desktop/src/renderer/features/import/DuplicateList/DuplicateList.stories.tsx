import { useState, type ComponentProps } from 'react';
import type { DuplicateRow } from '@dashcash/contract';
import { toCents } from '@dashcash/domain/money/cents/cents';
import type { Meta, StoryObj } from '@storybook/react-vite';
import styled from 'styled-components';
import { expect, fn, userEvent, within } from 'storybook/test';
import { Card } from '../../../components/Card/Card.tsx';
import { Amount } from '../../../primitives/Amount/Amount.tsx';
import { Checkbox } from '../../../primitives/Checkbox/Checkbox.tsx';
import { expectRestingColour } from '../../../test-support/expectRestingColour/expectRestingColour.ts';
import { expectTextAtRight } from '../../../test-support/expectTextAtRight/expectTextAtRight.ts';
import { SAMPLE_PREVIEW } from '../../../test-support/fakeImport/fakeImport.ts';
import { findReference } from '../../../test-support/findReference/findReference.ts';
import { readComputedColour } from '../../../test-support/readComputedColour/readComputedColour.ts';
import { readHoveredStyle } from '../../../test-support/readHoveredStyle/readHoveredStyle.ts';
import { readTextBox } from '../../../test-support/readTextBox/readTextBox.ts';
import { readTexts } from '../../../test-support/readTexts/readTexts.ts';
import { setViewport } from '../../../test-support/setViewport/setViewport.ts';
import { waitTwoFrames } from '../../../test-support/waitTwoFrames/waitTwoFrames.ts';
import { DuplicateList } from './DuplicateList.tsx';

// styles.css with dashcash-dark.css over it: the text colours, the lines of
// .table and its row under the pointer.
const INK = '#e9f1fa';
const TEXT_MUTED = 'color-mix(in srgb, #e9f1fa 62%, transparent)';
const TEXT_FAINT = 'color-mix(in srgb, #e9f1fa 60%, transparent)';
const DIVIDER = 'color-mix(in srgb, #e9f1fa 16%, transparent)';
const CELL_LINE = 'color-mix(in srgb, #e9f1fa 8%, transparent)';
const ROW_HOVER = 'color-mix(in srgb, #e9f1fa 4%, transparent)';
const TRANSPARENT = 'transparent';
const TABLE_SIZE = '14px';
const HEAD_SIZE = '11px';
const CELL_PADDING = 6.8;

// ImportWizard.dc.html: the purpose below the merchant.
const PURPOSE_SIZE = '12px';
// Above the room their line heights leave between the two texts, below that
// room with the smallest space of the Theme added.
const LARGEST_LINE_GAP = 6;

// Card.dc.html: padding lg with the border, and the gap below the header.
const CARD_INSET = 21.4;
const HEADER_GAP = 10.2;

const WIDE = { width: 1160, height: 1000 };
const LESS_WIDE = { width: 760, height: 1000 };
const NARROW = { width: 400, height: 1000 };
// Room for the four columns with "Import anyway" on one line, but not for all
// of a long merchant: the columns compete for the width.
const NARROW_CHOICE = { width: 480, height: 1000 };

const KICKER = 'Suspected duplicates';
const TITLE = 'Skipped unless you import them anyway';
const HEADERS = ['Date', 'Merchant · purpose', 'Amount', 'Choice'];
const RIGHT_HEADERS = ['Amount', 'Choice'];
const CHOICE_LABEL = 'Import anyway';

const BAKERY: DuplicateRow = {
  place: 20,
  day: '2026-09-19',
  cents: toCents(-680),
  merchant: 'Bäckerei Kamps',
  purpose: 'Kartenzahlung',
};
const MARKET: DuplicateRow = {
  place: 21,
  day: '2026-09-18',
  cents: toCents(-4_215),
  merchant: 'REWE Markt',
  purpose: 'Kartenzahlung',
};
const CINEMA: DuplicateRow = {
  place: 22,
  day: '2026-09-17',
  cents: toCents(2_000),
  merchant: 'Sample Person',
  purpose: 'Rückzahlung Kino',
};

const BAKERY_TEXTS = [
  '19 Sep 2026',
  'Bäckerei Kamps',
  'Kartenzahlung',
  '\u22126,80\u00a0€',
];
const MARKET_TEXTS = [
  '18 Sep 2026',
  'REWE Markt',
  'Kartenzahlung',
  '\u221242,15\u00a0€',
];
const CINEMA_TEXTS = [
  '17 Sep 2026',
  'Sample Person',
  'Rückzahlung Kino',
  '20,00\u00a0€',
];

// Capitals, a double space and signs, as a bank may write them.
const AS_WRITTEN: DuplicateRow = {
  ...BAKERY,
  merchant: 'STADTWERKE MUSTERSTADT//strom',
  purpose: 'SEPA-Lastschrift  RG 0815/26',
};

// Both texts have far more words than a narrow card has room for in one line.
const LONG: DuplicateRow = {
  ...BAKERY,
  merchant: 'Stadtwerke Musterstadt Strom Gas und Wasser Kundendienst',
  purpose: 'Abschlag fuer den Monat September laut Vertrag vom letzten Jahr',
};

// One text each without a space, far wider than a narrow card; the other one is
// short. The amount is wider than its head, which would hold a short one on one
// line whatever its cell allows.
const UNBROKEN_MERCHANT: DuplicateRow = {
  ...BAKERY,
  cents: toCents(-123_456),
  merchant: 'STADTWERKEMUSTERSTADTSTROMGASUNDWASSERKUNDENDIENST',
};
const UNBROKEN_PURPOSE: DuplicateRow = {
  ...BAKERY,
  cents: toCents(-123_456),
  purpose: 'ABSCHLAGFUERDENMONATSEPTEMBERLAUTVERTRAGNUMMER08150816',
};

const MANY_COUNT = 60;
const MANY: DuplicateRow[] = Array.from({ length: MANY_COUNT }, (_, index) => ({
  ...BAKERY,
  place: index,
  merchant: `Kiosk ${String(index + 1)}`,
}));

// Two equal ones, known apart by their places alone.
const EQUAL_CINEMA: DuplicateRow = { ...CINEMA, place: 25 };
const EQUAL_ROWS = [MARKET, CINEMA, BAKERY, EQUAL_CINEMA];

// The three props, required, and no other. Typecheck fails when one is
// missing, turns optional or changes its type, or when another is added.
type DuplicateListProps = ComponentProps<typeof DuplicateList>;
type ListedProps = {
  duplicates: DuplicateRow[];
  kept: readonly number[];
  onKept: (kept: readonly number[]) => void;
};
type Exactly<Actual, Expected> = [Actual] extends [Expected]
  ? [Expected] extends [Actual]
    ? true
    : false
  : false;
const ONLY_THE_LISTED_PROPS: Exactly<
  keyof DuplicateListProps,
  keyof ListedProps
> = true;
const THE_LISTED_TYPES: Exactly<DuplicateListProps, ListedProps> = true;

// Holds the card out of the pointer's reach, for the resting colours: Chromium
// on Linux can apply :hover without pointer movement.
const Holder = styled.div`
  pointer-events: none;
`;

// The list within the pointer's reach, for the stories that click.
function renderInReach(args: DuplicateListProps) {
  return (
    <div data-testid="holder">
      <DuplicateList {...args} />
    </div>
  );
}

// The list as the wizard uses it: kept follows what onKept reports.
function ControlledList(args: DuplicateListProps) {
  const [kept, setKept] = useState(args.kept);
  return (
    <DuplicateList
      {...args}
      kept={kept}
      onKept={(next) => {
        setKept(next);
        args.onKept(next);
      }}
    />
  );
}

function theHolder(canvasElement: HTMLElement): HTMLElement {
  return within(canvasElement).getByTestId('holder');
}

function boxOf(element: Element): DOMRect {
  return element.getBoundingClientRect();
}

function theCard(canvasElement: HTMLElement): Element {
  const card = theHolder(canvasElement).firstElementChild;
  if (!card) {
    throw new Error('no card');
  }
  return card;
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
  duplicate: DuplicateRow;
  row: HTMLElement;
  date: HTMLElement;
  texts: HTMLElement;
  amount: HTMLElement;
  choice: HTMLElement;
};

// The rows below the header row, one per Duplicate, each with its four cells.
async function findRows(
  canvasElement: HTMLElement,
  duplicates: DuplicateRow[],
): Promise<Row[]> {
  const table = await findTable(canvasElement);
  const [, ...rows] = within(table).getAllByRole('row');
  await expect(rows, 'the rows').toHaveLength(duplicates.length);
  await expect(
    rows.map((row) => within(row).getAllByRole('cell').length),
    'the cells of each row',
  ).toEqual(duplicates.map(() => HEADERS.length));
  return duplicates.map((duplicate, index) => {
    const row = rows[index];
    if (row === undefined) {
      throw new Error(`no row ${String(index + 1)}`);
    }
    const [date, texts, amount, choice] = within(row).getAllByRole('cell');
    if (
      date === undefined ||
      texts === undefined ||
      amount === undefined ||
      choice === undefined
    ) {
      throw new Error(`row ${String(index + 1)} lacks a cell`);
    }
    return { duplicate, row, date, texts, amount, choice };
  });
}

// The checkboxes "Import anyway", one per Duplicate, in the order of the rows.
async function findBoxes(
  canvasElement: HTMLElement,
  duplicates: DuplicateRow[],
): Promise<HTMLElement[]> {
  const boxes = within(theHolder(canvasElement)).queryAllByRole('checkbox', {
    name: CHOICE_LABEL,
  });
  await expect(boxes, 'one checkbox per row').toHaveLength(duplicates.length);
  return boxes;
}

// The checkbox in the row with this place.
async function findBoxAt(
  canvasElement: HTMLElement,
  duplicates: DuplicateRow[],
  place: number,
): Promise<HTMLElement> {
  const boxes = await findBoxes(canvasElement, duplicates);
  const box = boxes[duplicates.findIndex((row) => row.place === place)];
  if (box === undefined) {
    throw new Error(`no row with place ${String(place)}`);
  }
  return box;
}

// The boxes of the rows with these places are checked, and no other.
async function expectChecked(
  canvasElement: HTMLElement,
  duplicates: DuplicateRow[],
  places: number[],
): Promise<void> {
  const boxes = await findBoxes(canvasElement, duplicates);
  await expect(
    boxes.map((box) => box.getAttribute('aria-checked')),
    'which are checked',
  ).toEqual(duplicates.map(({ place }) => String(places.includes(place))));
}

// This choice was reported once, and the list still shows the one it was
// given.
async function expectOnlyReported(
  canvasElement: HTMLElement,
  { duplicates, kept, onKept }: DuplicateListProps,
  reported: number[],
): Promise<void> {
  await waitTwoFrames();
  await expect(onKept, 'reported once').toHaveBeenCalledTimes(1);
  await expect(onKept, 'the whole choice').toHaveBeenCalledWith(reported);
  await expectChecked(canvasElement, duplicates, [...kept]);
}

// Moves the focus with Tab alone, from the top of the page to the checkbox of
// this place: one press for each row down to it.
async function tabToBoxAt(
  canvasElement: HTMLElement,
  duplicates: DuplicateRow[],
  place: number,
): Promise<void> {
  const box = await findBoxAt(canvasElement, duplicates, place);
  for (const row of duplicates) {
    await userEvent.tab();
    if (row.place === place) {
      break;
    }
  }
  await expect(box, 'the checkbox reached').toHaveFocus();
}

// The card shows its titles, the heads and these rows' texts, each row ending
// with its checkbox's label, in this order, and nothing else.
async function expectTexts(
  canvasElement: HTMLElement,
  rows: string[][],
): Promise<void> {
  await expect(readTexts(theHolder(canvasElement)), 'every text').toEqual([
    KICKER,
    TITLE,
    ...HEADERS,
    ...rows.flatMap((texts) => [...texts, CHOICE_LABEL]),
  ]);
}

// The text starts at its cell's left padding.
async function expectTextAtLeft(
  cell: HTMLElement,
  text: HTMLElement = cell,
): Promise<void> {
  await expect(
    readTextBox(text).left - boxOf(cell).left,
    `${text.textContent} at the left`,
  ).toBeCloseTo(CELL_PADDING, 1);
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

// A range has one rectangle per line of the text it holds.
function countLines(textHolder: HTMLElement): number {
  const range = document.createRange();
  range.selectNodeContents(textHolder);
  return range.getClientRects().length;
}

// This text without spaces wraps, so the table ends at the card's padding; the
// date, the amount and "Import anyway" beside it stay on one line.
async function expectWrapsInCard(
  canvasElement: HTMLElement,
  duplicate: DuplicateRow,
  unbroken: string,
): Promise<void> {
  const table = await findTable(canvasElement);
  for (const cells of await findRows(canvasElement, [duplicate])) {
    const text = within(cells.texts).getByText(unbroken);
    const date = within(cells.row).getByText('19 Sep 2026');
    const amount = within(cells.amount).getByText('\u22121.234,56\u00a0€', {
      normalizer: (content) => content,
    });
    const label = within(cells.choice).getByText(CHOICE_LABEL);
    await loadFontsOf(text, date, cells.amount, label);

    await expect(countLines(date), 'the date on one line').toBe(1);
    await expect(countLines(amount), 'the amount on one line').toBe(1);
    await expect(countLines(label), 'the label on one line').toBe(1);
    await expect(
      boxOf(theCard(canvasElement)).right - boxOf(table).right,
      "the table inside the card's padding",
    ).toBeCloseTo(CARD_INSET, 1);
    await expect(countLines(text), `${unbroken} wraps`).toBeGreaterThan(1);
  }
}

function readHeadWidths(table: HTMLElement): number[] {
  return within(table)
    .getAllByRole('columnheader')
    .map((header) => boxOf(header).width);
}

const meta = {
  title: 'Features/DuplicateList',
  component: DuplicateList,
  args: { duplicates: SAMPLE_PREVIEW.duplicates, kept: [], onKept: fn() },
  render: (args) => (
    <Holder data-testid="holder">
      <DuplicateList {...args} />
    </Holder>
  ),
  beforeEach: async () => {
    await setViewport(WIDE.width, WIDE.height);
  },
} satisfies Meta<typeof DuplicateList>;

export default meta;

type Story = StoryObj<typeof meta>;

// The sample's five Duplicates under the card's titles and the four heads.
export const Sample: Story = {
  play: async ({ canvasElement }) => {
    await expect(ONLY_THE_LISTED_PROPS).toBe(true);
    await expect(THE_LISTED_TYPES).toBe(true);

    await expectTexts(canvasElement, [
      BAKERY_TEXTS,
      MARKET_TEXTS,
      CINEMA_TEXTS,
      ['16 Sep 2026', 'Spotify', 'Abo September', '\u221212,99\u00a0€'],
      ['15 Sep 2026', 'Tankstelle Nord', 'Kartenzahlung', '\u221235,00\u00a0€'],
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
  render: (args) => (
    <>
      <Holder data-testid="holder">
        <DuplicateList {...args} />
      </Holder>
      <div data-testid="card-reference" hidden>
        <Card kicker={KICKER} title={TITLE} padding="lg">
          {null}
        </Card>
      </div>
    </>
  ),
  play: async ({ canvasElement }) => {
    const table = await findTable(canvasElement);
    const card = theCard(canvasElement);
    const header = card.firstElementChild;
    if (!header) {
      throw new Error('no header');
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
    const inner = boxOf(table);
    await expect(inner.top - boxOf(header).bottom, 'below them').toBeCloseTo(
      HEADER_GAP,
      1,
    );
    await expect(inner.left - outer.left, 'to the left').toBeCloseTo(
      CARD_INSET,
      1,
    );
    await expect(outer.right - inner.right, 'to the right').toBeCloseTo(
      CARD_INSET,
      1,
    );
  },
};

// Two equal ones are both shown, and the rows stand in the order given, which
// is neither that of their days nor that of their places.
export const EqualOnes: Story = {
  args: { duplicates: EQUAL_ROWS },
  play: async ({ canvasElement }) => {
    await expectTexts(canvasElement, [
      MARKET_TEXTS,
      CINEMA_TEXTS,
      BAKERY_TEXTS,
      CINEMA_TEXTS,
    ]);
  },
};

// The merchant and the purpose keep the bank's capitals, spaces and signs.
export const AsWritten: Story = {
  args: { duplicates: [AS_WRITTEN] },
  play: async ({ canvasElement }) => {
    await expectTexts(canvasElement, [
      [
        '19 Sep 2026',
        'STADTWERKE MUSTERSTADT//strom',
        'SEPA-Lastschrift  RG 0815/26',
        '\u22126,80\u00a0€',
      ],
    ]);
  },
};

// Without a purpose the merchant stands alone, with as much room below it as
// above it.
export const EmptyPurpose: Story = {
  args: { duplicates: [{ ...CINEMA, purpose: '' }] },
  play: async ({ canvasElement, args }) => {
    await expectTexts(canvasElement, [
      ['17 Sep 2026', 'Sample Person', '20,00\u00a0€'],
    ]);
    for (const { duplicate, texts } of await findRows(
      canvasElement,
      args.duplicates,
    )) {
      const merchant = readTextBox(within(texts).getByText(duplicate.merchant));
      const cell = boxOf(texts);
      const above = merchant.top - cell.top;
      const below = cell.bottom - merchant.bottom;
      await expect(
        Math.abs(below - above),
        'no second line below the merchant',
      ).toBeLessThan(2);
    }
  },
};

// Without a Duplicate there is no card either.
export const NoDuplicate: Story = {
  args: { duplicates: [] },
  play: async ({ canvasElement }) => {
    await expect(
      theHolder(canvasElement).childNodes,
      'nothing at all',
    ).toHaveLength(0);
  },
};

// All 60 stand in the card, which is as high as its table: nothing is cut off
// and nothing scrolls inside.
export const Many: Story = {
  args: { duplicates: MANY },
  play: async ({ canvasElement, args }) => {
    const rows = await findRows(canvasElement, args.duplicates);
    await expect(
      rows.map(({ texts }) => readTexts(texts)[0]),
      'the merchants',
    ).toEqual(MANY.map(({ merchant }) => merchant));

    const card = boxOf(theCard(canvasElement));
    const table = boxOf(await findTable(canvasElement));
    await expect(card.bottom - table.bottom, 'below the table').toBeCloseTo(
      CARD_INSET,
      1,
    );
    for (const { duplicate, row } of rows) {
      await expect(
        boxOf(row).bottom,
        `${duplicate.merchant} in the card`,
      ).toBeLessThan(card.bottom);
    }
  },
};

// The base styles of .table: its text size, the heads in upper case over the
// divider, the line below a row and its tint under the pointer.
export const TableStyles: Story = {
  play: async ({ canvasElement, args }) => {
    const table = await findTable(canvasElement);
    await expect(getComputedStyle(table).fontSize, 'text size').toBe(
      TABLE_SIZE,
    );
    for (const header of within(table).getAllByRole('columnheader')) {
      const name = header.textContent;
      const style = getComputedStyle(header);
      await expect(style.fontSize, `head ${name} size`).toBe(HEAD_SIZE);
      // innerText is the text as it is shown, its case included.
      await expect(header.innerText, `head ${name} in upper case`).toBe(
        name.toUpperCase(),
      );
      await expect(style.borderBottomColor, `head ${name} divider`).toBe(
        readComputedColour(DIVIDER),
      );
    }

    for (const cells of await findRows(canvasElement, args.duplicates)) {
      const { duplicate, row, date, texts, amount, choice } = cells;
      const name = duplicate.merchant;
      for (const cell of [date, texts, amount, choice]) {
        await expect(
          getComputedStyle(cell).borderBottomColor,
          `${name}: the line below`,
        ).toBe(readComputedColour(CELL_LINE));
      }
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

// The date is muted. The merchant has the table's own colour and size, and the
// purpose directly below it is smaller and faint; both start at the left.
export const DateAndTexts: Story = {
  play: async ({ canvasElement, args }) => {
    for (const cells of await findRows(canvasElement, args.duplicates)) {
      const { duplicate, row, date, texts } = cells;
      const merchant = within(texts).getByText(duplicate.merchant);
      const purpose = within(texts).getByText(duplicate.purpose);
      await loadFontsOf(merchant, purpose);

      await expectRestingColour(row, date.textContent, TEXT_MUTED);
      await expectRestingColour(row, duplicate.merchant, INK);
      await expectRestingColour(row, duplicate.purpose, TEXT_FAINT);
      await expect(
        getComputedStyle(merchant).fontSize,
        `${duplicate.merchant}: the merchant's size`,
      ).toBe(TABLE_SIZE);
      await expect(
        getComputedStyle(purpose).fontSize,
        `${duplicate.merchant}: the purpose's size`,
      ).toBe(PURPOSE_SIZE);

      await expectTextAtLeft(date);
      await expectTextAtLeft(texts, merchant);
      await expectTextAtLeft(texts, purpose);
      const gap = readTextBox(purpose).top - readTextBox(merchant).bottom;
      await expect(
        gap,
        `${duplicate.merchant}: the purpose below`,
      ).toBeGreaterThan(0);
      await expect(
        gap,
        `${duplicate.merchant}: no gap between them`,
      ).toBeLessThan(LARGEST_LINE_GAP);
    }
  },
};

// Each amount is an Amount in its Polarity colour, at the right of its cell and
// below its head, as the choice's head does; the other two stand at the left.
export const Amounts: Story = {
  render: (args) => (
    <>
      <Holder data-testid="holder">
        <DuplicateList {...args} />
      </Holder>
      {args.duplicates.map(({ place, cents }) => (
        <div key={place} data-testid={`amount-${String(place)}`} hidden>
          <Amount cents={cents} />
        </div>
      ))}
    </>
  ),
  play: async ({ canvasElement, args }) => {
    const rows = await findRows(canvasElement, args.duplicates);
    for (const { duplicate, amount } of rows) {
      const reference = findReference(
        canvasElement,
        `amount-${String(duplicate.place)}`,
      );
      await expect(
        amount.firstElementChild?.isEqualNode(reference),
        `${duplicate.merchant}: an Amount`,
      ).toBe(true);
      await expectTextAtRight(amount, CELL_PADDING);
    }

    const table = within(await findTable(canvasElement));
    for (const header of table.getAllByRole('columnheader')) {
      if (RIGHT_HEADERS.includes(header.textContent)) {
        await expectTextAtRight(header, CELL_PADDING);
      } else {
        await expectTextAtLeft(header);
      }
    }
  },
};

// No column has a width of its own: in a wider card each one is wider.
export const ColumnWidths: Story = {
  play: async ({ canvasElement }) => {
    const table = await findTable(canvasElement);
    const wide = readHeadWidths(table);
    await setViewport(LESS_WIDE.width, LESS_WIDE.height);
    const lessWide = readHeadWidths(table);
    await expect(wide, 'the columns').toHaveLength(HEADERS.length);
    for (const [index, name] of HEADERS.entries()) {
      await expect(
        (wide[index] ?? 0) - (lessWide[index] ?? 0),
        `${name}: wider in a wider card`,
      ).toBeGreaterThan(10);
    }
  },
};

// In a narrow card the merchant and the purpose wrap; the date stays on one
// line.
export const Narrow: Story = {
  args: { duplicates: [LONG] },
  beforeEach: async () => {
    await setViewport(NARROW.width, NARROW.height);
  },
  play: async ({ canvasElement, args }) => {
    for (const { duplicate, row, texts } of await findRows(
      canvasElement,
      args.duplicates,
    )) {
      const date = within(row).getByText('19 Sep 2026');
      const merchant = within(texts).getByText(duplicate.merchant);
      const purpose = within(texts).getByText(duplicate.purpose);
      await loadFontsOf(date, merchant, purpose);
      await expect(countLines(merchant), 'the merchant wraps').toBeGreaterThan(
        1,
      );
      await expect(countLines(purpose), 'the purpose wraps').toBeGreaterThan(1);
      await expect(countLines(date), 'the date on one line').toBe(1);
    }
  },
};

// Skipping is the default: with none kept no box is checked.
export const NoneKept: Story = {
  play: async ({ canvasElement, args }) => {
    await expectChecked(canvasElement, args.duplicates, []);
  },
};

// Each row ends with a Checkbox "Import anyway"; the kept one's alone is
// checked.
export const OneKept: Story = {
  args: { kept: [MARKET.place] },
  render: (args) => (
    <>
      <Holder data-testid="holder">
        <DuplicateList {...args} />
      </Holder>
      {[true, false].map((checked) => (
        <div
          key={String(checked)}
          data-testid={`checked-${String(checked)}`}
          hidden
        >
          <Checkbox
            checked={checked}
            label={CHOICE_LABEL}
            onChange={() => undefined}
          />
        </div>
      ))}
    </>
  ),
  play: async ({ canvasElement, args }) => {
    await expectChecked(canvasElement, args.duplicates, [MARKET.place]);
    for (const { duplicate, choice } of await findRows(
      canvasElement,
      args.duplicates,
    )) {
      const isKept = duplicate.place === MARKET.place;
      await expect(
        within(choice)
          .getByRole('checkbox')
          .isEqualNode(
            findReference(canvasElement, `checked-${String(isKept)}`),
          ),
        `${duplicate.merchant}: a Checkbox`,
      ).toBe(true);
    }
  },
};

// Of two equal ones the second is kept: its own box is checked, not the
// first's.
export const EqualOneKept: Story = {
  args: { duplicates: EQUAL_ROWS, kept: [EQUAL_CINEMA.place] },
  play: async ({ canvasElement, args }) => {
    await expectChecked(canvasElement, args.duplicates, [EQUAL_CINEMA.place]);
  },
};

// A click on an unchecked box reports the places kept so far with its own.
export const KeepByMouse: Story = {
  args: { kept: [BAKERY.place] },
  render: renderInReach,
  play: async ({ canvasElement, args }) => {
    await userEvent.click(
      await findBoxAt(canvasElement, args.duplicates, CINEMA.place),
    );
    await expectOnlyReported(canvasElement, args, [BAKERY.place, CINEMA.place]);
  },
};

// A click on a checked box reports the places kept so far without its own.
export const SkipByMouse: Story = {
  args: { kept: [BAKERY.place, MARKET.place, CINEMA.place] },
  render: renderInReach,
  play: async ({ canvasElement, args }) => {
    await userEvent.click(
      await findBoxAt(canvasElement, args.duplicates, MARKET.place),
    );
    await expectOnlyReported(canvasElement, args, [BAKERY.place, CINEMA.place]);
  },
};

// The same by keyboard: Tab goes from box to box, Space keeps the row.
export const KeepByKeyboard: Story = {
  args: { kept: [BAKERY.place] },
  render: renderInReach,
  play: async ({ canvasElement, args }) => {
    await tabToBoxAt(canvasElement, args.duplicates, CINEMA.place);
    await userEvent.keyboard(' ');
    await expectOnlyReported(canvasElement, args, [BAKERY.place, CINEMA.place]);
  },
};

// Space on a checked box skips the row again.
export const SkipByKeyboard: Story = {
  args: { kept: [BAKERY.place, MARKET.place, CINEMA.place] },
  render: renderInReach,
  play: async ({ canvasElement, args }) => {
    await tabToBoxAt(canvasElement, args.duplicates, MARKET.place);
    await userEvent.keyboard(' ');
    await expectOnlyReported(canvasElement, args, [BAKERY.place, CINEMA.place]);
  },
};

// The second of two equal ones reports its own place; the first stays kept.
export const KeepEqualOne: Story = {
  args: { duplicates: EQUAL_ROWS, kept: [CINEMA.place] },
  render: renderInReach,
  play: async ({ canvasElement, args }) => {
    await userEvent.click(
      await findBoxAt(canvasElement, args.duplicates, EQUAL_CINEMA.place),
    );
    await expectOnlyReported(canvasElement, args, [
      CINEMA.place,
      EQUAL_CINEMA.place,
    ]);
  },
};

// Skipping the second of two equal ones again leaves the first kept.
export const SkipEqualOne: Story = {
  args: {
    duplicates: EQUAL_ROWS,
    kept: [CINEMA.place, EQUAL_CINEMA.place],
  },
  render: renderInReach,
  play: async ({ canvasElement, args }) => {
    await userEvent.click(
      await findBoxAt(canvasElement, args.duplicates, EQUAL_CINEMA.place),
    );
    await expectOnlyReported(canvasElement, args, [CINEMA.place]);
  },
};

// The boxes follow kept as it changes, and each click builds on it.
export const FollowsKept: Story = {
  render: (args) => (
    <div data-testid="holder">
      <ControlledList {...args} />
    </div>
  ),
  play: async ({ canvasElement, args }) => {
    const steps = [
      { clicked: BAKERY.place, kept: [BAKERY.place] },
      { clicked: CINEMA.place, kept: [BAKERY.place, CINEMA.place] },
      { clicked: BAKERY.place, kept: [CINEMA.place] },
    ];
    for (const { clicked, kept } of steps) {
      await userEvent.click(
        await findBoxAt(canvasElement, args.duplicates, clicked),
      );
      await waitTwoFrames();
      await expect(args.onKept, 'the whole choice').toHaveBeenLastCalledWith(
        kept,
      );
      await expectChecked(canvasElement, args.duplicates, kept);
    }
  },
};

// In a narrow card, where the merchant wraps, "Import anyway" stays on one
// line. The checkbox ends the row: right of the amount and level with it, at
// the card's right padding, below its head.
export const NarrowChoice: Story = {
  args: { duplicates: [LONG] },
  beforeEach: async () => {
    await setViewport(NARROW_CHOICE.width, NARROW_CHOICE.height);
  },
  play: async ({ canvasElement, args }) => {
    const rows = await findRows(canvasElement, args.duplicates);
    const head = within(await findTable(canvasElement)).getByRole(
      'columnheader',
      { name: 'Choice' },
    );
    for (const { duplicate, texts, amount, choice } of rows) {
      const box = within(choice).getByRole('checkbox');
      const label = within(box).getByText(CHOICE_LABEL);
      const merchant = within(texts).getByText(duplicate.merchant);
      await loadFontsOf(head, merchant, amount, label);
      await expect(countLines(merchant), 'the merchant wraps').toBeGreaterThan(
        1,
      );
      await expect(countLines(label), 'the label on one line').toBe(1);

      const own = boxOf(box);
      const rowEnd = boxOf(theCard(canvasElement)).right - CARD_INSET;
      await expect(own.right, 'at the right end of the row').toBeCloseTo(
        rowEnd - CELL_PADDING,
        1,
      );
      const headText = readTextBox(head);
      await expect(headText.right, 'its head above it').toBeCloseTo(
        own.right,
        1,
      );
      await expect(own.top, 'below its head').toBeGreaterThan(headText.bottom);

      const cents = readTextBox(amount);
      await expect(own.left, 'right of the amount').toBeGreaterThan(
        cents.right,
      );
      const middle = (cents.top + cents.bottom) / 2;
      await expect(own.top, 'level with the amount').toBeLessThan(middle);
      await expect(own.bottom, 'level with the amount').toBeGreaterThan(middle);
    }
  },
};

// A long merchant without spaces wraps inside a narrow card, instead of pushing
// the table beyond it.
export const UnbrokenMerchant: Story = {
  args: { duplicates: [UNBROKEN_MERCHANT] },
  beforeEach: async () => {
    await setViewport(NARROW_CHOICE.width, NARROW_CHOICE.height);
  },
  play: async ({ canvasElement }) => {
    await expectWrapsInCard(
      canvasElement,
      UNBROKEN_MERCHANT,
      UNBROKEN_MERCHANT.merchant,
    );
  },
};

// So does a long purpose without spaces.
export const UnbrokenPurpose: Story = {
  args: { duplicates: [UNBROKEN_PURPOSE] },
  beforeEach: async () => {
    await setViewport(NARROW_CHOICE.width, NARROW_CHOICE.height);
  },
  play: async ({ canvasElement }) => {
    await expectWrapsInCard(
      canvasElement,
      UNBROKEN_PURPOSE,
      UNBROKEN_PURPOSE.purpose,
    );
  },
};

// In a wide card, with room to spare in every column, each checkbox still ends
// its row.
export const WideChoice: Story = {
  play: async ({ canvasElement, args }) => {
    for (const { duplicate, choice } of await findRows(
      canvasElement,
      args.duplicates,
    )) {
      const box = within(choice).getByRole('checkbox');
      await loadFontsOf(within(box).getByText(CHOICE_LABEL));
      const own = boxOf(box);
      const cell = boxOf(choice);
      await expect(
        own.left - cell.left,
        `${duplicate.merchant}: room beside the checkbox`,
      ).toBeGreaterThan(CELL_PADDING + 10);
      await expect(
        cell.right - own.right,
        `${duplicate.merchant}: the checkbox at the right`,
      ).toBeCloseTo(CELL_PADDING, 1);
    }
  },
};

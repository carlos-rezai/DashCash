import type { ComponentProps } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import styled from 'styled-components';
import { expect, within } from 'storybook/test';
import { readComputedColour } from '../../test-support/readComputedColour/readComputedColour.ts';
import { readHoveredStyle } from '../../test-support/readHoveredStyle/readHoveredStyle.ts';
import { theme } from '../../tokens/index.ts';
import {
  Actions,
  ActionsHeadCell,
  BodyRow,
  Cell,
  CountCell,
  HeadCell,
  MutedCountCell,
  Table,
} from './table.ts';

// The base styles of Industry's .table, written out from styles.css (.table)
// and dashcash-dark.css (.table th) over it, apart from the Theme. The mixes
// stay color-mix() strings, so each colour is compared through what Chromium
// computes for it.
// styles.css, .table th: the text colour at 60 %
const HEAD_INK = 'color-mix(in srgb, #e9f1fa 60%, transparent)';
// --color-divider: the line under the header cells
const DIVIDER = 'color-mix(in srgb, #e9f1fa 16%, transparent)';
// styles.css, .table td: the line under a cell, the text colour at 8 %
const CELL_LINE = 'color-mix(in srgb, #e9f1fa 8%, transparent)';
// styles.css, .table tbody tr:hover: the text colour at 4 %
const ROW_HOVER = 'color-mix(in srgb, #e9f1fa 4%, transparent)';
// --sb-text-muted: a muted count
const TEXT_MUTED = 'color-mix(in srgb, #e9f1fa 62%, transparent)';
const TRANSPARENT = 'transparent';

// styles.css: .table 14 px; .table th 11 px, 0.08em; both padded --space-2.
const TABLE_SIZE = '14px';
const HEAD_SIZE = '11px';
const HEAD_SPACING = 0.88;
const CELL_PADDING = 6.8;
const SIDES = ['Top', 'Right', 'Bottom', 'Left'] as const;

// CategoryList.dc.html: the column of a row's icon buttons is 72 px wide, and
// the buttons stand 2 px apart.
const ACTIONS_WIDTH = '72px';
const ACTIONS_GAP = '2px';
// The side of an invented button: two of them leave room in the 72 px.
const BUTTON_SIDE = '24px';

// Two counts of four figures, whose figures differ in width unless tabular.
const ONES = '1.111';
const EIGHTS = '8.888';

// A container with room beside every text, and one narrower than its longest
// header.
const FRAME_WIDTH = 600;
const NARROW_FRAME = 60;

// $align is left or right, and nothing else. Typecheck fails when it changes.
type Equal<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
type AlignOf<Props extends { $align?: unknown }> = NonNullable<Props['$align']>;
const LEFT_OR_RIGHT: [
  Equal<AlignOf<ComponentProps<typeof HeadCell>>, 'left' | 'right'>,
  Equal<AlignOf<ComponentProps<typeof Cell>>, 'left' | 'right'>,
] = [true, true];

// Holds the table out of the pointer's reach while its resting colours are
// read: Chromium on Linux can apply :hover without pointer movement.
const RestingFrame = styled.div`
  pointer-events: none;
`;

// Invented rows: a column aligned by default, one aligned left and one
// aligned right.
function Sample({ width = FRAME_WIDTH }: { width?: number }) {
  return (
    <RestingFrame data-testid="frame" style={{ width: `${String(width)}px` }}>
      <Table>
        <thead>
          <tr>
            <HeadCell>Name</HeadCell>
            <HeadCell $align="left">Kind</HeadCell>
            <HeadCell $align="right">Transactions this year</HeadCell>
          </tr>
        </thead>
        <tbody>
          <BodyRow>
            <Cell>Groceries</Cell>
            <Cell $align="left">Variable</Cell>
            <Cell $align="right">42</Cell>
          </BodyRow>
          <BodyRow>
            <Cell>Rent</Cell>
            <Cell $align="left">Fixed</Cell>
            <Cell $align="right">12</Cell>
          </BodyRow>
        </tbody>
      </Table>
    </RestingFrame>
  );
}

// Stands in for an icon Button, which a base style may not import.
const SampleButton = styled.button`
  width: ${BUTTON_SIDE};
  height: ${BUTTON_SIDE};
  padding: 0;
`;

// Invented rows with a count and a row of two buttons, under the head cell of
// the buttons' column.
function ActionsSample() {
  return (
    <RestingFrame style={{ width: `${String(FRAME_WIDTH)}px` }}>
      <Table>
        <thead>
          <tr>
            <HeadCell>Name</HeadCell>
            <HeadCell $align="right">Transactions</HeadCell>
            {/* A td: an empty cell heads nothing, so it needs no name. */}
            <ActionsHeadCell as="td" data-testid="actions-head" />
          </tr>
        </thead>
        <tbody>
          {[
            ['Groceries', ONES],
            ['Rent', EIGHTS],
          ].map(([name, count]) => (
            <BodyRow key={name}>
              <Cell>{name}</Cell>
              <CountCell>{count}</CountCell>
              <Cell data-testid="actions-cell">
                <Actions>
                  <SampleButton type="button" aria-label="Edit" />
                  <SampleButton type="button" aria-label="Delete" />
                </Actions>
              </Cell>
            </BodyRow>
          ))}
        </tbody>
      </Table>
    </RestingFrame>
  );
}

// An invented row with a muted count.
function MutedCountSample() {
  return (
    <RestingFrame style={{ width: `${String(FRAME_WIDTH)}px` }}>
      <Table>
        <tbody>
          <BodyRow>
            <Cell>Groceries</Cell>
            <MutedCountCell>{ONES}</MutedCountCell>
          </BodyRow>
        </tbody>
      </Table>
    </RestingFrame>
  );
}

function box(element: Element): DOMRect {
  return element.getBoundingClientRect();
}

// The range over an element's text, to measure the text apart from its cell.
function textOf(element: Element): Range {
  const range = document.createRange();
  range.selectNodeContents(element);
  return range;
}

async function expectTextAt(
  cell: HTMLElement,
  side: 'left' | 'right',
): Promise<void> {
  const text = textOf(cell).getBoundingClientRect();
  const free = box(cell).width - 2 * CELL_PADDING - text.width;
  const name = cell.textContent;
  await expect(free, `${name}: room beside the text`).toBeGreaterThan(10);
  if (side === 'left') {
    await expect(text.left, `${name} at the left`).toBeCloseTo(
      box(cell).left + CELL_PADDING,
      1,
    );
  } else {
    await expect(text.right, `${name} at the right`).toBeCloseTo(
      box(cell).right - CELL_PADDING,
      1,
    );
  }
}

const meta = {
  title: 'Styles/table',
  render: () => <Sample />,
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

// The table spans its container and sets its text in 14 px; its borders are
// collapsed, so no gap is left around or between the cells.
export const FullWidth: Story = {
  play: async ({ canvas }) => {
    const table = canvas.getByRole('table');
    const name = canvas.getByRole('columnheader', { name: 'Name' });
    const kind = canvas.getByRole('columnheader', { name: 'Kind' });
    const groceries = canvas.getByRole('cell', { name: 'Groceries' });

    await expect(box(table).width, 'full width').toBeCloseTo(FRAME_WIDTH, 1);
    await expect(getComputedStyle(groceries).fontSize, 'text size').toBe(
      TABLE_SIZE,
    );
    await expect(box(name).left, 'no gap at the edge').toBeCloseTo(
      box(table).left,
      1,
    );
    await expect(box(kind).left, 'no gap between cells').toBeCloseTo(
      box(name).right,
      1,
    );
  },
};

// Every header cell: 11 px, upper case, letter-spaced, 60 % ink, padded, with
// the divider below.
export const HeaderCells: Story = {
  play: async ({ canvas }) => {
    const headers = canvas.getAllByRole('columnheader');
    await expect(headers).toHaveLength(3);
    for (const header of headers) {
      const name = header.textContent;
      const style = getComputedStyle(header);
      await expect(header.matches(':hover'), `${name} hovered`).toBe(false);
      await expect(style.fontSize, `${name} size`).toBe(HEAD_SIZE);
      // innerText is the text as it is shown, its case included.
      await expect(header.innerText, `${name} in upper case`).toBe(
        name.toUpperCase(),
      );
      await expect(
        Number.parseFloat(style.letterSpacing),
        `${name} letter spacing`,
      ).toBeCloseTo(HEAD_SPACING, 3);
      await expect(style.color, `${name} ink`).toBe(
        readComputedColour(HEAD_INK),
      );
      for (const side of SIDES) {
        await expect(style[`padding${side}`], `${name} ${side} padding`).toBe(
          `${String(CELL_PADDING)}px`,
        );
      }
      await expect(style.borderBottomWidth, `${name} divider`).toBe('1px');
      await expect(style.borderBottomStyle, `${name} divider style`).toBe(
        'solid',
      );
      await expect(style.borderBottomColor, `${name} divider colour`).toBe(
        readComputedColour(DIVIDER),
      );
    }
  },
};

// In a table narrower than its header's text, the header stays on one line.
export const NarrowTable: Story = {
  render: () => <Sample width={NARROW_FRAME} />,
  play: async ({ canvas }) => {
    const header = canvas.getByRole('columnheader', {
      name: 'Transactions this year',
    });
    // A range has one rectangle per line of its text.
    await expect(textOf(header).getClientRects(), 'one line').toHaveLength(1);
  },
};

// Every cell: padded, with the 8 % line below.
export const Cells: Story = {
  play: async ({ canvas }) => {
    const cells = canvas.getAllByRole('cell');
    await expect(cells).toHaveLength(6);
    for (const cell of cells) {
      const name = cell.textContent;
      const style = getComputedStyle(cell);
      await expect(cell.matches(':hover'), `${name} hovered`).toBe(false);
      for (const side of SIDES) {
        await expect(style[`padding${side}`], `${name} ${side} padding`).toBe(
          `${String(CELL_PADDING)}px`,
        );
      }
      await expect(style.borderBottomWidth, `${name} line`).toBe('1px');
      await expect(style.borderBottomStyle, `${name} line style`).toBe('solid');
      await expect(style.borderBottomColor, `${name} line colour`).toBe(
        readComputedColour(CELL_LINE),
      );
    }
  },
};

// A header cell and a cell set their text at the left unless told otherwise,
// and at the right when aligned right.
export const Alignment: Story = {
  play: async ({ canvas }) => {
    await expect(LEFT_OR_RIGHT.every(Boolean)).toBe(true);
    for (const [role, name, side] of [
      ['columnheader', 'Name', 'left'],
      ['columnheader', 'Kind', 'left'],
      ['columnheader', 'Transactions this year', 'right'],
      ['cell', 'Groceries', 'left'],
      ['cell', 'Variable', 'left'],
      ['cell', '42', 'right'],
    ] as const) {
      await expectTextAt(canvas.getByRole(role, { name }), side);
    }
  },
};

// A count cell is a cell with its text at the right, in figures of one width,
// so 1.111 is as wide as 8.888.
export const CountCells: Story = {
  render: () => <ActionsSample />,
  play: async ({ canvas }) => {
    const ones = canvas.getByRole('cell', { name: ONES });
    const eights = canvas.getByRole('cell', { name: EIGHTS });
    for (const cell of [ones, eights]) {
      await expectTextAt(cell, 'right');
      await expect(
        getComputedStyle(cell).borderBottomColor,
        `${cell.textContent}: the line of a cell`,
      ).toBe(readComputedColour(CELL_LINE));
    }
    await expect(
      textOf(ones).getBoundingClientRect().width,
      'tabular figures',
    ).toBeCloseTo(textOf(eights).getBoundingClientRect().width, 1);
  },
};

// A muted count cell is a count cell in the muted text colour.
export const MutedCountCells: Story = {
  render: () => <MutedCountSample />,
  play: async ({ canvas }) => {
    const cell = canvas.getByRole('cell', { name: ONES });
    await expectTextAt(cell, 'right');
    await expect(cell.matches(':hover'), 'hovered').toBe(false);
    await expect(getComputedStyle(cell).color, 'muted').toBe(
      readComputedColour(TEXT_MUTED),
    );
  },
};

// The head cell above the buttons is a header cell 72 px wide, the Token
// size.tableActionsWidth, however much room the table has.
export const ActionsHead: Story = {
  render: () => <ActionsSample />,
  play: async ({ canvas }) => {
    const head = canvas.getByTestId('actions-head');
    await expect(box(head).width, 'the width').toBeCloseTo(
      Number.parseFloat(ACTIONS_WIDTH),
      1,
    );
    await expect(
      getComputedStyle(head).borderBottomColor,
      'the divider of a header cell',
    ).toBe(readComputedColour(DIVIDER));
    await expect(theme.size.tableActionsWidth, 'the Token').toBe(ACTIONS_WIDTH);
    await expect(theme.size, 'the old name').not.toHaveProperty(
      'categoryListActionsWidth',
    );
  },
};

// A row's buttons stand at the right edge of their cell, 2 px apart, the Token
// space.tableActionsGap.
export const ActionsRow: Story = {
  render: () => <ActionsSample />,
  play: async ({ canvas }) => {
    const cells = canvas.getAllByTestId('actions-cell');
    await expect(cells).toHaveLength(2);
    for (const cell of cells) {
      const [edit, remove] = within(cell).getAllByRole('button');
      if (edit === undefined || remove === undefined) {
        throw new Error('fewer than two buttons');
      }
      await expect(box(remove).right, 'at the right edge').toBeCloseTo(
        box(cell).right - CELL_PADDING,
        1,
      );
      await expect(
        box(remove).left - box(edit).right,
        'between the buttons',
      ).toBeCloseTo(Number.parseFloat(ACTIONS_GAP), 1);
    }
    await expect(theme.space.tableActionsGap, 'the Token').toBe(ACTIONS_GAP);
    await expect(theme.space, 'the old name').not.toHaveProperty(
      'categoryListActionsGap',
    );
  },
};

// Under the pointer a body row takes the text colour at 4 %, the Token
// color.tableRowHover; the header row takes nothing.
export const RowHover: Story = {
  play: async ({ canvas }) => {
    const [headRow, bodyRow] = canvas.getAllByRole('row');
    if (headRow === undefined || bodyRow === undefined) {
      throw new Error('no header row or no body row');
    }
    await expect(bodyRow.matches(':hover'), 'hovered').toBe(false);
    await expect(
      getComputedStyle(bodyRow).backgroundColor,
      'no tint at rest',
    ).toBe(readComputedColour(TRANSPARENT));
    await expect(
      readHoveredStyle(bodyRow, (style) => style.backgroundColor),
      'the tint',
    ).toBe(readComputedColour(ROW_HOVER));
    await expect(theme.color.tableRowHover, 'the Token').toBe(ROW_HOVER);
    await expect(
      readHoveredStyle(headRow, (style) => style.backgroundColor),
      'no tint on the header row',
    ).toBe(readComputedColour(TRANSPARENT));
  },
};

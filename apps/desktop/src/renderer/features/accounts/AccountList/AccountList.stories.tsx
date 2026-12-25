import type { ComponentProps, ReactNode } from 'react';
import type { Channel } from '@dashcash/contract';
import type { Meta, StoryObj } from '@storybook/react-vite';
import styled from 'styled-components';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { Snackbar } from '../../../components/Snackbar/Snackbar.tsx';
import { SnackbarsProvider } from '../../../hooks/useSnackbars/useSnackbars.tsx';
import { TodayProvider } from '../../../hooks/useToday/useToday.ts';
import { Icon } from '../../../primitives/Icon/Icon.tsx';
import { chooseOption } from '../../../test-support/chooseOption/chooseOption.ts';
import { expectFocusRing } from '../../../test-support/expectFocusRing/expectFocusRing.ts';
import {
  installFakeAccounts,
  SAMPLE_ACCOUNTS,
} from '../../../test-support/fakeAccounts/fakeAccounts.ts';
import type { FakeBridge } from '../../../test-support/fakeBridge/fakeBridge.ts';
import { findNotifications } from '../../../test-support/findNotifications/findNotifications.ts';
import { findReference } from '../../../test-support/findReference/findReference.ts';
import { Notifications } from '../../../test-support/Notifications/Notifications.tsx';
import { readComputedColour } from '../../../test-support/readComputedColour/readComputedColour.ts';
import { readFirstFamily } from '../../../test-support/readFirstFamily/readFirstFamily.ts';
import { readHoveredStyle } from '../../../test-support/readHoveredStyle/readHoveredStyle.ts';
import { readTexts } from '../../../test-support/readTexts/readTexts.ts';
import { setViewport } from '../../../test-support/setViewport/setViewport.ts';
import { waitForSnackbars } from '../../../test-support/waitForSnackbars/waitForSnackbars.ts';
import { theme } from '../../../tokens/index.ts';
import { AccountCard } from '../AccountCard/AccountCard.tsx';
import { AccountsProvider } from '../useAccounts/useAccounts.tsx';
import { AccountList } from './AccountList.tsx';

// The colours a reader sees, written out from dashcash-dark.css and
// AccountList.dc.html, apart from the Theme. The mixes stay color-mix()
// strings, so each colour is compared through what Chromium computes for it.
// --color-neutral-400: the tile's dashed border at rest
const NEUTRAL_400 = '#5b6a7a';
// --color-accent: the tile's border under the pointer
const ACCENT = '#749dc4';
// --color-text: the tile's text and icon under the pointer
const INK = '#e9f1fa';
// --sb-text-muted: the tile's text and icon at rest
const TEXT_MUTED = 'color-mix(in srgb, #e9f1fa 62%, transparent)';
// --sb-text-faint: the tile's second line
const TEXT_FAINT = 'color-mix(in srgb, #e9f1fa 60%, transparent)';
// --sb-hover: the tile's fill under the pointer
const HOVER_FILL = 'color-mix(in srgb, #e9f1fa 6%, transparent)';
const TRANSPARENT = 'transparent';

// AccountList.dc.html: the grid's column minimum and its --space-6 gaps
// (20.4 px at 0.85x density); the tile's least height, 1 px border, 22 px
// plus, 18 px heading and 12 px line, 10 px apart.
const COLUMN_MIN = 300;
const GAP = 20.4;
const TILE_MIN_HEIGHT = 330;
const BORDER = '1px';
const PLUS_SIZE = 22;
const HEADING_FONT_SIZE = '18px';
const HEADING_FONT_WEIGHT = '600';
const LINE_FONT_SIZE = '12px';
const TILE_GAP = 10;
// The body's line-height 1.55 that the tile's two spans inherit through the
// button's `font: inherit`: 18 px and 12 px lines, as boxes.
const HEADING_BOX_HEIGHT = 27.9;
const LINE_BOX_HEIGHT = 18.6;

// The ticket's Tokens for the two new values, exactly.
const COLUMN_MIN_TOKEN = '300px';
const TILE_MIN_HEIGHT_TOKEN = '330px';

// AccountList.dc.html's preview frame.
const PREVIEW = { width: 1160, height: 720 };
// Tall enough that the grid never scrolls while its columns are measured.
const TALL = 2400;
// Grid widths on either side of each column count's least width: two columns
// need 2 x 300 + 20.4 = 620.4 px, three need 3 x 300 + 2 x 20.4 = 940.8 px.
const GRID_WIDTHS: readonly { width: number; columns: number }[] = [
  { width: 610, columns: 1 },
  { width: 630, columns: 2 },
  { width: 935, columns: 2 },
  { width: 945, columns: 3 },
];

// Today in every Story: 26 Oct 2026, local midnight.
const TODAY = new Date(2026, 9, 26);

const TILE_HEADING = 'New account';
const TILE_LINE = 'Income, spending, savings, credit card or mortgage';
const TILE_NAME = /^New account/;
// D2: the read error's title.
const READ_ERROR = "Couldn't load your accounts";
const OPEN_DETAILS = 'Open details';
const EDIT = 'Edit';

// AccountFormModal.dc.html: the create form's title and its two buttons.
const FORM_TITLE = 'New account';
const CREATE = 'Create account';
const CANCEL = 'Cancel';
const NAME_LABEL = 'Name';
const TYPE_LABEL = 'Type';
const BALANCE_LABEL = 'Balance today';

// The account the user creates: invented, with the Fake bridge's first id.
const CREATED_ID = 'a101';
const CREATED_NAME = 'Invented Tagesgeld';
const CREATED_TYPE = 'Savings';
const CREATED_BALANCE = '1.529,60';

// AccountFormModal.dc.html: the edit form's title, its primary and the Goal's
// label for a spending account.
const EDIT_TITLE = 'Edit account';
const SAVE_CHANGES = 'Save changes';
const GOAL_LABEL = 'Goal · grow by per month';

// The account edited from its card, not the first one: Sparkasse Giro, as the
// edit form shows it (formatCentsForInput of its Balance today and Goal).
const EDITED_ID = 'sparkasse';
const EDITED_VALUES = {
  name: 'Sparkasse Giro',
  type: 'spending',
  balance: '1.529,60',
  goal: '50,00',
};
// What the user enters instead, invented, and the balance as the card shows
// it (with a no-break space).
const NEW_NAME = 'Invented Girokonto';
const NEW_BALANCE = '2.040,15';
const SHOWN_NEW_BALANCE = '2.040,15\u00a0€';

// The title of the error a refused save shows.
const UPDATE_ERROR = "Couldn't save the changes";

// AccountFormModal.dc.html: the edit form's Delete, the confirmation's title
// and its danger button.
const DELETE = 'Delete';
const DELETE_TITLE = 'Delete account';
const DELETE_ACCOUNT = 'Delete account';
// The confirmation has no Cancel; the modal's own button closes it.
const CLOSE = 'Close';

// SPEC section 3: AccountList's one prop, required, taking the account's id.
// Typecheck fails when it goes, another is added, or it turns optional.
type AccountListProps = ComponentProps<typeof AccountList>;
type Exactly<Actual, Expected> = [Actual] extends [Expected]
  ? [Expected] extends [Actual]
    ? true
    : false
  : false;
const ONLY_ON_OPEN_ACCOUNT: Exactly<keyof AccountListProps, 'onOpenAccount'> =
  true;
const ON_OPEN_ACCOUNT_IS_REQUIRED: object extends Pick<
  AccountListProps,
  'onOpenAccount'
>
  ? false
  : true = true;
const ON_OPEN_ACCOUNT_TAKES_THE_ID: Exactly<
  AccountListProps['onOpenAccount'],
  (id: string) => void
> = true;

function noop(): void {
  // A reference card is never clicked.
}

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

// The New account tile, once the provider has read the accounts.
async function findTile(canvasElement: HTMLElement): Promise<HTMLElement> {
  return within(theHolder(canvasElement)).findByRole('button', {
    name: TILE_NAME,
  });
}

// The grid: the element that holds the tile.
function gridOf(tile: HTMLElement): HTMLElement {
  const grid = tile.parentElement;
  if (grid === null) {
    throw new Error('no grid');
  }
  return grid;
}

function theSvg(element: Element): SVGElement {
  const svg = element.querySelector('svg');
  if (svg === null) {
    throw new Error('no icon');
  }
  return svg;
}

function middleX(box: DOMRect): number {
  return (box.left + box.right) / 2;
}

// Two animation frames: a render React scheduled at the time has painted.
async function waitTwoFrames(): Promise<void> {
  for (let frame = 0; frame < 2; frame += 1) {
    await new Promise((resolve) => {
      requestAnimationFrame(resolve);
    });
  }
}

// The width of each column of a grid this wide: as many columns of at least
// COLUMN_MIN as fit with their gaps, sharing the rest alike.
function columnsFor(width: number): { columns: number; column: number } {
  const columns = Math.max(1, Math.floor((width + GAP) / (COLUMN_MIN + GAP)));
  return { columns, column: (width - (columns - 1) * GAP) / columns };
}

// Sizes the window so the grid is this wide: the window first at the width,
// then wider by whatever the canvas keeps beside the grid.
async function sizeGridTo(grid: HTMLElement, width: number): Promise<void> {
  await setViewport(width, TALL);
  const beside = window.innerWidth - grid.getBoundingClientRect().width;
  if (Math.round(beside) !== 0) {
    await setViewport(width + Math.round(beside), TALL);
  }
  await waitTwoFrames();
}

// The grid's items sit in columns of the computed width, left to right and
// row by row, with GAP between columns and between rows.
async function expectColumns(
  grid: HTMLElement,
  columns: number,
): Promise<void> {
  const box = grid.getBoundingClientRect();
  const expected = columnsFor(box.width);
  await expect(expected.columns, 'columns').toBe(columns);
  const items = [...grid.children];
  let rowTop = box.top;
  let rowBottom = box.top;
  for (const [index, item] of items.entries()) {
    const itemBox = item.getBoundingClientRect();
    const column = index % columns;
    if (column === 0 && index > 0) {
      await expect(
        itemBox.top - rowBottom,
        `row gap before ${String(index)}`,
      ).toBeCloseTo(GAP, 1);
      rowTop = itemBox.top;
    }
    await expect(itemBox.top, `item ${String(index)} on its row`).toBeCloseTo(
      rowTop,
      1,
    );
    await expect(itemBox.width, `item ${String(index)} width`).toBeCloseTo(
      expected.column,
      1,
    );
    await expect(
      itemBox.left - box.left,
      `item ${String(index)} left`,
    ).toBeCloseTo(column * (expected.column + GAP), 1);
    rowBottom =
      column === 0 ? itemBox.bottom : Math.max(rowBottom, itemBox.bottom);
  }
}

// The create form, once the tile has opened it, named by its title.
async function findForm(canvasElement: HTMLElement): Promise<HTMLElement> {
  await waitFor(async () => {
    await expect(
      within(canvasElement).queryByRole('dialog', { name: FORM_TITLE }),
      'the tile opened the create form',
    ).not.toBeNull();
  });
  return within(canvasElement).getByRole('dialog', { name: FORM_TITLE });
}

// The modal has closed.
async function expectNoForm(canvasElement: HTMLElement): Promise<void> {
  await waitFor(async () => {
    await expect(
      within(canvasElement).queryByRole('dialog'),
      'the modal closed',
    ).toBeNull();
  });
}

// The items of the grid, in order.
function itemsOf(canvasElement: HTMLElement): Element[] {
  const tile = within(theHolder(canvasElement)).getByRole('button', {
    name: TILE_NAME,
  });
  return [...gridOf(tile).children];
}

// How many accounts:create requests the Fake bridge recorded.
function countCreates(): number {
  return (bridge?.requests ?? []).filter(
    (request) => request.channel === 'accounts:create',
  ).length;
}

// The accounts:update requests the Fake bridge recorded.
function updatesSent(): unknown[] {
  return (bridge?.requests ?? []).filter(
    (request) => request.channel === 'accounts:update',
  );
}

// The accounts:delete requests the Fake bridge recorded.
function deletesSent(): unknown[] {
  return (bridge?.requests ?? []).filter(
    (request) => request.channel === 'accounts:delete',
  );
}

// Where the edited account's card stands in the grid: its place among the
// sample accounts.
function editedIndex(): number {
  const index = SAMPLE_ACCOUNTS.findIndex(
    (account) => account.id === EDITED_ID,
  );
  if (index < 1) {
    throw new Error('the edited account is missing or first');
  }
  return index;
}

// The edited account's card, at its place in the grid.
function editedCard(canvasElement: HTMLElement): HTMLElement {
  const card = itemsOf(canvasElement)[editedIndex()];
  if (!(card instanceof HTMLElement)) {
    throw new Error('no edited card');
  }
  return card;
}

// Presses Edit on the edited account's card and returns the edit form, once
// it has opened, named by its title.
async function openEdit(canvasElement: HTMLElement): Promise<HTMLElement> {
  await userEvent.click(
    within(editedCard(canvasElement)).getByRole('button', { name: EDIT }),
  );
  await waitFor(async () => {
    await expect(
      within(canvasElement).queryByRole('dialog', { name: EDIT_TITLE }),
      "Edit opened the account's edit form",
    ).not.toBeNull();
  });
  return within(canvasElement).getByRole('dialog', { name: EDIT_TITLE });
}

// The sample accounts, with the requests on this Channel held until
// finishWrite lets them go.
function holdWritesOn(channel: Channel): () => void {
  return () => {
    bridge = installFakeAccounts(SAMPLE_ACCOUNTS, { pending: [channel] });
  };
}

// Lets the write held on this Channel finish, and returns once the list has
// been read again and painted.
async function finishWrite(channel: Channel): Promise<void> {
  bridge?.release(channel);
  await waitFor(async () => {
    await expect(
      (bridge?.requests ?? []).filter(
        (request) => request.channel === 'accounts:list',
      ),
      'read again',
    ).toHaveLength(2);
  });
  await waitTwoFrames();
}

// Every item of the grid equals its copy taken before, node for node.
async function expectGridAsBefore(
  canvasElement: HTMLElement,
  before: Node[],
): Promise<void> {
  const items = itemsOf(canvasElement);
  await expect(items.length, 'as many items').toBe(before.length);
  for (const [index, item] of items.entries()) {
    await expect(
      item.isEqualNode(before[index] ?? null),
      `item ${String(index)} as it was`,
    ).toBe(true);
  }
}

function renderWithProviders(content: ReactNode) {
  return (
    <TodayProvider today={TODAY}>
      <SnackbarsProvider>
        <AccountsProvider>
          {content}
          {/* What AccountList.dc.html draws, for the comparison; never shown. */}
          {[...SAMPLE_ACCOUNTS.map((account) => account.id), CREATED_ID].map(
            (id) => (
              <div hidden key={id} data-testid={`card-${id}`}>
                <AccountCard accountId={id} onOpen={noop} onEdit={noop} />
              </div>
            ),
          )}
          <div hidden data-testid="plus-reference">
            <Icon glyph="plus" size={PLUS_SIZE} />
          </div>
          <div hidden data-testid="error-reference">
            <Snackbar tone="error" title={READ_ERROR} />
          </div>
        </AccountsProvider>
      </SnackbarsProvider>
    </TodayProvider>
  );
}

// The list with the app's snackbar stack beside it, for what a write shows.
function renderWithNotifications(args: AccountListProps) {
  return renderWithProviders(
    <>
      <Holder data-testid="holder" data-resting="">
        <AccountList {...args} />
      </Holder>
      <Notifications />
    </>,
  );
}

const meta = {
  title: 'Features/AccountList',
  component: AccountList,
  parameters: { layout: 'fullscreen' },
  render: (args) =>
    renderWithProviders(
      <Holder data-testid="holder" data-resting="">
        <AccountList {...args} />
      </Holder>,
    ),
  args: { onOpenAccount: fn() },
  beforeEach: async () => {
    bridge = installFakeAccounts(SAMPLE_ACCOUNTS);
    await setViewport(PREVIEW.width, PREVIEW.height);
  },
} satisfies Meta<typeof AccountList>;

export default meta;

type Story = StoryObj<typeof meta>;

// While the read is pending the list renders nothing: no tile, no card, no
// error.
export const Loading: Story = {
  beforeEach: () => {
    bridge = installFakeAccounts(SAMPLE_ACCOUNTS, {
      pending: ['accounts:list'],
    });
  },
  play: async ({ canvasElement }) => {
    await expect(ONLY_ON_OPEN_ACCOUNT).toBe(true);
    await expect(ON_OPEN_ACCOUNT_IS_REQUIRED).toBe(true);
    await expect(ON_OPEN_ACCOUNT_TAKES_THE_ID).toBe(true);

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
  },
};

// A failed read shows the error Snackbar instead of the grid: tone error, the
// title alone, an alert with no close button, as wide as the list and in its
// flow; no card and no tile, so nobody creates an account while the existing
// ones cannot be read.
export const FailedRead: Story = {
  beforeEach: () => {
    bridge = installFakeAccounts(SAMPLE_ACCOUNTS, {
      failing: ['accounts:list'],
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
    await expect(
      within(holder).queryAllByRole('button'),
      'no close button, no tile, no card button',
    ).toEqual([]);
    await expect(readTexts(holder), 'the title and nothing else').toEqual([
      READ_ERROR,
    ]);
    for (const account of SAMPLE_ACCOUNTS) {
      await expect(
        within(holder).queryByText(account.name),
        `no card for ${account.name}`,
      ).toBeNull();
    }
    await expect(
      within(holder).queryByText(TILE_HEADING),
      'no tile',
    ).toBeNull();

    // Instead of the grid: the Snackbar is the list's one element, in the
    // page flow at the list's corner, as wide as the list.
    await expect(holder.childElementCount, 'one element').toBe(1);
    await expect(holder.firstElementChild === alert, 'the Snackbar').toBe(true);
    const holderBox = holder.getBoundingClientRect();
    const alertBox = alert.getBoundingClientRect();
    await expect(alertBox.top, 'in the flow, top').toBeCloseTo(
      holderBox.top,
      1,
    );
    await expect(alertBox.left, 'in the flow, left').toBeCloseTo(
      holderBox.left,
      1,
    );
    await expect(alertBox.width, 'as wide as the list').toBeCloseTo(
      holderBox.width,
      1,
    );
  },
};

// No accounts: the tile alone, at rest. A dashed neutral-400 hairline, no
// fill, the pointer cursor, at least 330 px high and one column wide; the 22
// px plus, "New account" in the heading font 18 px 600 and the faint 12 px
// line, centred, 10 px apart, in the muted text colour.
export const Empty: Story = {
  beforeEach: () => {
    bridge = installFakeAccounts([]);
  },
  play: async ({ canvasElement }) => {
    const tile = await findTile(canvasElement);
    const holder = theHolder(canvasElement);
    await expect(holder.hasAttribute('data-resting'), 'held at rest').toBe(
      true,
    );
    const grid = gridOf(tile);
    await expect([...grid.children], 'the tile alone').toEqual([tile]);
    await expect(within(holder).queryByRole('alert'), 'no error').toBeNull();
    await expect(readTexts(holder), 'every text').toEqual([
      TILE_HEADING,
      TILE_LINE,
    ]);
    await expect(theme.size.accountListTileMinHeight, 'the Token').toBe(
      TILE_MIN_HEIGHT_TOKEN,
    );

    // Its box: one column of the grid, auto-fill keeping the empty columns,
    // and at least 330 px high.
    const gridBox = grid.getBoundingClientRect();
    const tileBox = tile.getBoundingClientRect();
    await expect(tileBox.left, 'tile left').toBeCloseTo(gridBox.left, 1);
    await expect(tileBox.width, 'one column wide').toBeCloseTo(
      columnsFor(gridBox.width).column,
      1,
    );
    await expect(tileBox.height, 'tile height').toBeCloseTo(TILE_MIN_HEIGHT, 1);

    // The frame at rest.
    await expect(tile.matches(':hover'), 'tile hovered').toBe(false);
    const style = getComputedStyle(tile);
    for (const side of ['Top', 'Right', 'Bottom', 'Left'] as const) {
      await expect(style[`border${side}Style`], `${side} style`).toBe('dashed');
      await expect(style[`border${side}Width`], `${side} width`).toBe(BORDER);
      await expect(style[`border${side}Color`], `${side} colour`).toBe(
        readComputedColour(NEUTRAL_400),
      );
    }
    await expect(style.backgroundColor, 'no fill').toBe(
      readComputedColour(TRANSPARENT),
    );
    await expect(style.cursor, 'pointer cursor').toBe('pointer');

    // The plus: Icon plus 22, muted.
    const plus = theSvg(tile);
    await expect(
      plus.isEqualNode(findReference(canvasElement, 'plus-reference')),
      'the plus',
    ).toBe(true);
    const plusBox = plus.getBoundingClientRect();
    await expect(plusBox.width, 'plus width').toBeCloseTo(PLUS_SIZE, 1);
    await expect(plusBox.height, 'plus height').toBeCloseTo(PLUS_SIZE, 1);
    await expect(getComputedStyle(plus).color, 'plus colour').toBe(
      readComputedColour(TEXT_MUTED),
    );

    // "New account": the heading font, 18 px 600, muted.
    const heading = within(tile).getByText(TILE_HEADING);
    const headingStyle = getComputedStyle(heading);
    await expect(readFirstFamily(headingStyle), 'heading font').toBe(
      'Barlow Condensed',
    );
    await expect(headingStyle.fontSize, 'heading size').toBe(HEADING_FONT_SIZE);
    await expect(headingStyle.fontWeight, 'heading weight').toBe(
      HEADING_FONT_WEIGHT,
    );
    await expect(headingStyle.color, 'heading colour').toBe(
      readComputedColour(TEXT_MUTED),
    );

    // The line: Barlow 12 px, faint.
    const line = within(tile).getByText(TILE_LINE);
    const lineStyle = getComputedStyle(line);
    await expect(readFirstFamily(lineStyle), 'line font').toBe('Barlow');
    await expect(lineStyle.fontSize, 'line size').toBe(LINE_FONT_SIZE);
    await expect(lineStyle.color, 'line colour').toBe(
      readComputedColour(TEXT_FAINT),
    );

    // Stacked, centred both ways, 10 px apart.
    const headingBox = heading.getBoundingClientRect();
    const lineBox = line.getBoundingClientRect();
    await expect(headingBox.height, 'heading line height').toBeCloseTo(
      HEADING_BOX_HEIGHT,
      1,
    );
    await expect(lineBox.height, 'line line height').toBeCloseTo(
      LINE_BOX_HEIGHT,
      1,
    );
    for (const [name, box] of [
      ['plus', plusBox],
      ['heading', headingBox],
      ['line', lineBox],
    ] as const) {
      await expect(middleX(box), `${name} centred`).toBeCloseTo(
        middleX(tileBox),
        1,
      );
    }
    await expect(
      headingBox.top - plusBox.bottom,
      'plus to heading',
    ).toBeCloseTo(TILE_GAP, 1);
    await expect(
      lineBox.top - headingBox.bottom,
      'heading to line',
    ).toBeCloseTo(TILE_GAP, 1);
    await expect(plusBox.top - tileBox.top, 'centred vertically').toBeCloseTo(
      tileBox.bottom - lineBox.bottom,
      1,
    );
  },
};

// The five sample accounts in creation order, one AccountCard each, then the
// tile last; no error.
export const FiveAccounts: Story = {
  play: async ({ canvasElement }) => {
    const tile = await findTile(canvasElement);
    const holder = theHolder(canvasElement);
    const grid = gridOf(tile);
    const items = [...grid.children];
    await expect(items, 'five cards and the tile').toHaveLength(
      SAMPLE_ACCOUNTS.length + 1,
    );
    for (const [index, account] of SAMPLE_ACCOUNTS.entries()) {
      await expect(
        items[index]?.isEqualNode(
          findReference(canvasElement, `card-${account.id}`),
        ),
        `card ${String(index)} is ${account.name}'s AccountCard`,
      ).toBe(true);
    }
    await expect(items.at(-1) === tile, 'the tile last').toBe(true);
    await expect(within(holder).queryByRole('alert'), 'no error').toBeNull();
  },
};

// The grid at four widths around its column counts' least widths: columns of
// at least 300 px sharing the width alike, 20.4 px (--space-6) between columns
// and between rows. The Token holds 300 px exactly.
export const GridColumns: Story = {
  play: async ({ canvasElement }) => {
    await expect(theme.size.accountListColumnMin, 'the Token').toBe(
      COLUMN_MIN_TOKEN,
    );
    const grid = gridOf(await findTile(canvasElement));
    for (const { width, columns } of GRID_WIDTHS) {
      await sizeGridTo(grid, width);
      await expect(
        grid.getBoundingClientRect().width,
        `the grid ${String(width)} px wide`,
      ).toBeCloseTo(width, 1);
      await expectColumns(grid, columns);
    }
  },
};

// Under the pointer the tile takes the accent border, the ink text and icon
// and the --sb-hover fill (AccountList.dc.html, style-hover).
export const TileHover: Story = {
  beforeEach: () => {
    bridge = installFakeAccounts([]);
  },
  play: async ({ canvasElement }) => {
    const tile = await findTile(canvasElement);
    release(canvasElement);
    const hovered = readHoveredStyle(tile, (style) => ({
      borders: [
        style.borderTopColor,
        style.borderRightColor,
        style.borderBottomColor,
        style.borderLeftColor,
      ],
      color: style.color,
      backgroundColor: style.backgroundColor,
    }));
    await expect(hovered.borders, 'accent border').toEqual(
      Array.from({ length: 4 }, () => readComputedColour(ACCENT)),
    );
    await expect(hovered.color, 'ink text').toBe(readComputedColour(INK));
    await expect(hovered.backgroundColor, 'hover fill').toBe(
      readComputedColour(HOVER_FILL),
    );
    const heading = within(tile).getByText(TILE_HEADING);
    await expect(
      readHoveredStyle(heading, (style) => style.color),
      'ink heading',
    ).toBe(readComputedColour(INK));
    await expect(
      readHoveredStyle(theSvg(tile), (style) => style.color),
      'ink plus',
    ).toBe(readComputedColour(INK));
  },
};

// The keyboard reaches the tile, which shows the focus ring.
export const TileFocus: Story = {
  beforeEach: () => {
    bridge = installFakeAccounts([]);
  },
  play: async ({ canvasElement }) => {
    const tile = await findTile(canvasElement);
    release(canvasElement);
    await userEvent.tab();
    await expectFocusRing(tile);
  },
};

// A click on a card reports onOpenAccount with its id, and so does its Open
// details; its Edit does not.
export const OpeningACard: Story = {
  play: async ({ args, canvasElement }) => {
    await findTile(canvasElement);
    release(canvasElement);
    const holder = theHolder(canvasElement);
    const [, sparkasse, , card, darlehen] = SAMPLE_ACCOUNTS;
    if (
      sparkasse === undefined ||
      card === undefined ||
      darlehen === undefined
    ) {
      throw new Error('fewer sample accounts');
    }

    await userEvent.click(within(holder).getByText(sparkasse.name));
    await expect(args.onOpenAccount).toHaveBeenCalledTimes(1);
    await expect(args.onOpenAccount).toHaveBeenLastCalledWith(sparkasse.id);

    // The grid item that shows the account's name.
    const cardOf = (name: string): HTMLElement => {
      const tile = within(holder).getByRole('button', { name: TILE_NAME });
      const item = [...gridOf(tile).children].find(
        (element) =>
          element instanceof HTMLElement &&
          within(element).queryByText(name) !== null,
      );
      if (!(item instanceof HTMLElement)) {
        throw new Error(`no card ${name}`);
      }
      return item;
    };

    await userEvent.click(
      within(cardOf(darlehen.name)).getByRole('button', { name: OPEN_DETAILS }),
    );
    await expect(args.onOpenAccount).toHaveBeenCalledTimes(2);
    await expect(args.onOpenAccount).toHaveBeenLastCalledWith(darlehen.id);

    await userEvent.click(
      within(cardOf(card.name)).getByRole('button', { name: EDIT }),
    );
    await expect(
      args.onOpenAccount,
      'Edit opens no account',
    ).toHaveBeenCalledTimes(2);
  },
};

// The tile opens AccountFormModal for a new account: "New account" with an
// empty name and Create account; no account is opened.
export const OpeningCreate: Story = {
  play: async ({ args, canvasElement }) => {
    const tile = await findTile(canvasElement);
    release(canvasElement);
    await expect(
      within(canvasElement).queryByRole('dialog'),
      'no form before the tile is pressed',
    ).toBeNull();

    await userEvent.click(tile);
    const form = await findForm(canvasElement);
    await expect(
      within(form).getByLabelText(NAME_LABEL),
      'an empty name',
    ).toHaveValue('');
    await expect(
      within(form).getByRole('button', { name: CREATE }),
      'the create button',
    ).toBeVisible();
    await expect(
      args.onOpenAccount,
      'no account opened',
    ).not.toHaveBeenCalled();
  },
};

// Create account adds the new account's card at the end of the grid, before
// the tile, and closes the modal.
export const CreatingAnAccount: Story = {
  play: async ({ canvasElement }) => {
    const tile = await findTile(canvasElement);
    release(canvasElement);
    await userEvent.click(tile);
    const form = await findForm(canvasElement);
    await userEvent.type(within(form).getByLabelText(NAME_LABEL), CREATED_NAME);
    await chooseOption(within(form).getByLabelText(TYPE_LABEL), CREATED_TYPE);
    await userEvent.type(
      within(form).getByLabelText(BALANCE_LABEL),
      CREATED_BALANCE,
    );
    await userEvent.click(within(form).getByRole('button', { name: CREATE }));

    await expectNoForm(canvasElement);
    await expect(countCreates(), 'one create').toBe(1);
    const items = itemsOf(canvasElement);
    await expect(items, 'six cards and the tile').toHaveLength(
      SAMPLE_ACCOUNTS.length + 2,
    );
    for (const [index, account] of SAMPLE_ACCOUNTS.entries()) {
      await expect(
        items[index]?.isEqualNode(
          findReference(canvasElement, `card-${account.id}`),
        ),
        `card ${String(index)} is still ${account.name}'s`,
      ).toBe(true);
    }
    const created = items[SAMPLE_ACCOUNTS.length];
    await expect(
      created?.isEqualNode(findReference(canvasElement, `card-${CREATED_ID}`)),
      'the new card after the others',
    ).toBe(true);
    await expect(
      created instanceof HTMLElement &&
        within(created).queryByText(CREATED_NAME) !== null,
      'the new card shows its name',
    ).toBe(true);
    await expect(items.at(-1) === tile, 'the tile still last').toBe(true);
  },
};

// Cancel closes the modal with the grid as it was and nothing created.
export const CancellingCreate: Story = {
  play: async ({ canvasElement }) => {
    const tile = await findTile(canvasElement);
    release(canvasElement);
    const before = itemsOf(canvasElement).map((item) => item.cloneNode(true));

    await userEvent.click(tile);
    const form = await findForm(canvasElement);
    await userEvent.type(within(form).getByLabelText(NAME_LABEL), CREATED_NAME);
    await userEvent.type(
      within(form).getByLabelText(BALANCE_LABEL),
      CREATED_BALANCE,
    );
    await userEvent.click(within(form).getByRole('button', { name: CANCEL }));

    await expectNoForm(canvasElement);
    await waitTwoFrames();
    await expect(countCreates(), 'nothing created').toBe(0);
    await expectGridAsBefore(canvasElement, before);
  },
};

// A card's Edit opens AccountFormModal for that account: "Edit account", one
// dialog, filled with its name, type, Balance today and Goal, with Save
// changes; the account is not opened and nothing is written.
export const OpeningEdit: Story = {
  play: async ({ args, canvasElement }) => {
    await findTile(canvasElement);
    release(canvasElement);
    await expect(
      within(canvasElement).queryByRole('dialog'),
      'no form before Edit is pressed',
    ).toBeNull();

    const form = await openEdit(canvasElement);
    await expect(
      within(canvasElement).getAllByRole('dialog').length,
      'one dialog',
    ).toBe(1);
    await expect(
      within(form).getByLabelText(NAME_LABEL),
      "the account's name",
    ).toHaveValue(EDITED_VALUES.name);
    await expect(
      within(form).getByLabelText(TYPE_LABEL),
      "the account's type",
    ).toHaveValue(EDITED_VALUES.type);
    await expect(
      within(form).getByLabelText(BALANCE_LABEL),
      "the account's Balance today",
    ).toHaveValue(EDITED_VALUES.balance);
    await expect(
      within(form).getByLabelText(GOAL_LABEL),
      "the account's Goal",
    ).toHaveValue(EDITED_VALUES.goal);
    await expect(
      within(form).getByRole('button', { name: SAVE_CHANGES }),
      'Save changes',
    ).toBeVisible();
    await expect(
      within(form).queryByRole('button', { name: CREATE }),
      'no Create account',
    ).toBeNull();
    await expect(
      args.onOpenAccount,
      'no account opened',
    ).not.toHaveBeenCalled();
    await expect(updatesSent(), 'nothing saved').toEqual([]);
    await expect(countCreates(), 'nothing created').toBe(0);
  },
};

// Save changes closes the modal and the card shows the new name and balance
// at once, in its place, as AccountCard draws the account; every other card
// and the tile stay as they were.
export const SavingAnEdit: Story = {
  play: async ({ args, canvasElement }) => {
    const tile = await findTile(canvasElement);
    release(canvasElement);
    const form = await openEdit(canvasElement);
    await userEvent.clear(within(form).getByLabelText(NAME_LABEL));
    await userEvent.type(within(form).getByLabelText(NAME_LABEL), NEW_NAME);
    await userEvent.clear(within(form).getByLabelText(BALANCE_LABEL));
    await userEvent.type(
      within(form).getByLabelText(BALANCE_LABEL),
      NEW_BALANCE,
    );
    await userEvent.click(
      within(form).getByRole('button', { name: SAVE_CHANGES }),
    );

    await expectNoForm(canvasElement);
    await expect(updatesSent(), 'one save').toHaveLength(1);
    await waitFor(async () => {
      const texts = readTexts(editedCard(canvasElement));
      await expect(texts, 'the card shows the new name').toContain(NEW_NAME);
      await expect(texts, 'the card shows the new balance').toContain(
        SHOWN_NEW_BALANCE,
      );
    });
    const card = editedCard(canvasElement);
    await expect(
      readTexts(card),
      'the old name is gone from the card',
    ).not.toContain(EDITED_VALUES.name);
    await expect(
      card.isEqualNode(findReference(canvasElement, `card-${EDITED_ID}`)),
      "the edited account's AccountCard",
    ).toBe(true);

    const items = itemsOf(canvasElement);
    await expect(items, 'five cards and the tile').toHaveLength(
      SAMPLE_ACCOUNTS.length + 1,
    );
    for (const [index, account] of SAMPLE_ACCOUNTS.entries()) {
      await expect(
        items[index]?.isEqualNode(
          findReference(canvasElement, `card-${account.id}`),
        ),
        `card ${String(index)} is ${account.id}'s AccountCard`,
      ).toBe(true);
    }
    await expect(items.at(-1) === tile, 'the tile still last').toBe(true);
    await expect(
      args.onOpenAccount,
      'no account opened',
    ).not.toHaveBeenCalled();
  },
};

// Deleting through the modal, Delete then Delete account, closes it and
// removes the account's card from the grid; every other card, as AccountCard
// draws its account, and the tile stay in their order. No account is opened.
export const DeletingAnAccount: Story = {
  play: async ({ args, canvasElement }) => {
    const tile = await findTile(canvasElement);
    release(canvasElement);
    const form = await openEdit(canvasElement);
    await userEvent.click(within(form).getByRole('button', { name: DELETE }));
    await waitFor(async () => {
      await expect(
        within(canvasElement).queryByRole('dialog', { name: DELETE_TITLE }),
        'Delete opened the confirmation',
      ).not.toBeNull();
    });
    const confirmation = within(canvasElement).getByRole('dialog', {
      name: DELETE_TITLE,
    });
    await userEvent.click(
      within(confirmation).getByRole('button', { name: DELETE_ACCOUNT }),
    );

    await expectNoForm(canvasElement);
    await expect(deletesSent(), 'one delete').toHaveLength(1);
    const kept = SAMPLE_ACCOUNTS.filter((account) => account.id !== EDITED_ID);
    await waitFor(async () => {
      await expect(itemsOf(canvasElement), 'the card gone').toHaveLength(
        kept.length + 1,
      );
    });
    const items = itemsOf(canvasElement);
    for (const [index, account] of kept.entries()) {
      await expect(
        items[index]?.isEqualNode(
          findReference(canvasElement, `card-${account.id}`),
        ),
        `card ${String(index)} is ${account.id}'s AccountCard`,
      ).toBe(true);
    }
    await expect(items.at(-1) === tile, 'the tile still last').toBe(true);
    await expect(
      args.onOpenAccount,
      'no account opened',
    ).not.toHaveBeenCalled();
  },
};

// Cancel closes the edit form with the grid as it was, whatever was typed;
// nothing is saved and no account is opened.
export const ClosingEdit: Story = {
  play: async ({ args, canvasElement }) => {
    await findTile(canvasElement);
    release(canvasElement);
    const before = itemsOf(canvasElement).map((item) => item.cloneNode(true));

    const form = await openEdit(canvasElement);
    await userEvent.clear(within(form).getByLabelText(NAME_LABEL));
    await userEvent.type(within(form).getByLabelText(NAME_LABEL), NEW_NAME);
    await userEvent.clear(within(form).getByLabelText(BALANCE_LABEL));
    await userEvent.type(
      within(form).getByLabelText(BALANCE_LABEL),
      NEW_BALANCE,
    );
    await userEvent.click(within(form).getByRole('button', { name: CANCEL }));

    await expectNoForm(canvasElement);
    await waitTwoFrames();
    await expect(updatesSent(), 'nothing saved').toEqual([]);
    await expectGridAsBefore(canvasElement, before);
    await expect(
      args.onOpenAccount,
      'no account opened',
    ).not.toHaveBeenCalled();
  },
};

// An edit form cancelled while its save is pending is gone for good: the save,
// once finished, leaves the New account form opened after it.
export const LateSaveKeepsNewAccount: Story = {
  beforeEach: holdWritesOn('accounts:update'),
  play: async ({ canvasElement }) => {
    const tile = await findTile(canvasElement);
    release(canvasElement);
    const edit = await openEdit(canvasElement);
    await userEvent.click(
      within(edit).getByRole('button', { name: SAVE_CHANGES }),
    );
    await userEvent.click(within(edit).getByRole('button', { name: CANCEL }));
    await expectNoForm(canvasElement);

    await userEvent.click(tile);
    const next = await findForm(canvasElement);
    const name = within(next).getByLabelText(NAME_LABEL);
    await userEvent.type(name, CREATED_NAME);
    await finishWrite('accounts:update');

    await expect(next, 'the next form still open').toBeInTheDocument();
    await expect(name, 'the typed name').toHaveValue(CREATED_NAME);
  },
};

// The same for a delete whose confirmation was closed while it is pending.
export const LateDeleteKeepsNewAccount: Story = {
  beforeEach: holdWritesOn('accounts:delete'),
  play: async ({ canvasElement }) => {
    const tile = await findTile(canvasElement);
    release(canvasElement);
    const edit = await openEdit(canvasElement);
    await userEvent.click(within(edit).getByRole('button', { name: DELETE }));
    const confirmation = await within(canvasElement).findByRole('dialog', {
      name: DELETE_TITLE,
    });
    await userEvent.click(
      within(confirmation).getByRole('button', { name: DELETE_ACCOUNT }),
    );
    await userEvent.click(
      within(confirmation).getByRole('button', { name: CLOSE }),
    );
    await expectNoForm(canvasElement);

    await userEvent.click(tile);
    const next = await findForm(canvasElement);
    const name = within(next).getByLabelText(NAME_LABEL);
    await userEvent.type(name, CREATED_NAME);
    await finishWrite('accounts:delete');

    await expect(next, 'the next form still open').toBeInTheDocument();
    await expect(name, 'the typed name').toHaveValue(CREATED_NAME);
  },
};

// An edit form opened on the account whose delete is still running goes once
// the delete has finished and the list no longer holds the account; no error
// shows.
export const LateDeleteClosesItsEdit: Story = {
  beforeEach: holdWritesOn('accounts:delete'),
  render: renderWithNotifications,
  play: async ({ canvasElement }) => {
    await findTile(canvasElement);
    release(canvasElement);
    const edit = await openEdit(canvasElement);
    await userEvent.click(within(edit).getByRole('button', { name: DELETE }));
    const confirmation = await within(canvasElement).findByRole('dialog', {
      name: DELETE_TITLE,
    });
    await userEvent.click(
      within(confirmation).getByRole('button', { name: DELETE_ACCOUNT }),
    );
    await userEvent.click(
      within(confirmation).getByRole('button', { name: CLOSE }),
    );
    await expectNoForm(canvasElement);

    await openEdit(canvasElement);
    await finishWrite('accounts:delete');

    await expect(itemsOf(canvasElement), 'the card gone').toHaveLength(
      SAMPLE_ACCOUNTS.length,
    );
    await expectNoForm(canvasElement);
    await expect(
      readTexts(findNotifications(canvasElement)),
      'no error',
    ).toEqual([]);
  },
};

// An account gone from the store while the list still shows it: Save changes
// shows the error, and the form stays open with what was typed.
export const SavingAGoneAccount: Story = {
  render: renderWithNotifications,
  play: async ({ canvasElement }) => {
    await findTile(canvasElement);
    release(canvasElement);
    // Past the provider, so nothing reads the accounts again.
    await window.dashcash.invoke('accounts:delete', { id: EDITED_ID });

    const form = await openEdit(canvasElement);
    const name = within(form).getByLabelText(NAME_LABEL);
    const balance = within(form).getByLabelText(BALANCE_LABEL);
    await userEvent.clear(name);
    await userEvent.type(name, NEW_NAME);
    await userEvent.clear(balance);
    await userEvent.type(balance, NEW_BALANCE);
    await userEvent.click(
      within(form).getByRole('button', { name: SAVE_CHANGES }),
    );

    await waitForSnackbars(canvasElement, [UPDATE_ERROR]);
    await waitTwoFrames();
    await expect(updatesSent(), 'one save').toHaveLength(1);
    await expect(form, 'the form still open').toBeInTheDocument();
    await expect(name, 'the typed name').toHaveValue(NEW_NAME);
    await expect(balance, 'the typed balance').toHaveValue(NEW_BALANCE);
  },
};

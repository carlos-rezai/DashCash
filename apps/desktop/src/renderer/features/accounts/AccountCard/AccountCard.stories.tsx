import type { Account } from '@dashcash/contract';
import { toCents } from '@dashcash/domain/money/cents/cents';
import type { ComponentProps, ReactNode } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import styled from 'styled-components';
import { expect, fn, userEvent, within } from 'storybook/test';
import { TodayProvider } from '../../../hooks/useToday/useToday.ts';
import { Button } from '../../../primitives/Button/Button.tsx';
import { Icon } from '../../../primitives/Icon/Icon.tsx';
import { expectFocusRing } from '../../../test-support/expectFocusRing/expectFocusRing.ts';
import {
  installFakeAccounts,
  SAMPLE_ACCOUNTS,
} from '../../../test-support/fakeAccounts/fakeAccounts.ts';
import { findReference } from '../../../test-support/findReference/findReference.ts';
import { readComputedColour } from '../../../test-support/readComputedColour/readComputedColour.ts';
import { readFirstFamily } from '../../../test-support/readFirstFamily/readFirstFamily.ts';
import { readHoveredStyle } from '../../../test-support/readHoveredStyle/readHoveredStyle.ts';
import { readTexts } from '../../../test-support/readTexts/readTexts.ts';
import { AccountsProvider } from '../useAccounts/useAccounts.tsx';
import { AccountCard } from './AccountCard.tsx';

// The colours a reader sees, written out from dashcash-dark.css and
// AccountCard.dc.html, apart from the Theme. The mixes stay color-mix()
// strings, so each colour is compared through what Chromium computes for it.
// --color-text: an amount of 0, the Goal row's value, the age of a Last import
const INK = '#e9f1fa';
// --sb-text-muted: the balance label and the rows' labels
const TEXT_MUTED = 'color-mix(in srgb, #e9f1fa 62%, transparent)';
// --sb-positive and --sb-negative: the Amount's tones
const POSITIVE = '#7cc59a';
const NEGATIVE = '#ed8c80';
// --color-accent-600: Open details, its text and its arrow; "No import yet"
// (store.js importAge: stale without lastImport)
const ACCENT_600 = '#94bce3';
// --color-divider: the line above the rows
const DIVIDER = 'color-mix(in srgb, #e9f1fa 16%, transparent)';
// styles.css, .btn-secondary:hover: Edit's fill under the pointer
const SECONDARY_HOVER = 'color-mix(in srgb, #e9f1fa 7%, transparent)';
const TRANSPARENT = 'transparent';

// AccountCard.dc.html and SPEC section 2: the Card's 1 px border and its
// padding lg (--space-6 at 0.85x density); the balance label 12 px over the
// Amount xl (34 px), 2 px apart; the rows 13 px, the first --space-2 below
// their divider, each 4 px below the one before; Open details 13 px with a
// 14 px arrow, 4 px after the text.
const BORDER = 1;
const PADDING_LG = 20.4;
const INSET = BORDER + PADDING_LG;
const LABEL_FONT_SIZE = '12px';
const AMOUNT_FONT_SIZE = '34px';
const LABEL_TO_AMOUNT = 2;
const ROW_FONT_SIZE = '13px';
const DIVIDER_TO_ROW = 6.8;
const ROW_TO_ROW = 4;
const ARROW_SIZE = 14;
const ARROW_GAP = 4;

// AccountCard.dc.html's preview width; the grid's cards are at least 300 px.
const WIDTH = 380;

// Today in every Story: 26 Oct 2026, local midnight.
const TODAY = new Date(2026, 9, 26);

const NBSP = '\u00a0';
const MINUS = '\u2212';

// Text matched as it stands: the default normaliser turns the no-break space
// before the € sign into a plain space.
const AS_WRITTEN = { normalizer: (text: string) => text };

const OPEN_DETAILS = 'Open details';
const EDIT = 'Edit';
const GOAL_LABEL = 'Goal';
const LAST_IMPORT_LABEL = 'Last import';
const BALANCE_LABEL = 'Balance today';
const RESTSCHULD_LABEL = 'Restschuld today';

// Invented accounts beside store.js's five: one with no Goal, one at 0.
const NO_GOAL_ACCOUNT: Account = {
  id: 'a101',
  name: 'Invented Cash',
  type: 'savings',
  balanceToday: toCents(3_000),
  goal: toCents(0),
  settledFrom: null,
  lastImport: null,
};
const ZERO_ACCOUNT: Account = {
  id: 'a102',
  name: 'Invented Wallet',
  type: 'spending',
  balanceToday: toCents(0),
  goal: toCents(2_500),
  settledFrom: null,
  lastImport: null,
};

// An id no installed account has.
const UNKNOWN_ID = 'a999';

// What a card shows for one account, written out from store.js's sample
// accounts and the two above.
type Shown = {
  id: string;
  kicker: string;
  name: string;
  balanceLabel: string;
  amount: string;
  amountColour: string;
  goal: string;
};

const POSITIVE_CARD: Shown = {
  id: 'postbank',
  kicker: 'Income',
  name: 'Postbank Giro',
  balanceLabel: BALANCE_LABEL,
  amount: `3.546,12${NBSP}€`,
  amountColour: POSITIVE,
  goal: `Grow by 50,00${NBSP}€ per month`,
};
const CREDIT_CARD: Shown = {
  id: 'card',
  kicker: 'Credit card',
  name: 'Visa Card',
  balanceLabel: BALANCE_LABEL,
  amount: `${MINUS}86,40${NBSP}€`,
  amountColour: NEGATIVE,
  goal: `Stay under 150,00${NBSP}€ per month`,
};
const SAVINGS_CARD: Shown = {
  id: 'renault',
  kicker: 'Savings',
  name: 'Renault Bank Tagesgeld',
  balanceLabel: BALANCE_LABEL,
  amount: `11.880,00${NBSP}€`,
  amountColour: POSITIVE,
  goal: `Grow by 600,00${NBSP}€ per month`,
};
// The Restschuld is stored positive and shows red, with no sign.
const MORTGAGE_CARD: Shown = {
  id: 'darlehen',
  kicker: 'Mortgage',
  name: 'Darlehen',
  balanceLabel: RESTSCHULD_LABEL,
  amount: `90.000,00${NBSP}€`,
  amountColour: NEGATIVE,
  goal: `Reduce by 955,00${NBSP}€ per month`,
};
const NO_GOAL_CARD: Shown = {
  id: 'a101',
  kicker: 'Savings',
  name: 'Invented Cash',
  balanceLabel: BALANCE_LABEL,
  amount: `30,00${NBSP}€`,
  amountColour: POSITIVE,
  goal: 'No goal',
};
const ZERO_CARD: Shown = {
  id: 'a102',
  kicker: 'Spending',
  name: 'Invented Wallet',
  balanceLabel: BALANCE_LABEL,
  amount: `0,00${NBSP}€`,
  amountColour: INK,
  goal: `Grow by 25,00${NBSP}€ per month`,
};

// What the Last import row shows at the right. store.js importAge without
// lastImport: "No import yet", in accent-600.
type ShownImport = { text: string; colour: string };
const NO_IMPORT: ShownImport = { text: 'No import yet', colour: ACCENT_600 };

// The sample accounts once three of them have a Last import, each on a day of
// its own.
const LAST_IMPORTS = new Map([
  [POSITIVE_CARD.id, '2026-10-26'],
  [SAVINGS_CARD.id, '2026-10-25'],
  [CREDIT_CARD.id, '2026-10-23'],
]);

function installImportedAccounts(): void {
  installFakeAccounts(
    SAMPLE_ACCOUNTS.map((account) => ({
      ...account,
      lastImport: LAST_IMPORTS.get(account.id) ?? null,
    })),
  );
}

// SPEC section 3: the AccountCard's props, and no others, all required.
// Typecheck fails when a prop is missing, one is added, or one turns optional.
type AccountCardProps = ComponentProps<typeof AccountCard>;
type ListedProp = 'accountId' | 'onOpen' | 'onEdit';
type AccountCardProp = keyof AccountCardProps;
type MissingProp = Exclude<ListedProp, AccountCardProp>;
type UnlistedProp = Exclude<AccountCardProp, ListedProp>;
type OptionalProp = {
  [Key in AccountCardProp]-?: object extends Pick<AccountCardProps, Key>
    ? Key
    : never;
}[AccountCardProp];
const NO_MISSING_PROP: [MissingProp] extends [never] ? true : false = true;
const NO_UNLISTED_PROP: [UnlistedProp] extends [never] ? true : false = true;
const NO_OPTIONAL_PROP: [OptionalProp] extends [never] ? true : false = true;
// SPEC section 3: the id is a string, and onOpen and onEdit take it.
type Exactly<Actual, Expected> = [Actual] extends [Expected]
  ? [Expected] extends [Actual]
    ? true
    : false
  : false;
const ID_IS_A_STRING: Exactly<AccountCardProps['accountId'], string> = true;
const ON_OPEN_TAKES_THE_ID: Exactly<
  AccountCardProps['onOpen'],
  (id: string) => void
> = true;
const ON_EDIT_TAKES_THE_ID: Exactly<
  AccountCardProps['onEdit'],
  (id: string) => void
> = true;

// A grid cell of the card's width. While its resting colours are read, it
// holds the card out of the pointer's reach: Chromium on Linux can apply
// :hover without pointer movement.
const Cell = styled.div`
  width: ${WIDTH}px;

  &[data-resting] {
    pointer-events: none;
  }
`;

function theCell(canvasElement: HTMLElement): HTMLElement {
  return within(canvasElement).getByTestId('cell');
}

// Lets the pointer reach the card again.
function release(canvasElement: HTMLElement): void {
  theCell(canvasElement).removeAttribute('data-resting');
}

// The cell once the provider has read the accounts and the card shows the
// account's name.
async function showCard(
  canvasElement: HTMLElement,
  name: string,
): Promise<HTMLElement> {
  const cell = theCell(canvasElement);
  await within(cell).findByText(name);
  return cell;
}

function openDetails(cell: HTMLElement): HTMLElement {
  return within(cell).getByRole('button', { name: OPEN_DETAILS });
}

function editButton(cell: HTMLElement): HTMLElement {
  return within(cell).getByRole('button', { name: EDIT });
}

function theSvg(element: Element): SVGElement {
  const svg = element.querySelector('svg');
  if (svg === null) {
    throw new Error('no icon');
  }
  return svg;
}

// The text node of an element that holds the given text.
function textNode(element: Element, text: string): Text {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.textContent === text) {
      return node as Text;
    }
  }
  throw new Error(`no text node "${text}"`);
}

function rectOf(node: Node): DOMRect {
  const range = document.createRange();
  range.selectNodeContents(node);
  return range.getBoundingClientRect();
}

// The nearest element from `element` up to the cell that draws a solid top
// border: the divider above the Goal row, or the Card's own frame without it.
function borderedAncestor(element: Element, cell: HTMLElement): Element {
  for (
    let node: Element | null = element;
    node && node !== cell;
    node = node.parentElement
  ) {
    if (getComputedStyle(node).borderTopStyle === 'solid') {
      return node;
    }
  }
  throw new Error('no bordered ancestor');
}

function middle(box: DOMRect): number {
  return (box.top + box.bottom) / 2;
}

// What the card shows for an account at rest, without a Last import unless one
// is given, read inside the resting cell; afterwards the pointer may reach the
// card again.
async function expectCard(
  canvasElement: HTMLElement,
  shown: Shown,
  shownImport: ShownImport = NO_IMPORT,
): Promise<void> {
  const cell = await showCard(canvasElement, shown.name);
  const card = within(cell);
  await expect(cell.hasAttribute('data-resting'), 'held at rest').toBe(true);
  const box = cell.getBoundingClientRect();
  const left = box.left + INSET;
  const right = box.right - INSET;

  // The Card: the type's label as kicker at the padding lg's corner, the name
  // as title.
  const kicker = card.getByText(shown.kicker);
  const kickerBox = kicker.getBoundingClientRect();
  await expect(kickerBox.left - box.left, 'kicker left').toBeCloseTo(INSET, 1);
  await expect(kickerBox.top - box.top, 'kicker top').toBeCloseTo(INSET, 1);
  const title = card.getByText(shown.name);
  await expect(
    title.getBoundingClientRect().top >= kickerBox.bottom,
    'title below kicker',
  ).toBe(true);

  // The balance label, 12 px muted, over the Amount xl in its tone, 2 px
  // apart.
  const otherLabel =
    shown.balanceLabel === BALANCE_LABEL ? RESTSCHULD_LABEL : BALANCE_LABEL;
  await expect(card.queryByText(otherLabel), 'no other label').toBeNull();
  const label = card.getByText(shown.balanceLabel);
  const labelStyle = getComputedStyle(label);
  await expect(label.matches(':hover'), 'label hovered').toBe(false);
  await expect(labelStyle.fontSize, 'label font size').toBe(LABEL_FONT_SIZE);
  await expect(labelStyle.color, 'label colour').toBe(
    readComputedColour(TEXT_MUTED),
  );
  const labelBox = label.getBoundingClientRect();
  await expect(labelBox.left, 'label left').toBeCloseTo(left, 1);
  const amount = card.getByText(shown.amount, AS_WRITTEN);
  const amountStyle = getComputedStyle(amount);
  await expect(amount.matches(':hover'), 'amount hovered').toBe(false);
  await expect(amountStyle.fontSize, 'amount size').toBe(AMOUNT_FONT_SIZE);
  await expect(readFirstFamily(amountStyle), 'amount font').toBe(
    'Barlow Condensed',
  );
  await expect(amountStyle.color, 'amount colour').toBe(
    readComputedColour(shown.amountColour),
  );
  const amountBox = amount.getBoundingClientRect();
  await expect(amountBox.left, 'amount left').toBeCloseTo(left, 1);
  await expect(amountBox.top - labelBox.bottom, 'label to amount').toBeCloseTo(
    LABEL_TO_AMOUNT,
    1,
  );

  // The Goal row: 13 px, the muted label at the left, the sentence at the
  // right, --space-2 below a 1 px divider.
  const goalLabel = card.getByText(GOAL_LABEL);
  const goal = card.getByText(shown.goal, AS_WRITTEN);
  const goalLabelStyle = getComputedStyle(goalLabel);
  const goalStyle = getComputedStyle(goal);
  await expect(goalLabelStyle.fontSize, 'goal label size').toBe(ROW_FONT_SIZE);
  await expect(goalStyle.fontSize, 'goal size').toBe(ROW_FONT_SIZE);
  await expect(goalLabelStyle.color, 'goal label colour').toBe(
    readComputedColour(TEXT_MUTED),
  );
  await expect(goalStyle.color, 'goal colour').toBe(readComputedColour(INK));
  const goalLabelBox = goalLabel.getBoundingClientRect();
  const goalBox = goal.getBoundingClientRect();
  await expect(goalLabelBox.left, 'goal label left').toBeCloseTo(left, 1);
  await expect(goalBox.right, 'goal right').toBeCloseTo(right, 1);
  await expect(goalBox.top, 'goal on the label line').toBeCloseTo(
    goalLabelBox.top,
    1,
  );
  await expect(goalLabelBox.top > amountBox.bottom, 'goal below amount').toBe(
    true,
  );
  const divided = borderedAncestor(goalLabel, cell);
  const dividedStyle = getComputedStyle(divided);
  await expect(dividedStyle.borderTopWidth, 'divider width').toBe(
    `${String(BORDER)}px`,
  );
  await expect(dividedStyle.borderTopColor, 'divider colour').toBe(
    readComputedColour(DIVIDER),
  );
  await expect(
    goalLabelBox.top - divided.getBoundingClientRect().top - BORDER,
    'divider to row',
  ).toBeCloseTo(DIVIDER_TO_ROW, 1);

  // Every text in order: the Last import row after the Goal row, and nothing
  // else: no month labels under a Sparkline, no Streak or Paid off row, which
  // the card does not draw yet, with a Last import or without one.
  await expect(readTexts(cell), 'every text').toEqual([
    shown.kicker,
    shown.name,
    shown.balanceLabel,
    shown.amount,
    GOAL_LABEL,
    shown.goal,
    LAST_IMPORT_LABEL,
    shownImport.text,
    OPEN_DETAILS,
    EDIT,
  ]);
  // Every drawing is a button's icon: no Sparkline.
  for (const svg of cell.querySelectorAll('svg')) {
    await expect(svg.closest('button') !== null, 'a button icon').toBe(true);
  }

  // The Last import row, 4 px under the Goal row and under the same divider:
  // 13 px, the muted label at the left, the age of the Last import or "No
  // import yet" in its colour at the right.
  const importLabel = card.getByText(LAST_IMPORT_LABEL);
  const importValue = card.getByText(shownImport.text);
  const importLabelStyle = getComputedStyle(importLabel);
  const importValueStyle = getComputedStyle(importValue);
  await expect(importLabel.matches(':hover'), 'import label hovered').toBe(
    false,
  );
  await expect(importValue.matches(':hover'), 'import value hovered').toBe(
    false,
  );
  await expect(importLabelStyle.fontSize, 'import label size').toBe(
    ROW_FONT_SIZE,
  );
  await expect(importValueStyle.fontSize, 'import value size').toBe(
    ROW_FONT_SIZE,
  );
  await expect(importLabelStyle.color, 'import label colour').toBe(
    readComputedColour(TEXT_MUTED),
  );
  await expect(importValueStyle.color, 'import value colour').toBe(
    readComputedColour(shownImport.colour),
  );
  const importLabelBox = importLabel.getBoundingClientRect();
  const importValueBox = importValue.getBoundingClientRect();
  await expect(importLabelBox.left, 'import label left').toBeCloseTo(left, 1);
  await expect(importValueBox.right, 'import value right').toBeCloseTo(
    right,
    1,
  );
  await expect(importValueBox.top, 'import on the label line').toBeCloseTo(
    importLabelBox.top,
    1,
  );
  await expect(
    importLabelBox.top - goalLabelBox.bottom,
    'goal row to import row',
  ).toBeCloseTo(ROW_TO_ROW, 1);
  await expect(
    borderedAncestor(importLabel, cell) === divided,
    'under the same divider',
  ).toBe(true);

  // The last row: Open details at the left, Edit at the right, centred on
  // one line.
  const open = openDetails(cell);
  const edit = editButton(cell);
  await expect(
    within(cell)
      .getAllByRole('button')
      .map((button) => button.textContent),
    'the two buttons',
  ).toEqual([OPEN_DETAILS, EDIT]);
  const openBox = open.getBoundingClientRect();
  const editBox = edit.getBoundingClientRect();
  await expect(openBox.left, 'open details left').toBeCloseTo(left, 1);
  await expect(editBox.right, 'edit right').toBeCloseTo(right, 1);
  await expect(middle(openBox), 'one line').toBeCloseTo(middle(editBox), 1);
  // Open details keeps its own height, so its focus ring hugs it.
  await expect(openBox.height < editBox.height, 'not stretched').toBe(true);
  await expect(openBox.top > goalBox.bottom, 'below the goal row').toBe(true);
  await expect(openBox.top > importValueBox.bottom, 'below the rows').toBe(
    true,
  );

  // Edit: the secondary sm Button with the pencil.
  await expect(
    edit.isEqualNode(findReference(canvasElement, 'edit-reference')),
    'the Edit button',
  ).toBe(true);
  await expect(edit.matches(':hover'), 'edit hovered').toBe(false);
  await expect(getComputedStyle(edit).backgroundColor, 'edit fill').toBe(
    readComputedColour(TRANSPARENT),
  );

  // Open details: accent-600 text and arrow, 13 px Barlow, no frame, the
  // pointer cursor; the 14 px arrow 4 px after the text, centred.
  await expect(open.matches(':hover'), 'open details hovered').toBe(false);
  const openStyle = getComputedStyle(open);
  await expect(openStyle.color, 'open details colour').toBe(
    readComputedColour(ACCENT_600),
  );
  await expect(openStyle.fontSize, 'open details size').toBe(ROW_FONT_SIZE);
  await expect(readFirstFamily(openStyle), 'open details font').toBe('Barlow');
  await expect(openStyle.backgroundColor, 'open details fill').toBe(
    readComputedColour(TRANSPARENT),
  );
  for (const side of ['Top', 'Right', 'Bottom', 'Left'] as const) {
    await expect(openStyle[`border${side}Width`], `${side} border`).toBe('0px');
  }
  const content = rectOf(open);
  await expect(content.left, 'no padding left').toBeCloseTo(openBox.left, 1);
  await expect(content.right, 'no padding right').toBeCloseTo(openBox.right, 1);
  const arrow = theSvg(open);
  await expect(
    arrow.isEqualNode(findReference(canvasElement, 'arrow-reference')),
    'the arrow',
  ).toBe(true);
  await expect(getComputedStyle(arrow).color, 'arrow colour').toBe(
    readComputedColour(ACCENT_600),
  );
  const arrowBox = arrow.getBoundingClientRect();
  await expect(arrowBox.width, 'arrow width').toBeCloseTo(ARROW_SIZE, 1);
  await expect(arrowBox.height, 'arrow height').toBeCloseTo(ARROW_SIZE, 1);
  const words = rectOf(textNode(open, OPEN_DETAILS));
  await expect(arrowBox.left - words.right, 'text to arrow').toBeCloseTo(
    ARROW_GAP,
    1,
  );
  await expect(middle(arrowBox), 'arrow centred').toBeCloseTo(
    middle(openBox),
    1,
  );

  // The pointer cursor over the card, and over Open details.
  for (const [name, element] of [
    ['title', title],
    ['amount', amount],
    ['goal', goal],
    ['open details', open],
  ] as const) {
    await expect(getComputedStyle(element).cursor, `${name} cursor`).toBe(
      'pointer',
    );
  }

  release(canvasElement);
}

function renderWithProviders(content: ReactNode) {
  return (
    <TodayProvider today={TODAY}>
      <AccountsProvider>
        {content}
        {/* What AccountCard.dc.html draws, for the comparison; never shown. */}
        <div hidden data-testid="edit-reference">
          <Button variant="secondary" size="sm" icon="pencil" label={EDIT} />
        </div>
        <div hidden data-testid="arrow-reference">
          <Icon glyph="arrowRight" size={ARROW_SIZE} />
        </div>
      </AccountsProvider>
    </TodayProvider>
  );
}

const meta = {
  title: 'Features/AccountCard',
  component: AccountCard,
  render: (args) =>
    renderWithProviders(
      <Cell data-testid="cell" data-resting="">
        <AccountCard {...args} />
      </Cell>,
    ),
  args: { accountId: POSITIVE_CARD.id, onOpen: fn(), onEdit: fn() },
  beforeEach: () => {
    installFakeAccounts([...SAMPLE_ACCOUNTS, NO_GOAL_ACCOUNT, ZERO_ACCOUNT]);
  },
} satisfies Meta<typeof AccountCard>;

export default meta;

type Story = StoryObj<typeof meta>;

// A positive account: "Balance today" over the amount in green, the Goal row
// growing.
export const Positive: Story = {
  play: async ({ args, canvasElement }) => {
    await expect(NO_MISSING_PROP).toBe(true);
    await expect(NO_UNLISTED_PROP).toBe(true);
    await expect(NO_OPTIONAL_PROP).toBe(true);
    await expect(ID_IS_A_STRING).toBe(true);
    await expect(ON_OPEN_TAKES_THE_ID).toBe(true);
    await expect(ON_EDIT_TAKES_THE_ID).toBe(true);

    await expectCard(canvasElement, POSITIVE_CARD);
    await expect(args.onOpen).not.toHaveBeenCalled();
    await expect(args.onEdit).not.toHaveBeenCalled();
  },
};

// A savings account: the balance in green, the Goal row growing, no Sparkline
// and no Streak row.
export const Savings: Story = {
  args: { accountId: SAVINGS_CARD.id },
  play: async ({ canvasElement }) => {
    await expectCard(canvasElement, SAVINGS_CARD);
  },
};

// A credit card: the negative balance in red, the Goal row capping.
export const CreditCard: Story = {
  args: { accountId: CREDIT_CARD.id },
  play: async ({ canvasElement }) => {
    await expectCard(canvasElement, CREDIT_CARD);
  },
};

// A mortgage: "Restschuld today", the positive Restschuld in red, the Goal
// row reducing.
export const Mortgage: Story = {
  args: { accountId: MORTGAGE_CARD.id },
  play: async ({ canvasElement }) => {
    await expectCard(canvasElement, MORTGAGE_CARD);
  },
};

// An account with a Goal of 0: "No goal".
export const NoGoal: Story = {
  args: { accountId: NO_GOAL_CARD.id },
  play: async ({ canvasElement }) => {
    await expectCard(canvasElement, NO_GOAL_CARD);
  },
};

// A balance of 0 shows in ink.
export const ZeroAmount: Story = {
  args: { accountId: ZERO_CARD.id },
  play: async ({ canvasElement }) => {
    await expectCard(canvasElement, ZERO_CARD);
  },
};

// An account imported into on Today reads "today" in the text colour.
export const ImportedToday: Story = {
  args: { accountId: POSITIVE_CARD.id },
  beforeEach: installImportedAccounts,
  play: async ({ canvasElement }) => {
    await expectCard(canvasElement, POSITIVE_CARD, {
      text: 'today',
      colour: INK,
    });
  },
};

// The day before Today reads "yesterday" in the text colour.
export const ImportedYesterday: Story = {
  args: { accountId: SAVINGS_CARD.id },
  beforeEach: installImportedAccounts,
  play: async ({ canvasElement }) => {
    await expectCard(canvasElement, SAVINGS_CARD, {
      text: 'yesterday',
      colour: INK,
    });
  },
};

// Three days before Today reads "3 days ago" in the text colour: the stale
// colour belongs to 28.
export const ImportedThreeDaysAgo: Story = {
  args: { accountId: CREDIT_CARD.id },
  beforeEach: installImportedAccounts,
  play: async ({ canvasElement }) => {
    await expectCard(canvasElement, CREDIT_CARD, {
      text: '3 days ago',
      colour: INK,
    });
  },
};

// An id no account has renders nothing (store.js: if (!a) return {}), while
// a card beside it shows its account.
export const UnknownId: Story = {
  args: { accountId: UNKNOWN_ID },
  render: (args) =>
    renderWithProviders(
      <>
        <Cell data-testid="cell">
          <AccountCard {...args} />
        </Cell>
        <Cell data-testid="known">
          <AccountCard {...args} accountId={POSITIVE_CARD.id} />
        </Cell>
      </>,
    ),
  play: async ({ canvasElement }) => {
    const known = within(canvasElement).getByTestId('known');
    await expect(
      await within(known).findByText(POSITIVE_CARD.name),
    ).toBeVisible();
    const cell = theCell(canvasElement);
    await expect(cell.childElementCount, 'no element').toBe(0);
    await expect(cell.textContent, 'no text').toBe('');
  },
};

// The frame is no control: no role and no tabindex anywhere but the two
// buttons, which are real buttons.
export const FrameIsNoControl: Story = {
  play: async ({ canvasElement }) => {
    const cell = await showCard(canvasElement, POSITIVE_CARD.name);
    await expect(
      cell.querySelectorAll('[role], [tabindex]').length,
      'role or tabindex',
    ).toBe(0);
    await expect(
      [...cell.querySelectorAll('button')].map((button) => button.textContent),
      'the buttons',
    ).toEqual([OPEN_DETAILS, EDIT]);
  },
};

// A pointer click on the card reports onOpen with the id, once, and not
// onEdit.
export const ClickingTheCard: Story = {
  play: async ({ args, canvasElement }) => {
    const cell = await showCard(canvasElement, POSITIVE_CARD.name);
    release(canvasElement);
    await userEvent.click(within(cell).getByText(POSITIVE_CARD.name));
    await expect(args.onOpen).toHaveBeenCalledTimes(1);
    await expect(args.onOpen).toHaveBeenCalledWith(POSITIVE_CARD.id);
    await expect(args.onEdit).not.toHaveBeenCalled();
  },
};

// A click on Open details reports onOpen with the id, once.
export const ClickingOpenDetails: Story = {
  args: { accountId: MORTGAGE_CARD.id },
  play: async ({ args, canvasElement }) => {
    const cell = await showCard(canvasElement, MORTGAGE_CARD.name);
    release(canvasElement);
    await userEvent.click(openDetails(cell));
    await expect(args.onOpen).toHaveBeenCalledTimes(1);
    await expect(args.onOpen).toHaveBeenCalledWith(MORTGAGE_CARD.id);
    await expect(args.onEdit).not.toHaveBeenCalled();
  },
};

// A click on Edit reports onEdit with the id, once, and not onOpen.
export const ClickingEdit: Story = {
  args: { accountId: CREDIT_CARD.id },
  play: async ({ args, canvasElement }) => {
    const cell = await showCard(canvasElement, CREDIT_CARD.name);
    release(canvasElement);
    await userEvent.click(editButton(cell));
    await expect(args.onEdit).toHaveBeenCalledTimes(1);
    await expect(args.onEdit).toHaveBeenCalledWith(CREDIT_CARD.id);
    await expect(args.onOpen).not.toHaveBeenCalled();
  },
};

// The keyboard reaches Open details first, then Edit, then leaves the card;
// each shows the focus ring. Enter on Open details reports onOpen once; Space
// on Edit reports onEdit once and not onOpen.
export const Keyboard: Story = {
  play: async ({ args, canvasElement }) => {
    const cell = await showCard(canvasElement, POSITIVE_CARD.name);
    release(canvasElement);

    await userEvent.tab();
    await expectFocusRing(openDetails(cell));
    await userEvent.keyboard('{Enter}');
    await expect(args.onOpen).toHaveBeenCalledTimes(1);
    await expect(args.onOpen).toHaveBeenCalledWith(POSITIVE_CARD.id);
    await expect(args.onEdit).not.toHaveBeenCalled();

    await userEvent.tab();
    await expectFocusRing(editButton(cell));
    await userEvent.keyboard(' ');
    await expect(args.onEdit).toHaveBeenCalledTimes(1);
    await expect(args.onEdit).toHaveBeenCalledWith(POSITIVE_CARD.id);
    await expect(args.onOpen).toHaveBeenCalledTimes(1);

    await userEvent.tab();
    await expect(cell.contains(document.activeElement), 'focus left').toBe(
      false,
    );
  },
};

// Under the pointer each button keeps its own look: Edit takes the secondary
// hover fill; Open details has no hover state and stays accent-600 on no
// fill.
export const ButtonsHover: Story = {
  play: async ({ canvasElement }) => {
    const cell = await showCard(canvasElement, POSITIVE_CARD.name);
    release(canvasElement);
    const editHovered = readHoveredStyle(editButton(cell), (style) => ({
      backgroundColor: style.backgroundColor,
      color: style.color,
    }));
    await expect(editHovered.backgroundColor, 'edit hover fill').toBe(
      readComputedColour(SECONDARY_HOVER),
    );
    await expect(editHovered.color, 'edit hover text').toBe(
      readComputedColour(INK),
    );
    const openHovered = readHoveredStyle(openDetails(cell), (style) => ({
      backgroundColor: style.backgroundColor,
      color: style.color,
    }));
    await expect(openHovered.backgroundColor, 'open details hover fill').toBe(
      readComputedColour(TRANSPARENT),
    );
    await expect(openHovered.color, 'open details hover text').toBe(
      readComputedColour(ACCENT_600),
    );
  },
};

import { useState } from 'react';
import type { ComponentProps } from 'react';
import type { Account } from '@dashcash/contract';
import { toCents } from '@dashcash/domain/money/cents/cents';
import type { Meta, StoryObj } from '@storybook/react-vite';
import styled from 'styled-components';
import { expect, fn, userEvent, within } from 'storybook/test';
import { Card } from '../../../components/Card/Card.tsx';
import { expectFocusRing } from '../../../test-support/expectFocusRing/expectFocusRing.ts';
import { expectRestingColour } from '../../../test-support/expectRestingColour/expectRestingColour.ts';
import { SAMPLE_ACCOUNTS } from '../../../test-support/fakeAccounts/fakeAccounts.ts';
import { findReference } from '../../../test-support/findReference/findReference.ts';
import { readComputedColour } from '../../../test-support/readComputedColour/readComputedColour.ts';
import { readComputedShadow } from '../../../test-support/readComputedShadow/readComputedShadow.ts';
import { readFirstFamily } from '../../../test-support/readFirstFamily/readFirstFamily.ts';
import { readHoveredStyle } from '../../../test-support/readHoveredStyle/readHoveredStyle.ts';
import { readTextBox } from '../../../test-support/readTextBox/readTextBox.ts';
import { readTexts } from '../../../test-support/readTexts/readTexts.ts';
import { TargetAccountCard } from './TargetAccountCard.tsx';

// The colours a reader sees, written out from dashcash-dark.css apart from the
// Theme.
// --color-divider: a tile's border
const DIVIDER = 'color-mix(in srgb, #e9f1fa 16%, transparent)';
// --color-neutral-400: the mark's border
const NEUTRAL_400 = '#5b6a7a';
// --color-text: the account's name
const INK = '#e9f1fa';
// --sb-text-faint: the type
const TEXT_FAINT = 'color-mix(in srgb, #e9f1fa 60%, transparent)';
const TRANSPARENT = 'transparent';
// --color-accent-100: the chosen tile's ground
const ACCENT_100 = '#22384d';
// --color-accent-400: the chosen tile's border
const ACCENT_400 = '#597ea3';
// --color-accent: the chosen mark's border and fill
const ACCENT = '#749dc4';
// --sb-hover: a tile's ground under the pointer
const HOVER_FILL = 'color-mix(in srgb, #e9f1fa 6%, transparent)';
// The ring of the page's ground (--color-bg) inside the mark.
const MARK_RING = 'inset 0 0 0 3px #1b2a39';

// ImportWizard.dc.html, the block "Target account".
const TILE_GAP = 6;
const TILE_PADDING_Y = 10;
const TILE_PADDING_X = 12;
const PART_GAP = 10;
const BORDER = 1;
const MARK_SIZE = 16;
const MARK_BORDER = '1.5px';
const NAME_FONT_SIZE = '14px';
const TYPE_FONT_SIZE = '12px';
// 14 and 12 px at the body's line-height of 1.55.
const NAME_LINE = 21.7;
const TYPE_LINE = 18.6;
// Card.dc.html: the padding lg (--space-6) inside its hairline, and the gap
// below its header (--space-3).
const CARD_INSET = 20.4 + BORDER;
const HEADER_GAP = 10.2;

// The card's width in a wide window, and about its least in a narrow one.
const WIDTH = 480;
const NARROW_WIDTH = 320;

const KICKER = 'Step 1';
const TITLE = 'Target account';
// The sample accounts' type labels, in list order.
const TYPES = ['Income', 'Spending', 'Savings', 'Credit card', 'Mortgage'];

// Two invented accounts whose names do not fit a narrow tile's line: one
// cannot break, the other can.
const LONG_ACCOUNTS: Account[] = [
  {
    id: 'unbroken',
    name: 'Sondertilgungsvereinbarungsübersicht',
    type: 'mortgage',
    balanceToday: toCents(1_250_000),
    goal: toCents(40_000),
    settledFrom: null,
    lastImport: null,
  },
  {
    id: 'wrapped',
    name: 'Invented shared card for holidays and travel',
    type: 'card',
    balanceToday: toCents(-4_210),
    goal: toCents(20_000),
    settledFrom: null,
    lastImport: null,
  },
];

// The ticket's three props, all required, and no others. Typecheck fails when
// one is missing, is added, turns optional or changes its type.
type TargetAccountCardProps = ComponentProps<typeof TargetAccountCard>;
type ListedProps = {
  accounts: Account[];
  accountId: string | null;
  onChoose: (accountId: string) => void;
};
type Exactly<Actual, Expected> = [Actual] extends [Expected]
  ? [Expected] extends [Actual]
    ? true
    : false
  : false;
const ONLY_THE_LISTED_PROPS: Exactly<
  keyof TargetAccountCardProps,
  keyof ListedProps
> = true;
const THE_LISTED_TYPES: Exactly<TargetAccountCardProps, ListedProps> = true;

// The card's place in the canvas. While resting colours are read, it holds the
// card out of the pointer's reach: Chromium on Linux can apply :hover without
// pointer movement.
const Holder = styled.div`
  width: ${WIDTH}px;

  &[data-resting] {
    pointer-events: none;
  }
`;

const NarrowHolder = styled(Holder)`
  width: ${NARROW_WIDTH}px;
`;

// Twice the scale, as on a screen with two device pixels to a CSS pixel:
// Chromium rounds a border down to whole device pixels, so 1.5 px shows only
// here.
const DoubleScaleHolder = styled(Holder)`
  zoom: 2;
`;

function theHolder(canvasElement: HTMLElement): HTMLElement {
  return within(canvasElement).getByTestId('holder');
}

// Lets the pointer reach the card again.
function release(canvasElement: HTMLElement): void {
  theHolder(canvasElement).removeAttribute('data-resting');
}

// The card: the one element the holder holds.
function theCard(canvasElement: HTMLElement): Element {
  const card = theHolder(canvasElement).firstElementChild;
  if (card === null) {
    throw new Error('no card');
  }
  return card;
}

function tilesOf(canvasElement: HTMLElement): HTMLElement[] {
  return within(theHolder(canvasElement)).queryAllByRole('button');
}

function theTile(canvasElement: HTMLElement, index: number): HTMLElement {
  const tile = tilesOf(canvasElement)[index];
  if (tile === undefined) {
    throw new Error(`no tile ${String(index)}`);
  }
  return tile;
}

type Parts = { mark: Element; name: Element; type: Element };

// A tile's three parts, in the order they stand.
function partsOf(tile: HTMLElement): Parts {
  const [mark, name, type] = tile.children;
  if (mark === undefined || name === undefined || type === undefined) {
    throw new Error('a tile without its three parts');
  }
  return { mark, name, type };
}

function pressedStates(canvasElement: HTMLElement): (string | null)[] {
  return tilesOf(canvasElement).map((tile) =>
    tile.getAttribute('aria-pressed'),
  );
}

// The four colours that tell the chosen tile from another; a border holds one
// colour per side.
type Look = {
  ground: string;
  border: string[];
  markBorder: string[];
  markFill: string;
};

function describeLook(
  ground: string,
  border: string,
  mark: string,
  markFill: string,
): Look {
  return {
    ground: readComputedColour(ground),
    border: Array.from({ length: 4 }, () => readComputedColour(border)),
    markBorder: Array.from({ length: 4 }, () => readComputedColour(mark)),
    markFill: readComputedColour(markFill),
  };
}

function chosenLook(ground = ACCENT_100): Look {
  return describeLook(ground, ACCENT_400, ACCENT, ACCENT);
}

function otherLook(ground = TRANSPARENT): Look {
  return describeLook(ground, DIVIDER, NEUTRAL_400, TRANSPARENT);
}

type ReadStyle = <Value>(
  element: Element,
  read: (style: CSSStyleDeclaration) => Value,
) => Value;

function readOwnStyle<Value>(
  element: Element,
  read: (style: CSSStyleDeclaration) => Value,
): Value {
  return read(getComputedStyle(element));
}

function readFill(style: CSSStyleDeclaration): string {
  return style.backgroundColor;
}

function readBorder(style: CSSStyleDeclaration): string[] {
  return [
    style.borderTopColor,
    style.borderRightColor,
    style.borderBottomColor,
    style.borderLeftColor,
  ];
}

function lookOf(tile: HTMLElement, readStyle: ReadStyle): Look {
  const { mark } = partsOf(tile);
  return {
    ground: readStyle(tile, readFill),
    border: readStyle(tile, readBorder),
    markBorder: readStyle(mark, readBorder),
    markFill: readStyle(mark, readFill),
  };
}

// At rest, the tile at this place has the chosen look and every other tile the
// other one.
async function expectOnlyChosenLook(
  canvasElement: HTMLElement,
  chosen: number,
): Promise<void> {
  await expect(
    theHolder(canvasElement).hasAttribute('data-resting'),
    'held at rest',
  ).toBe(true);
  const tiles = tilesOf(canvasElement);
  await expect(
    tiles.filter((tile) => tile.matches(':hover')),
    'no tile hovered',
  ).toEqual([]);
  await expect(
    tiles.map((tile) => lookOf(tile, readOwnStyle)),
    `the look of tile ${String(chosen)} alone`,
  ).toEqual(
    SAMPLE_ACCOUNTS.map((_, index) =>
      index === chosen ? chosenLook() : otherLook(),
    ),
  );
}

function middleY(box: DOMRect): number {
  return (box.top + box.bottom) / 2;
}

// The card is a Card with this kicker, title and padding: the same frame and
// the same header as the reference's.
async function expectTitledCard(canvasElement: HTMLElement): Promise<void> {
  const card = theCard(canvasElement);
  const reference = findReference(canvasElement, 'card-reference');
  await expect(
    card.cloneNode(false).isEqualNode(reference.cloneNode(false)),
    'a Card with padding lg',
  ).toBe(true);
  await expect(
    card.firstElementChild?.isEqualNode(reference.firstElementChild),
    'the kicker and the title',
  ).toBe(true);
}

// The card as the wizard holds it: the account chosen last is the chosen one.
function CardWithChoice({
  accounts,
  accountId,
  onChoose,
}: TargetAccountCardProps) {
  const [chosenId, setChosenId] = useState(accountId);
  return (
    <Holder data-testid="holder" data-resting="">
      <TargetAccountCard
        accounts={accounts}
        accountId={chosenId}
        onChoose={(id) => {
          onChoose(id);
          setChosenId(id);
        }}
      />
    </Holder>
  );
}

const meta = {
  title: 'Features/TargetAccountCard',
  component: TargetAccountCard,
  args: {
    accounts: SAMPLE_ACCOUNTS,
    accountId: 'sparkasse',
    onChoose: fn(),
  },
  render: (args) => (
    <>
      <Holder data-testid="holder" data-resting="">
        <TargetAccountCard {...args} />
      </Holder>
      <div data-testid="card-reference" hidden>
        <Card kicker={KICKER} title={TITLE} padding="lg">
          {null}
        </Card>
      </div>
    </>
  ),
} satisfies Meta<typeof TargetAccountCard>;

export default meta;

type Story = StoryObj<typeof meta>;

// The five sample accounts in list order, each with its name and its type's
// label, under "Step 1" and "Target account"; the second is the chosen one, and
// it alone.
export const FiveAccounts: Story = {
  play: async ({ canvasElement }) => {
    await expect(ONLY_THE_LISTED_PROPS).toBe(true);
    await expect(THE_LISTED_TYPES).toBe(true);

    await expectTitledCard(canvasElement);
    await expect(readTexts(theHolder(canvasElement)), 'every text').toEqual([
      KICKER,
      TITLE,
      'Postbank Giro',
      'Income',
      'Sparkasse Giro',
      'Spending',
      'Renault Bank Tagesgeld',
      'Savings',
      'Visa Card',
      'Credit card',
      'Darlehen',
      'Mortgage',
    ]);
    await expect(pressedStates(canvasElement), 'the second chosen').toEqual([
      'false',
      'true',
      'false',
      'false',
      'false',
    ]);
  },
};

// Without accounts the card shows its titles alone.
export const NoAccounts: Story = {
  args: { accounts: [], accountId: '' },
  play: async ({ canvasElement }) => {
    await expectTitledCard(canvasElement);
    await expect(readTexts(theHolder(canvasElement)), 'every text').toEqual([
      KICKER,
      TITLE,
    ]);
    await expect(tilesOf(canvasElement), 'no tile').toEqual([]);
  },
};

// The tiles stand below the titles, fill the card's width inside its padding
// and are 6 px apart. In each, inside a 1 px border and 10 px 12 px of padding:
// the 16 px mark at the left, the name from 10 px after it, the type at the
// right, all centred on one line.
export const Layout: Story = {
  play: async ({ canvasElement }) => {
    const card = theCard(canvasElement).getBoundingClientRect();
    const title = within(theHolder(canvasElement)).getByText(TITLE);
    let above = title.getBoundingClientRect().bottom;
    let gap = HEADER_GAP;
    const tiles = tilesOf(canvasElement);
    await expect(tiles, 'five tiles').toHaveLength(SAMPLE_ACCOUNTS.length);
    for (const [index, tile] of tiles.entries()) {
      const box = tile.getBoundingClientRect();
      const label = `tile ${String(index)}`;
      await expect(box.top - above, `${label}: gap above`).toBeCloseTo(gap, 1);
      await expect(box.left - card.left, `${label}: left`).toBeCloseTo(
        CARD_INSET,
        1,
      );
      await expect(card.right - box.right, `${label}: right`).toBeCloseTo(
        CARD_INSET,
        1,
      );
      above = box.bottom;
      gap = TILE_GAP;

      const parts = partsOf(tile);
      const mark = parts.mark.getBoundingClientRect();
      const name = parts.name.getBoundingClientRect();
      const nameText = readTextBox(parts.name);
      const type = parts.type.getBoundingClientRect();
      const typeText = readTextBox(parts.type);

      await expect(mark.width, `${label}: mark width`).toBeCloseTo(
        MARK_SIZE,
        1,
      );
      await expect(mark.height, `${label}: mark height`).toBeCloseTo(
        MARK_SIZE,
        1,
      );
      await expect(name.height, `${label}: name height`).toBeCloseTo(
        NAME_LINE,
        1,
      );
      await expect(type.height, `${label}: type height`).toBeCloseTo(
        TYPE_LINE,
        1,
      );

      await expect(name.top - box.top, `${label}: padding above`).toBeCloseTo(
        BORDER + TILE_PADDING_Y,
        1,
      );
      await expect(
        box.bottom - name.bottom,
        `${label}: padding below`,
      ).toBeCloseTo(BORDER + TILE_PADDING_Y, 1);
      await expect(mark.left - box.left, `${label}: mark left`).toBeCloseTo(
        BORDER + TILE_PADDING_X,
        1,
      );
      await expect(
        nameText.left - mark.right,
        `${label}: mark to name`,
      ).toBeCloseTo(PART_GAP, 1);
      await expect(
        type.left - name.right,
        `${label}: name to type`,
      ).toBeCloseTo(PART_GAP, 1);
      await expect(
        box.right - typeText.right,
        `${label}: type at the right`,
      ).toBeCloseTo(BORDER + TILE_PADDING_X, 1);

      await expect(middleY(mark), `${label}: mark centred`).toBeCloseTo(
        middleY(box),
        1,
      );
      await expect(middleY(type), `${label}: type centred`).toBeCloseTo(
        middleY(box),
        1,
      );
    }
  },
};

// A tile that is not the chosen one, at rest: no fill, the divider as its
// hairline, the pointer cursor; a round, empty mark with a neutral-400 border
// and the ring of the page's ground inside. In every tile the name is Barlow
// 14 px in the ink, the type 12 px in the faint colour.
export const Resting: Story = {
  play: async ({ canvasElement }) => {
    const holder = theHolder(canvasElement);
    await expect(holder.hasAttribute('data-resting'), 'held at rest').toBe(
      true,
    );
    for (const [index, account] of SAMPLE_ACCOUNTS.entries()) {
      const tile = theTile(canvasElement, index);
      const parts = partsOf(tile);
      const type = TYPES[index] ?? '';
      await expect(tile.matches(':hover'), `${account.name} hovered`).toBe(
        false,
      );
      await expectRestingColour(tile, account.name, INK);
      await expectRestingColour(tile, type, TEXT_FAINT);
      const nameStyle = getComputedStyle(parts.name);
      await expect(readFirstFamily(nameStyle), 'name font').toBe('Barlow');
      await expect(nameStyle.fontSize, 'name size').toBe(NAME_FONT_SIZE);
      const typeStyle = getComputedStyle(parts.type);
      await expect(readFirstFamily(typeStyle), 'type font').toBe('Barlow');
      await expect(typeStyle.fontSize, 'type size').toBe(TYPE_FONT_SIZE);

      const style = getComputedStyle(tile);
      await expect(style.cursor, 'pointer cursor').toBe('pointer');
      for (const side of ['Top', 'Right', 'Bottom', 'Left'] as const) {
        await expect(style[`border${side}Style`], `${side} style`).toBe(
          'solid',
        );
        await expect(style[`border${side}Width`], `${side} width`).toBe(
          `${String(BORDER)}px`,
        );
      }
      const markStyle = getComputedStyle(parts.mark);
      await expect(markStyle.borderRadius, 'round mark').toBe('50%');
      await expect(markStyle.boxShadow, 'the ring in the mark').toBe(
        readComputedShadow(MARK_RING),
      );

      // The chosen tile has colours of its own.
      if (account.id === 'sparkasse') {
        continue;
      }
      await expect(style.backgroundColor, 'no fill').toBe(
        readComputedColour(TRANSPARENT),
      );
      await expect(markStyle.backgroundColor, 'empty mark').toBe(
        readComputedColour(TRANSPARENT),
      );
      for (const side of ['Top', 'Right', 'Bottom', 'Left'] as const) {
        await expect(style[`border${side}Color`], `${side} colour`).toBe(
          readComputedColour(DIVIDER),
        );
        await expect(markStyle[`border${side}Color`], `mark ${side}`).toBe(
          readComputedColour(NEUTRAL_400),
        );
      }
    }
  },
};

// The chosen tile at rest: the accent-100 ground, the accent-400 border and a
// mark with the accent as its border and its fill. The tiles beside it have no
// fill, the divider as their border and an empty neutral-400 mark.
export const Chosen: Story = {
  play: async ({ canvasElement }) => {
    await expectOnlyChosenLook(canvasElement, 1);
  },
};

// No account chosen: the five tiles, none of them marked and each with the look
// of one that is not chosen.
export const NoneChosen: Story = {
  args: { accountId: null },
  play: async ({ canvasElement }) => {
    await expect(pressedStates(canvasElement), 'none chosen').toEqual([
      'false',
      'false',
      'false',
      'false',
      'false',
    ]);
    const tiles = tilesOf(canvasElement);
    await expect(
      tiles.filter((tile) => tile.matches(':hover')),
      'no tile hovered',
    ).toEqual([]);
    await expect(
      tiles.map((tile) => lookOf(tile, readOwnStyle)),
      'no tile with the chosen look',
    ).toEqual(SAMPLE_ACCOUNTS.map(() => otherLook()));
  },
};

// Another account chosen: its tile takes the chosen look, the first one loses
// it.
export const ChoiceMoves: Story = {
  render: (args) => <CardWithChoice {...args} />,
  play: async ({ canvasElement }) => {
    release(canvasElement);
    await userEvent.click(theTile(canvasElement, 3));
    theHolder(canvasElement).setAttribute('data-resting', '');
    await expectOnlyChosenLook(canvasElement, 3);
  },
};

// Under the pointer a tile's ground is the --sb-hover fill, the chosen one's
// too (ImportWizard.dc.html, style-hover). Its border and its mark stay.
export const Hover: Story = {
  play: async ({ canvasElement }) => {
    release(canvasElement);
    await expect(
      [1, 2].map((index) =>
        lookOf(theTile(canvasElement, index), readHoveredStyle),
      ),
      'the chosen tile hovered, then another',
    ).toEqual([chosenLook(HOVER_FILL), otherLook(HOVER_FILL)]);
  },
};

// The mark's solid border is 1.5 px wide, which a screen with two device pixels
// to a CSS pixel shows.
export const DoubleScale: Story = {
  render: (args) => (
    <DoubleScaleHolder data-testid="holder" data-resting="">
      <TargetAccountCard {...args} />
    </DoubleScaleHolder>
  ),
  play: async ({ canvasElement }) => {
    const tiles = tilesOf(canvasElement);
    await expect(tiles, 'five tiles').toHaveLength(SAMPLE_ACCOUNTS.length);
    for (const tile of tiles) {
      const style = getComputedStyle(partsOf(tile).mark);
      for (const side of ['Top', 'Right', 'Bottom', 'Left'] as const) {
        await expect(style[`border${side}Style`], `${side} style`).toBe(
          'solid',
        );
        await expect(style[`border${side}Width`], `${side} width`).toBe(
          MARK_BORDER,
        );
      }
    }
  },
};

// Names too long for a narrow tile: the mark keeps its 16 px beside one that
// cannot break; one that can wraps, its lines at the left, while the type keeps
// its one line at the right and the mark and the type stay centred.
export const LongNames: Story = {
  args: { accounts: LONG_ACCOUNTS, accountId: 'unbroken' },
  render: (args) => (
    <NarrowHolder data-testid="holder" data-resting="">
      <TargetAccountCard {...args} />
    </NarrowHolder>
  ),
  play: async ({ canvasElement }) => {
    const unbroken = partsOf(theTile(canvasElement, 0));
    await expect(
      unbroken.mark.getBoundingClientRect().width,
      'the mark keeps its width',
    ).toBeCloseTo(MARK_SIZE, 1);

    const tile = theTile(canvasElement, 1);
    const box = tile.getBoundingClientRect();
    const parts = partsOf(tile);
    const mark = parts.mark.getBoundingClientRect();
    const type = parts.type.getBoundingClientRect();
    await expect(
      parts.name.getBoundingClientRect().height,
      'the name wraps',
    ).toBeGreaterThan(NAME_LINE * 1.5);
    await expect(type.height, 'the type on one line').toBeCloseTo(TYPE_LINE, 1);
    await expect(
      box.right - readTextBox(parts.type).right,
      'the type at the right',
    ).toBeCloseTo(BORDER + TILE_PADDING_X, 1);
    await expect(middleY(mark), 'mark centred').toBeCloseTo(middleY(box), 1);
    await expect(middleY(type), 'type centred').toBeCloseTo(middleY(box), 1);

    // Each of its lines starts where the name does.
    const range = document.createRange();
    range.selectNodeContents(parts.name);
    for (const line of range.getClientRects()) {
      await expect(line.left - mark.right, 'line at the left').toBeCloseTo(
        PART_GAP,
        1,
      );
    }
  },
};

// A click reports the account's id once. The chosen one is the account the
// props name: it stays until they name another.
export const Choosing: Story = {
  args: { accountId: 'darlehen' },
  play: async ({ args, canvasElement }) => {
    const lastChosen = ['false', 'false', 'false', 'false', 'true'];
    await expect(pressedStates(canvasElement), 'the last chosen').toEqual(
      lastChosen,
    );
    release(canvasElement);
    await userEvent.click(theTile(canvasElement, 3));
    await expect(args.onChoose).toHaveBeenCalledTimes(1);
    await expect(args.onChoose).toHaveBeenCalledWith('card');
    await expect(pressedStates(canvasElement), 'still the last').toEqual(
      lastChosen,
    );
  },
};

// The keyboard reaches the tiles in list order, each shows the focus ring, and
// Enter on the focused one reports its account's id once.
export const Keyboard: Story = {
  play: async ({ args, canvasElement }) => {
    release(canvasElement);
    for (const index of [0, 1, 2]) {
      await userEvent.tab();
      await expectFocusRing(theTile(canvasElement, index));
    }
    await expect(
      args.onChoose,
      'focus alone chooses nothing',
    ).toHaveBeenCalledTimes(0);
    await userEvent.keyboard('{Enter}');
    await expect(args.onChoose).toHaveBeenCalledTimes(1);
    await expect(args.onChoose).toHaveBeenCalledWith('renault');
  },
};

import type { ComponentProps } from 'react';
import type { Category } from '@dashcash/contract';
import type { Meta, StoryObj } from '@storybook/react-vite';
import styled from 'styled-components';
import { expect, fn, userEvent, within } from 'storybook/test';
import { expectFocusRing } from '../../../test-support/expectFocusRing/expectFocusRing.ts';
import {
  ALL_COLOURS_TAKEN,
  SAMPLE_CATEGORIES,
} from '../../../test-support/fakeCategories/fakeCategories.ts';
import { readComputedColour } from '../../../test-support/readComputedColour/readComputedColour.ts';
import { readHoveredStyle } from '../../../test-support/readHoveredStyle/readHoveredStyle.ts';
import { setViewport } from '../../../test-support/setViewport/setViewport.ts';
import { takeElementAt } from '../../../test-support/takeElementAt/takeElementAt.ts';
import { ColourPicker } from './ColourPicker.tsx';

type Colour = Category['colour'];

// The colours of the Colour picker as a reader sees them, written out from
// store.js CAT_HUES, --sb-cat-1 to --sb-cat-40 and the 17 samples, apart from
// the Theme and the domain: number, value and the sample that has it. Four rows
// of ten, by hue.
const SHOWN_COLOURS: [Colour, string, string?][] = [
  [27, '#ec8daa'],
  [14, '#ef8d99', 'Insurance'],
  [35, '#f08e8e'],
  [1, '#f08f87', 'Groceries'],
  [22, '#f0907c'],
  [9, '#ed946c', 'Gifts'],
  [30, '#e99863'],
  [17, '#e29d56', 'Wohngeld'],
  [38, '#dca150'],
  [4, '#d8a44e', 'Leisure'],

  [25, '#d1a84b'],
  [12, '#c3ae4c', 'Utilities'],
  [33, '#b9b250'],
  [20, '#a8b85b'],
  [7, '#95bd6a', 'Hobbies'],
  [28, '#88c074'],
  [15, '#72c385', 'Subscriptions'],
  [36, '#65c590'],
  [2, '#5cc697', 'Dining out'],
  [23, '#4ec6a3'],

  [10, '#39c6b4', 'Cash'],
  [31, '#2fc6bf'],
  [18, '#2bc4cf'],
  [39, '#30c2d8'],
  [5, '#36c1dd', 'Pets'],
  [26, '#42bee5'],
  [13, '#57baef', 'Phone & internet'],
  [34, '#64b6f4'],
  [21, '#79b1f9'],
  [8, '#8dabfa', 'Health'],

  [29, '#98a7fa'],
  [16, '#aaa1f6', 'Salary'],
  [37, '#b49ef2'],
  [3, '#ba9cef', 'Shopping'],
  [24, '#c399e9'],
  [11, '#d094dd', 'Rent'],
  [32, '#d792d5'],
  [19, '#e18fc6'],
  [40, '#e68ebc'],
  [6, '#e88db5', 'Transport'],
];

// The borders, written out from dashcash-dark.css: --color-divider at rest,
// --color-accent-600 for the value, --color-accent-400 under the pointer.
const DIVIDER = 'color-mix(in srgb, #e9f1fa 16%, transparent)';
const ACCENT_600 = '#94bce3';
const ACCENT_400 = '#597ea3';
const TRANSPARENT = 'transparent';

// CategoryList.dc.html: a used colour's square at 45 %, and the thin diagonal
// over it, --color-text at 70 %, from the top left to the bottom right corner.
const DIMMED = 0.45;
const CROSS =
  'linear-gradient(to top right, transparent calc(50% - 0.75px), #e9f1fa calc(50% - 0.75px), #e9f1fa calc(50% + 0.75px), transparent calc(50% + 0.75px))';
const CROSS_OPACITY = 0.7;

// CategoryList.dc.html: ten 30 px columns, 6 px apart; a 30 px button with a
// 1 px border and a 16 px square in its middle.
const COLUMNS = 10;
const BUTTON = 30;
const PITCH = 36;
const BORDER = 1;
const SQUARE = 16;
const SQUARE_INSET = 7;
const CROSS_SIZE = 28;

// Wider than ten columns need, so the grid shows that it keeps their width.
const VIEWPORT = { width: 800, height: 600 };

const GROCERIES_ID = 'groceries';

// Holds the picker out of the pointer's reach while its resting colours are
// read: Chromium on Linux can apply :hover without pointer movement.
const RestingHolder = styled.div`
  pointer-events: none;
`;

function renderAtRest(args: ComponentProps<typeof ColourPicker>) {
  return (
    <RestingHolder>
      <ColourPicker {...args} />
    </RestingHolder>
  );
}

// The picker as a form shows it, within the pointer's reach.
function renderInReach(args: ComponentProps<typeof ColourPicker>) {
  return <ColourPicker {...args} />;
}

function buttonsOf(canvasElement: HTMLElement): HTMLButtonElement[] {
  return within(canvasElement).getAllByRole<HTMLButtonElement>('button');
}

// The button of a Category colour, found by its place in the grid.
function buttonOf(
  canvasElement: HTMLElement,
  colour: Colour,
): HTMLButtonElement {
  return takeElementAt(
    buttonsOf(canvasElement),
    SHOWN_COLOURS.findIndex(([each]) => each === colour),
  );
}

// What draws a button's content: the elements with a fill, its squares, and
// those with an image, its crosses.
function partsOf(button: HTMLElement): {
  squares: Element[];
  crosses: Element[];
} {
  const clear = readComputedColour(TRANSPARENT);
  const parts = [...button.querySelectorAll('*')];
  return {
    squares: parts.filter(
      (part) => getComputedStyle(part).backgroundColor !== clear,
    ),
    crosses: parts.filter(
      (part) => getComputedStyle(part).backgroundImage !== 'none',
    ),
  };
}

// How strongly a part of a button shows, the button's own opacity apart.
function opacityWithin(button: HTMLElement, part: Element): number {
  let opacity = 1;
  for (
    let node: Element | null = part;
    node !== null && node !== button;
    node = node.parentElement
  ) {
    opacity *= Number(getComputedStyle(node).opacity);
  }
  return opacity;
}

// The four sides of a border: top, right, bottom, left.
function bordersOf(style: CSSStyleDeclaration): string[] {
  return (['Top', 'Right', 'Bottom', 'Left'] as const).map((side) =>
    [
      style[`border${side}Width`],
      style[`border${side}Style`],
      style[`border${side}Color`],
    ].join(' '),
  );
}

// A 1 px border of this colour on all four sides.
function borderIn(colour: string): string[] {
  return Array.from(
    { length: 4 },
    () => `1px solid ${readComputedColour(colour)}`,
  );
}

// What Chromium computes for a CSS image, to compare it with an element's.
function readComputedImage(css: string): string {
  const probe = document.createElement('span');
  probe.style.backgroundImage = css;
  if (probe.style.backgroundImage === '') {
    throw new Error(`not a CSS image: ${css}`);
  }
  document.body.append(probe);
  try {
    return getComputedStyle(probe).backgroundImage;
  } finally {
    probe.remove();
  }
}

type Look = {
  title: string;
  type: string;
  pressed: string | null;
  disabled: boolean;
  cursor: string;
  borders: string[];
  fill: string;
  opacity: string;
  squares: { colour: string; opacity: number }[];
  crosses: { image: string; opacity: number }[];
};

function readLook(button: HTMLButtonElement): Look {
  const style = getComputedStyle(button);
  const { squares, crosses } = partsOf(button);
  return {
    title: button.title,
    type: button.type,
    pressed: button.getAttribute('aria-pressed'),
    disabled: button.disabled,
    cursor: style.cursor,
    borders: bordersOf(style),
    fill: style.backgroundColor,
    opacity: style.opacity,
    squares: squares.map((square) => ({
      colour: getComputedStyle(square).backgroundColor,
      opacity: opacityWithin(button, square),
    })),
    crosses: crosses.map((cross) => ({
      image: getComputedStyle(cross).backgroundImage,
      opacity: opacityWithin(button, cross),
    })),
  };
}

type PickerState = {
  value: Colour;
  // The name of the category that has a colour, the edited one left out.
  ownerOf: (colour: Colour, sampleOwner?: string) => string | undefined;
  // Whether a used colour can be picked.
  usedPickable: boolean;
};

function sampleOwnerOf(_: Colour, sampleOwner?: string): string | undefined {
  return sampleOwner;
}

function nameOf(colour: Colour, value: Colour, owner?: string): string {
  if (owner !== undefined) {
    return `Used by ${owner}`;
  }
  return colour === value
    ? `Colour ${String(colour)} (selected)`
    : `Colour ${String(colour)}`;
}

// The 40 buttons at rest, in hue order: each with its name and the same title,
// only the value pressed and in accent-600, a used colour dimmed and crossed
// out, and disabled unless used colours can be picked.
async function expectColours(
  canvasElement: HTMLElement,
  { value, ownerOf, usedPickable }: PickerState,
): Promise<void> {
  const buttons = buttonsOf(canvasElement);
  await expect(buttons, 'the buttons').toHaveLength(SHOWN_COLOURS.length);
  await expect(
    buttons.filter((button) => button.matches(':hover')),
    'no button hovered',
  ).toEqual([]);

  for (const [index, [colour, css, sampleOwner]] of SHOWN_COLOURS.entries()) {
    const button = takeElementAt(buttons, index);
    const owner = ownerOf(colour, sampleOwner);
    const selected = colour === value;
    const used = owner !== undefined && !selected;
    const disabled = used && !usedPickable;
    const name = nameOf(colour, value, owner);
    await expect(button, `${String(colour)}: name`).toHaveAccessibleName(name);
    const expected: Look = {
      title: name,
      type: 'button',
      pressed: String(selected),
      disabled,
      cursor: disabled ? 'not-allowed' : 'pointer',
      borders: borderIn(selected ? ACCENT_600 : DIVIDER),
      fill: readComputedColour(TRANSPARENT),
      opacity: '1',
      squares: [
        { colour: readComputedColour(css), opacity: used ? DIMMED : 1 },
      ],
      crosses: used
        ? [{ image: readComputedImage(CROSS), opacity: CROSS_OPACITY }]
        : [],
    };
    await expect(readLook(button), `${String(colour)}: look`).toEqual(expected);
  }
}

type Place = { left: number; top: number; width: number; height: number };

// Where an element stands from another's top left corner, to a tenth of a px.
function placeIn(origin: Element, element: Element): Place {
  const from = origin.getBoundingClientRect();
  const box = element.getBoundingClientRect();
  const round = (length: number): number => Math.round(length * 10) / 10;
  return {
    left: round(box.left - from.left),
    top: round(box.top - from.top),
    width: round(box.width),
    height: round(box.height),
  };
}

const meta = {
  title: 'Features/ColourPicker',
  component: ColourPicker,
  render: renderAtRest,
  args: { value: 18, categories: SAMPLE_CATEGORIES, onChange: fn() },
  beforeEach: async () => {
    await setViewport(VIEWPORT.width, VIEWPORT.height);
  },
} satisfies Meta<typeof ColourPicker>;

export default meta;

type Story = StoryObj<typeof meta>;

// Without a category all 40 colours are free: four rows of ten 30 px buttons
// in hue order, 6 px apart, a 16 px square in the middle of each.
export const FortyFreeColours: Story = {
  args: { value: 3, categories: [] },
  play: async ({ canvasElement }) => {
    await expectColours(canvasElement, {
      value: 3,
      ownerOf: () => undefined,
      usedPickable: false,
    });

    const buttons = buttonsOf(canvasElement);
    const first = takeElementAt(buttons, 0);
    await expect(
      buttons.map((button) => placeIn(first, button)),
      'four rows of ten',
    ).toEqual(
      SHOWN_COLOURS.map((_, index) => ({
        left: (index % COLUMNS) * PITCH,
        top: Math.floor(index / COLUMNS) * PITCH,
        width: BUTTON,
        height: BUTTON,
      })),
    );
    await expect(
      buttons.map((button) =>
        partsOf(button).squares.map((square) => placeIn(button, square)),
      ),
      'a square in the middle of each',
    ).toEqual(
      SHOWN_COLOURS.map(() => [
        {
          left: SQUARE_INSET,
          top: SQUARE_INSET,
          width: SQUARE,
          height: SQUARE,
        },
      ]),
    );
  },
};

// The 17 samples' colours are named by their owner, dimmed, crossed out and
// disabled. The cross fills the button inside its border, over the square.
export const SeventeenTaken: Story = {
  play: async ({ canvasElement }) => {
    await expectColours(canvasElement, {
      value: 18,
      ownerOf: sampleOwnerOf,
      usedPickable: false,
    });

    const taken = SHOWN_COLOURS.filter(([, , owner]) => owner !== undefined);
    await expect(taken, 'the samples').toHaveLength(17);
    for (const [colour] of taken) {
      const button = buttonOf(canvasElement, colour);
      const { squares, crosses } = partsOf(button);
      const square = takeElementAt(squares, 0);
      const cross = takeElementAt(crosses, 0);
      await expect(
        placeIn(button, cross),
        `${String(colour)}: corner to corner`,
      ).toEqual({
        left: BORDER,
        top: BORDER,
        width: CROSS_SIZE,
        height: CROSS_SIZE,
      });
      await expect(
        square.compareDocumentPosition(cross) &
          Node.DOCUMENT_POSITION_FOLLOWING,
        `${String(colour)}: the cross over the square`,
      ).toBeGreaterThan(0);
    }
  },
};

// The value is named by its owner when another category has its colour, but it
// is neither dimmed, crossed out nor disabled.
export const ValueOwnedByAnother: Story = {
  args: { value: 1 },
  play: async ({ canvasElement }) => {
    await expectColours(canvasElement, {
      value: 1,
      ownerOf: sampleOwnerOf,
      usedPickable: false,
    });
  },
};

function ownerExceptGroceries(
  colour: Colour,
  sampleOwner?: string,
): string | undefined {
  return colour === 1 ? undefined : sampleOwner;
}

// Groceries being edited, with its own colour as the value: no one owns it.
export const OwnColourSelected: Story = {
  args: { value: 1, exceptId: GROCERIES_ID },
  play: async ({ canvasElement }) => {
    await expectColours(canvasElement, {
      value: 1,
      ownerOf: ownerExceptGroceries,
      usedPickable: false,
    });
  },
};

// Groceries being edited, with another colour picked: its own stays free.
export const OwnColourFree: Story = {
  args: { value: 18, exceptId: GROCERIES_ID },
  play: async ({ canvasElement }) => {
    await expectColours(canvasElement, {
      value: 18,
      ownerOf: ownerExceptGroceries,
      usedPickable: false,
    });
  },
};

// The samples keep their colours; an invented category has each other one.
function anyOwnerOf(colour: Colour, sampleOwner?: string): string {
  return sampleOwner ?? `Invented ${String(colour)}`;
}

// With all 40 colours taken every colour can be picked; all but the value stay
// dimmed and crossed out.
export const AllTaken: Story = {
  args: { value: 1, categories: ALL_COLOURS_TAKEN },
  play: async ({ canvasElement }) => {
    await expectColours(canvasElement, {
      value: 1,
      ownerOf: anyOwnerOf,
      usedPickable: true,
    });
  },
};

// All 40 taken, one of them by the category being edited: its own colour is
// free, so the others stay disabled.
export const AllTakenButItsOwn: Story = {
  args: { value: 1, categories: ALL_COLOURS_TAKEN, exceptId: GROCERIES_ID },
  play: async ({ canvasElement }) => {
    await expectColours(canvasElement, {
      value: 1,
      ownerOf: (colour, sampleOwner) =>
        colour === 1 ? undefined : anyOwnerOf(colour, sampleOwner),
      usedPickable: false,
    });
  },
};

// A press on a free colour reports its number, once.
export const PickingAFreeColour: Story = {
  args: { onChange: fn() },
  render: renderInReach,
  play: async ({ args, canvasElement }) => {
    await userEvent.click(buttonOf(canvasElement, 27));
    await expect(args.onChange).toHaveBeenCalledTimes(1);
    await expect(args.onChange).toHaveBeenCalledWith(27);
  },
};

// A press on a disabled colour reports nothing.
export const PressingADisabledColour: Story = {
  args: { onChange: fn() },
  render: renderInReach,
  play: async ({ args, canvasElement }) => {
    await userEvent.click(buttonOf(canvasElement, 14));
    await expect(args.onChange).not.toHaveBeenCalled();
  },
};

// Once all are taken, a press on a used colour reports its number, once.
export const PickingAUsedColour: Story = {
  args: { value: 1, categories: ALL_COLOURS_TAKEN, onChange: fn() },
  render: renderInReach,
  play: async ({ args, canvasElement }) => {
    await userEvent.click(buttonOf(canvasElement, 14));
    await expect(args.onChange).toHaveBeenCalledTimes(1);
    await expect(args.onChange).toHaveBeenCalledWith(14);
  },
};

// CategoryList.dc.html: under the pointer the border of a free colour and of
// the value turns accent-400; a disabled one keeps the divider.
export const Hover: Story = {
  play: async ({ canvasElement }) => {
    await expect(
      readHoveredStyle(buttonOf(canvasElement, 27), bordersOf),
      'a free colour',
    ).toEqual(borderIn(ACCENT_400));
    await expect(
      readHoveredStyle(buttonOf(canvasElement, 18), bordersOf),
      'the value',
    ).toEqual(borderIn(ACCENT_400));
    await expect(
      readHoveredStyle(buttonOf(canvasElement, 14), bordersOf),
      'a disabled colour',
    ).toEqual(borderIn(DIVIDER));
  },
};

// Once all are taken a used colour is not disabled, so its border turns too.
export const HoverAllTaken: Story = {
  args: { value: 1, categories: ALL_COLOURS_TAKEN },
  play: async ({ canvasElement }) => {
    await expect(
      readHoveredStyle(buttonOf(canvasElement, 14), bordersOf),
      'a used colour',
    ).toEqual(borderIn(ACCENT_400));
  },
};

// From the keyboard: Tab goes from free colour to free colour past the
// disabled ones, each with the focus ring; Enter and Space pick the focused
// one.
export const Keyboard: Story = {
  args: { onChange: fn() },
  render: renderInReach,
  play: async ({ args, canvasElement }) => {
    await userEvent.tab();
    await expectFocusRing(buttonOf(canvasElement, 27));
    await userEvent.tab();
    await expectFocusRing(buttonOf(canvasElement, 35));
    await userEvent.keyboard('{Enter}');
    await expect(args.onChange).toHaveBeenCalledTimes(1);
    await expect(args.onChange).toHaveBeenLastCalledWith(35);

    await userEvent.tab();
    await expectFocusRing(buttonOf(canvasElement, 22));
    await userEvent.keyboard(' ');
    await expect(args.onChange).toHaveBeenCalledTimes(2);
    await expect(args.onChange).toHaveBeenLastCalledWith(22);
  },
};

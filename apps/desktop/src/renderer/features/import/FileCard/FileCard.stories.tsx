import type { ComponentProps } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import styled from 'styled-components';
import {
  expect,
  fireEvent,
  fn,
  mocked,
  userEvent,
  within,
} from 'storybook/test';
import { Card } from '../../../components/Card/Card.tsx';
import { Icon } from '../../../primitives/Icon/Icon.tsx';
import { expectFocusRing } from '../../../test-support/expectFocusRing/expectFocusRing.ts';
import { expectRestingColour } from '../../../test-support/expectRestingColour/expectRestingColour.ts';
import { createSampleFile } from '../../../test-support/fakeImport/fakeImport.ts';
import { findReference } from '../../../test-support/findReference/findReference.ts';
import { readComputedColour } from '../../../test-support/readComputedColour/readComputedColour.ts';
import { readFirstFamily } from '../../../test-support/readFirstFamily/readFirstFamily.ts';
import { readHoveredStyle } from '../../../test-support/readHoveredStyle/readHoveredStyle.ts';
import { readTextBox } from '../../../test-support/readTextBox/readTextBox.ts';
import { readTexts } from '../../../test-support/readTexts/readTexts.ts';
import { FileCard } from './FileCard.tsx';

// The colours a reader sees, written out from dashcash-dark.css apart from the
// Theme.
// --color-neutral-400: the zone's border
const NEUTRAL_400 = '#5b6a7a';
// --color-text: the zone's heading, and under the pointer its icon and line
const INK = '#e9f1fa';
// --sb-text-muted: the icon and the line
const TEXT_MUTED = 'color-mix(in srgb, #e9f1fa 62%, transparent)';
// --color-accent: the border under the pointer
const ACCENT = '#749dc4';
const TRANSPARENT = 'transparent';

// ImportWizard.dc.html, the block "CSV file".
const ZONE_HEIGHT = 190;
const PART_GAP = 10;
const BORDER = 1;
const ICON_SIZE = 26;
const HEADING_FONT_SIZE = '19px';
const LINE_FONT_SIZE = '13px';
// 19 and 13 px at the body's line-height of 1.55.
const HEADING_LINE = 29.45;
const LINE_LINE = 20.15;
// Card.dc.html: the padding lg (--space-6) inside its hairline, and the gap
// below its header (--space-3).
const CARD_INSET = 20.4 + 1;
const HEADER_GAP = 10.2;

// The card's width in a wide window, and a height its content does not need.
const WIDTH = 480;
const TALL_HEIGHT = 480;

const KICKER = 'Step 1';
const TITLE = 'CSV file';
const HEADING = 'Drop a bank CSV here';
const LINE = 'or click to choose a file · any date range, overlaps are fine';

// The ticket's one prop, required, and no other. Typecheck fails when it is
// missing, turns optional or changes its type, or when another is added.
type FileCardProps = ComponentProps<typeof FileCard>;
type ListedProps = { onFile: (file: File) => void };
type Exactly<Actual, Expected> = [Actual] extends [Expected]
  ? [Expected] extends [Actual]
    ? true
    : false
  : false;
const ONLY_THE_LISTED_PROPS: Exactly<keyof FileCardProps, keyof ListedProps> =
  true;
const THE_LISTED_TYPES: Exactly<FileCardProps, ListedProps> = true;

// The card's place in the canvas. While resting colours are read, it holds the
// card out of the pointer's reach: Chromium on Linux can apply :hover without
// pointer movement.
const Holder = styled.div`
  width: ${WIDTH}px;

  &[data-resting] {
    pointer-events: none;
  }
`;

const TallHolder = styled(Holder)`
  height: ${TALL_HEIGHT}px;
`;

function theHolder(canvasElement: HTMLElement): HTMLElement {
  return within(canvasElement).getByTestId('holder');
}

// Lets the pointer reach the card again.
function release(canvasElement: HTMLElement): void {
  theHolder(canvasElement).removeAttribute('data-resting');
}

// The card: the first element the holder holds.
function theCard(canvasElement: HTMLElement): Element {
  const card = theHolder(canvasElement).firstElementChild;
  if (card === null) {
    throw new Error('no card');
  }
  return card;
}

// The drop zone: the card's only button.
function theZone(canvasElement: HTMLElement): HTMLElement {
  return within(theHolder(canvasElement)).getByRole('button');
}

type Parts = { icon: SVGElement; heading: HTMLElement; line: HTMLElement };

function partsOf(zone: HTMLElement): Parts {
  const icon = zone.querySelector('svg');
  if (icon === null) {
    throw new Error('a zone without an icon');
  }
  return {
    icon,
    heading: within(zone).getByText(HEADING),
    line: within(zone).getByText(LINE),
  };
}

// The one file input, which no role finds because it is hidden.
function theInput(canvasElement: HTMLElement): HTMLInputElement {
  const inputs =
    canvasElement.querySelectorAll<HTMLInputElement>('input[type="file"]');
  const [input] = inputs;
  if (input === undefined || inputs.length > 1) {
    throw new Error(`${String(inputs.length)} file inputs instead of one`);
  }
  return input;
}

// How often `act` opens the file dialog, seen by the input's click. The dialog
// itself is held back, so that no window opens over Storybook.
async function countOpenings(
  canvasElement: HTMLElement,
  act: () => Promise<unknown>,
): Promise<number> {
  const input = theInput(canvasElement);
  let openings = 0;
  const count = (event: Event) => {
    event.preventDefault();
    openings += 1;
  };
  input.addEventListener('click', count);
  try {
    await act();
  } finally {
    input.removeEventListener('click', count);
  }
  return openings;
}

// A click on the zone, then this file chosen in the dialog. Like a browser,
// `upload` reports no change when the input still holds the same file.
async function chooseFile(
  canvasElement: HTMLElement,
  file: File,
): Promise<void> {
  await countOpenings(canvasElement, () =>
    userEvent.click(theZone(canvasElement)),
  );
  await userEvent.upload(theInput(canvasElement), file);
}

// The files reported so far are exactly these, by identity: two File objects
// always compare equal.
async function expectReported(
  onFile: FileCardProps['onFile'],
  files: File[],
  label: string,
): Promise<void> {
  const reported = mocked(onFile).mock.calls.map(([file]) => file);
  await expect(reported.length, `${label}: how many`).toBe(files.length);
  await expect(
    reported.every((file, index) => file === files[index]),
    `${label}: which`,
  ).toBe(true);
}

function readBorder(style: CSSStyleDeclaration): string[] {
  return [
    style.borderTopColor,
    style.borderRightColor,
    style.borderBottomColor,
    style.borderLeftColor,
  ];
}

function readColour(style: CSSStyleDeclaration): string {
  return style.color;
}

function fourSides(colour: string): string[] {
  return Array.from({ length: 4 }, () => readComputedColour(colour));
}

function middleX(box: DOMRect): number {
  return (box.left + box.right) / 2;
}

// The zone stands below the titles and takes the rest of the card inside its
// padding: its whole width, and its height down to the bottom. The hidden input
// takes no room.
async function expectZoneFillsCard(canvasElement: HTMLElement): Promise<void> {
  const card = theCard(canvasElement).getBoundingClientRect();
  const title = within(theHolder(canvasElement))
    .getByText(TITLE)
    .getBoundingClientRect();
  const zone = theZone(canvasElement).getBoundingClientRect();
  await expect(zone.top - title.bottom, 'below the titles').toBeCloseTo(
    HEADER_GAP,
    1,
  );
  await expect(zone.left - card.left, 'left').toBeCloseTo(CARD_INSET, 1);
  await expect(card.right - zone.right, 'right').toBeCloseTo(CARD_INSET, 1);
  await expect(card.bottom - zone.bottom, 'bottom').toBeCloseTo(CARD_INSET, 1);
}

// The icon, the heading and the line stand one below the other, 10 px apart,
// and as a group in the middle of the zone, each centred.
async function expectPartsCentred(zone: HTMLElement): Promise<void> {
  const box = zone.getBoundingClientRect();
  const parts = partsOf(zone);
  const icon = parts.icon.getBoundingClientRect();
  const heading = parts.heading.getBoundingClientRect();
  const line = parts.line.getBoundingClientRect();

  await expect(icon.width, 'icon width').toBeCloseTo(ICON_SIZE, 1);
  await expect(icon.height, 'icon height').toBeCloseTo(ICON_SIZE, 1);
  await expect(heading.height, 'heading height').toBeCloseTo(HEADING_LINE, 1);
  await expect(line.height, 'line height').toBeCloseTo(LINE_LINE, 1);

  await expect(heading.top - icon.bottom, 'icon to heading').toBeCloseTo(
    PART_GAP,
    1,
  );
  await expect(line.top - heading.bottom, 'heading to line').toBeCloseTo(
    PART_GAP,
    1,
  );
  await expect(
    icon.top - box.top - (box.bottom - line.bottom),
    'as much room above as below',
  ).toBeCloseTo(0, 1);

  await expect(middleX(icon), 'icon centred').toBeCloseTo(middleX(box), 1);
  await expect(
    middleX(readTextBox(parts.heading)),
    'heading centred',
  ).toBeCloseTo(middleX(box), 1);
  await expect(middleX(readTextBox(parts.line)), 'line centred').toBeCloseTo(
    middleX(box),
    1,
  );
}

const meta = {
  title: 'Features/FileCard',
  component: FileCard,
  args: { onFile: fn() },
  render: (args) => (
    <>
      <Holder data-testid="holder" data-resting="">
        <FileCard {...args} />
      </Holder>
      <div data-testid="card-reference" hidden>
        <Card kicker={KICKER} title={TITLE} padding="lg">
          {null}
        </Card>
      </div>
      <div data-testid="icon-reference" hidden>
        <Icon glyph="upload" size={ICON_SIZE} />
      </div>
    </>
  ),
} satisfies Meta<typeof FileCard>;

export default meta;

type Story = StoryObj<typeof meta>;

// A Card with padding lg under "Step 1" and "CSV file"; in it one button with
// the upload icon, its heading and its line.
export const Empty: Story = {
  play: async ({ canvasElement }) => {
    await expect(ONLY_THE_LISTED_PROPS).toBe(true);
    await expect(THE_LISTED_TYPES).toBe(true);

    const card = theCard(canvasElement);
    const reference = findReference(canvasElement, 'card-reference');
    await expect(
      card.cloneNode(false).isEqualNode(reference.cloneNode(false)),
      'a Card with padding lg',
    ).toBe(true);
    await expect(readTexts(theHolder(canvasElement)), 'every text').toEqual([
      KICKER,
      TITLE,
      HEADING,
      LINE,
    ]);
    await expect(readTexts(theZone(canvasElement)), 'the zone').toEqual([
      HEADING,
      LINE,
    ]);
    await expect(
      partsOf(theZone(canvasElement)).icon.isEqualNode(
        findReference(canvasElement, 'icon-reference'),
      ),
      'the upload icon',
    ).toBe(true);
  },
};

// In a card of its own height the zone is 190 px high, more than its content
// needs.
export const OwnHeight: Story = {
  play: async ({ canvasElement }) => {
    const zone = theZone(canvasElement);
    await expect(zone.getBoundingClientRect().height, 'height').toBeCloseTo(
      ZONE_HEIGHT,
      1,
    );
    await expectZoneFillsCard(canvasElement);
    await expectPartsCentred(zone);
  },
};

// In a taller card, as beside a higher Target account card, the zone grows with
// it and keeps its content in the middle.
export const TallCard: Story = {
  render: (args) => (
    <TallHolder data-testid="holder" data-resting="">
      <FileCard {...args} />
    </TallHolder>
  ),
  play: async ({ canvasElement }) => {
    await expect(
      theCard(canvasElement).getBoundingClientRect().height,
      'a taller card',
    ).toBeCloseTo(TALL_HEIGHT, 1);
    await expectZoneFillsCard(canvasElement);
    await expectPartsCentred(theZone(canvasElement));
  },
};

// At rest: no ground, a dashed neutral-400 hairline and the pointer cursor; the
// icon and the 13 px line muted, the heading in Barlow Condensed 600 at 19 px
// in the ink.
export const Resting: Story = {
  play: async ({ canvasElement }) => {
    const holder = theHolder(canvasElement);
    const zone = theZone(canvasElement);
    const parts = partsOf(zone);
    await expect(holder.hasAttribute('data-resting'), 'held at rest').toBe(
      true,
    );
    await expect(zone.matches(':hover'), 'zone hovered').toBe(false);

    const style = getComputedStyle(zone);
    await expect(style.backgroundColor, 'no ground').toBe(
      readComputedColour(TRANSPARENT),
    );
    await expect(readBorder(style), 'border colour').toEqual(
      fourSides(NEUTRAL_400),
    );
    for (const side of ['Top', 'Right', 'Bottom', 'Left'] as const) {
      await expect(style[`border${side}Style`], `${side} style`).toBe('dashed');
      await expect(style[`border${side}Width`], `${side} width`).toBe(
        `${String(BORDER)}px`,
      );
    }
    await expect(style.cursor, 'pointer cursor').toBe('pointer');

    await expect(getComputedStyle(parts.icon).color, 'icon colour').toBe(
      readComputedColour(TEXT_MUTED),
    );
    await expectRestingColour(holder, HEADING, INK);
    await expectRestingColour(holder, LINE, TEXT_MUTED);

    const heading = getComputedStyle(parts.heading);
    await expect(readFirstFamily(heading), 'heading font').toBe(
      'Barlow Condensed',
    );
    await expect(heading.fontWeight, 'heading weight').toBe('600');
    await expect(heading.fontSize, 'heading size').toBe(HEADING_FONT_SIZE);
    const line = getComputedStyle(parts.line);
    await expect(readFirstFamily(line), 'line font').toBe('Barlow');
    await expect(line.fontSize, 'line size').toBe(LINE_FONT_SIZE);
  },
};

// Under the pointer the border turns to the accent, the icon and the line to
// the ink (ImportWizard.dc.html, style-hover). The heading stays in the ink and
// the zone without a ground.
export const Hover: Story = {
  play: async ({ canvasElement }) => {
    release(canvasElement);
    const zone = theZone(canvasElement);
    const parts = partsOf(zone);
    await expect(readHoveredStyle(zone, readBorder), 'border').toEqual(
      fourSides(ACCENT),
    );
    await expect(readHoveredStyle(parts.icon, readColour), 'icon').toBe(
      readComputedColour(INK),
    );
    await expect(readHoveredStyle(parts.line, readColour), 'line').toBe(
      readComputedColour(INK),
    );
    await expect(readHoveredStyle(parts.heading, readColour), 'heading').toBe(
      readComputedColour(INK),
    );
    await expect(
      readHoveredStyle(zone, (style) => style.backgroundColor),
      'no ground',
    ).toBe(readComputedColour(TRANSPARENT));
  },
};

// The dialog offers ".csv" files and takes one; its input cannot be seen. A
// click on the zone opens it once and reports nothing by itself.
export const Click: Story = {
  play: async ({ args, canvasElement }) => {
    release(canvasElement);
    const input = theInput(canvasElement);
    await expect(input.accept, 'offers .csv files').toBe('.csv');
    await expect(input.multiple, 'takes several files').toBe(false);
    await expect(
      input.checkVisibility({
        opacityProperty: true,
        visibilityProperty: true,
      }),
      'the input shows',
    ).toBe(false);

    await expect(
      await countOpenings(canvasElement, () =>
        userEvent.click(theZone(canvasElement)),
      ),
      'dialogs opened',
    ).toBe(1);
    await expectReported(args.onFile, [], 'a click alone');
  },
};

// The keyboard reaches the zone and nothing else in the card: from the button
// before it to the zone, then to the button after it. The zone shows the focus
// ring, and Enter on it opens the dialog once.
export const Keyboard: Story = {
  render: (args) => (
    <>
      <button type="button">Before</button>
      <Holder data-testid="holder">
        <FileCard {...args} />
      </Holder>
      <button type="button">After</button>
    </>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.tab();
    await expect(
      canvas.getByRole('button', { name: 'Before' }),
      'starts before the card',
    ).toHaveFocus();

    const openings = await countOpenings(canvasElement, async () => {
      await userEvent.tab();
      await expectFocusRing(theZone(canvasElement));
    });
    await expect(openings, 'focus alone opens nothing').toBe(0);
    await expect(
      await countOpenings(canvasElement, () => userEvent.keyboard('{Enter}')),
      'dialogs opened by Enter',
    ).toBe(1);

    await userEvent.tab();
    await expect(
      canvas.getByRole('button', { name: 'After' }),
      'leaves the card after the zone',
    ).toHaveFocus();
  },
};

// A chosen file is reported once, the same one chosen again is reported again,
// and then another one.
export const Choosing: Story = {
  play: async ({ args, canvasElement }) => {
    release(canvasElement);
    const file = createSampleFile();
    const other = createSampleFile();
    await chooseFile(canvasElement, file);
    await expectReported(args.onFile, [file], 'chosen');
    await chooseFile(canvasElement, file);
    await expectReported(args.onFile, [file, file], 'the same again');
    await chooseFile(canvasElement, other);
    await expectReported(args.onFile, [file, file, other], 'another');
  },
};

// A dialog closed without a file reports nothing: neither its cancel nor a
// change that leaves the input empty.
export const ClosedWithoutFile: Story = {
  play: async ({ args, canvasElement }) => {
    const input = theInput(canvasElement);
    await fireEvent(input, new Event('cancel', { bubbles: true }));
    await fireEvent.change(input);
    await expectReported(args.onFile, [], 'closed');
  },
};

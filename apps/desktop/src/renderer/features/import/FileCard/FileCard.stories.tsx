import { useState, type ComponentProps } from 'react';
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
import { Button } from '../../../primitives/Button/Button.tsx';
import { Icon } from '../../../primitives/Icon/Icon.tsx';
import { Tag } from '../../../primitives/Tag/Tag.tsx';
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
// --color-accent: the border under the pointer, and while something is dragged
// over the zone
const ACCENT = '#749dc4';
// --color-accent-100: the ground while something is dragged over the zone
const ACCENT_100 = '#22384d';
const TRANSPARENT = 'transparent';
// --color-divider: the border of the slot
const DIVIDER = 'color-mix(in srgb, #e9f1fa 16%, transparent)';
// --color-accent-600: the slot's icon
const ACCENT_600 = '#94bce3';
// --sb-text-faint, raised to 4.5:1: the slot's size line
const TEXT_FAINT = 'color-mix(in srgb, #e9f1fa 60%, transparent)';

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

// ImportWizard.dc.html, the block after {{ file }}: the name and the size line
// 2 px apart, the buttons --space-2 apart, and --space-4 at the slot's sides.
const NAME_GAP = 2;
const BUTTON_GAP = 6.8;
const SLOT_PADDING = 13.6;
const NAME_FONT_SIZE = '14px';
const SIZE_FONT_SIZE = '12px';
// No letter of the long name is wider at 14 px, so a full line of it leaves
// less than this free.
const WIDEST_LETTER = 14;

// The card's width in a wide window, and a height its content does not need.
const WIDTH = 480;
const TALL_HEIGHT = 480;

const KICKER = 'Step 1';
const TITLE = 'CSV file';
const HEADING = 'Drop a bank CSV here';
const LINE = 'or click to choose a file · any date range, overlaps are fine';
const REPLACE = 'Replace file';
const REMOVE = 'Remove';
const NEW_FORMAT = 'New bank format';

const KNOWN_BANK = 'Sparkasse CSV-CAMT V2';
const SAMPLE_FILE = {
  name: 'Umsaetze_Sparkasse_Giro_2026-10-25.csv',
  size: createSampleFile().size,
};
const SAMPLE_SIZE = '8,4 KB · header row read';
// Several lines long, without a space or a hyphen to break at.
const LONG_FILE = {
  name: `${'Umsaetze_Sparkasse_Giro_Gemeinschaftskonto_'.repeat(4)}2026.csv`,
  size: 20_480,
};
const LONG_SIZE = '20,0 KB · header row read';
// The file that replaces the sample file.
const OTHER_NAME = 'Umsaetze_Sparkasse_Giro_2026-11-25.csv';
const OTHER_BYTES = 10_240;
const OTHER_SIZE = '10,0 KB · header row read';
const PASS_ON = 'Pass the file on';

// The listed props, of which only `disabled` is optional, and no other.
// Typecheck fails when one is missing, turns optional or required or changes
// its type, or when another is added.
type FileCardProps = ComponentProps<typeof FileCard>;
type ListedProps = {
  file: { name: string; size: number } | null;
  profileName: string | null;
  disabled?: boolean;
  onFile: (file: File) => void;
  onRemove: () => void;
};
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

function carryFiles(files: File[]): DataTransfer {
  const load = new DataTransfer();
  for (const file of files) {
    load.items.add(file);
  }
  return load;
}

// Something dragged that is no file.
function carryText(): DataTransfer {
  const load = new DataTransfer();
  load.setData('text/plain', 'a dragged text');
  return load;
}

// One drag event as the browser sends it. `other` is the element the drag comes
// from (dragenter) or goes to (dragleave), null outside the window. Only
// dragleave cannot be prevented.
async function sendDrag(
  type: 'dragenter' | 'dragover' | 'dragleave' | 'drop',
  target: Element,
  load: DataTransfer,
  other: Element | null = null,
): Promise<DragEvent> {
  const event = new DragEvent(type, {
    bubbles: true,
    cancelable: type !== 'dragleave',
    composed: true,
    dataTransfer: load,
    relatedTarget: other,
  });
  await fireEvent(target, event);
  return event;
}

// The drag crosses from one element to another: the browser reports the new one
// entered before it reports the old one left.
async function crossDrag(
  from: Element,
  to: Element,
  load: DataTransfer,
): Promise<void> {
  await sendDrag('dragenter', to, load, from);
  await sendDrag('dragleave', from, load, to);
}

// From beside the card onto the zone or the slot; gives the dragover there.
async function dragOnto(
  canvasElement: HTMLElement,
  load: DataTransfer,
  target: Element = theZone(canvasElement),
): Promise<DragEvent> {
  await crossDrag(theHolder(canvasElement), target, load);
  return sendDrag('dragover', target, load);
}

// The ground and border of the zone or the slot, read while the pointer is not
// over it: under the pointer the zone's border is the accent anyway.
async function expectGroundAndBorder(
  target: Element,
  ground: string,
  border: string,
  label: string,
): Promise<void> {
  await expect(target.matches(':hover'), `${label}: hovered`).toBe(false);
  const style = getComputedStyle(target);
  await expect(style.backgroundColor, `${label}: ground`).toBe(
    readComputedColour(ground),
  );
  await expect(readBorder(style), `${label}: border`).toEqual(
    fourSides(border),
  );
}

async function expectTinted(zone: HTMLElement, label: string): Promise<void> {
  await expectGroundAndBorder(zone, ACCENT_100, ACCENT, label);
}

async function expectUntinted(zone: HTMLElement, label: string): Promise<void> {
  await expectGroundAndBorder(zone, TRANSPARENT, NEUTRAL_400, label);
}

// The slot's border stays solid under the tint, where the zone's is dashed.
async function expectSlotTinted(slot: Element, label: string): Promise<void> {
  await expectGroundAndBorder(slot, ACCENT_100, ACCENT, label);
  const style = getComputedStyle(slot);
  for (const side of ['Top', 'Right', 'Bottom', 'Left'] as const) {
    await expect(style[`border${side}Style`], `${label}: ${side} style`).toBe(
      'solid',
    );
  }
}

async function expectSlotUntinted(slot: Element, label: string): Promise<void> {
  await expectGroundAndBorder(slot, TRANSPARENT, DIVIDER, label);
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

// The card shows a chosen file: its size line stands in it. Asserted before a
// part of the slot is looked up.
async function expectChosen(
  canvasElement: HTMLElement,
  size = SAMPLE_SIZE,
): Promise<void> {
  await expect(theCard(canvasElement), 'a chosen file').toHaveTextContent(size);
}

type SlotParts = {
  icon: Element;
  name: HTMLElement;
  size: HTMLElement;
  tag: Element;
  replace: HTMLElement;
  remove: HTMLElement;
};

function slotPartsOf(
  canvasElement: HTMLElement,
  tagLabel: string,
  { name, size } = { name: SAMPLE_FILE.name, size: SAMPLE_SIZE },
): SlotParts {
  const card = within(theHolder(canvasElement));
  const icon = theCard(canvasElement).querySelector('svg');
  const tag = card.getByText(tagLabel).parentElement;
  if (icon === null || tag === null) {
    throw new Error('a slot without an icon or a Tag');
  }
  return {
    icon,
    name: card.getByText(name),
    size: card.getByText(size),
    tag,
    replace: card.getByRole('button', { name: REPLACE }),
    remove: card.getByRole('button', { name: REMOVE }),
  };
}

// The slot: the smallest element around both its first part and its last.
function theSlot({ icon, remove }: SlotParts): Element {
  let slot = icon.parentElement;
  while (slot !== null && !slot.contains(remove)) {
    slot = slot.parentElement;
  }
  if (slot === null) {
    throw new Error('no slot around the icon and the buttons');
  }
  return slot;
}

// Every text of the card in order, and its parts as the primitives draw them:
// the file icon, the Tag and the two buttons, and no other button.
async function expectSlotContent(
  canvasElement: HTMLElement,
  tagLabel: string,
  tagReference: string,
): Promise<void> {
  await expect(theCard(canvasElement).textContent, 'every text').toBe(
    [
      KICKER,
      TITLE,
      SAMPLE_FILE.name,
      SAMPLE_SIZE,
      tagLabel,
      REPLACE,
      REMOVE,
    ].join(''),
  );
  const { icon, tag, replace, remove } = slotPartsOf(canvasElement, tagLabel);
  const drawn: [string, Element, string][] = [
    ['the file icon', icon, 'file-icon-reference'],
    ['the Tag', tag, tagReference],
    ['Replace file', replace, 'replace-reference'],
    ['Remove', remove, 'remove-reference'],
  ];
  for (const [label, part, reference] of drawn) {
    await expect(
      part.isEqualNode(findReference(canvasElement, reference)),
      label,
    ).toBe(true);
  }
  await expect(
    within(theHolder(canvasElement)).getAllByRole('button').length,
    'buttons',
  ).toBe(2);
}

// The card shows this file: its name, and right after it its size line.
async function expectShown(
  canvasElement: HTMLElement,
  name: string,
  size: string,
): Promise<void> {
  await expect(theCard(canvasElement), `shows ${name}`).toHaveTextContent(
    `${name}${size}`,
  );
}

// A click on Replace file opens the dialog once, then this file is chosen in it.
async function replaceFile(
  canvasElement: HTMLElement,
  file: File,
  label: string,
): Promise<void> {
  const replace = within(theHolder(canvasElement)).getByRole('button', {
    name: REPLACE,
  });
  await expect(
    await countOpenings(canvasElement, () => userEvent.click(replace)),
    `${label}: dialogs opened`,
  ).toBe(1);
  await userEvent.upload(theInput(canvasElement), file);
}

// How far an element's sides are from those of the card around it.
function readPlace(card: Element, element: Element): Record<string, number> {
  const outer = card.getBoundingClientRect();
  const inner = element.getBoundingClientRect();
  return {
    top: inner.top - outer.top,
    right: outer.right - inner.right,
    bottom: outer.bottom - inner.bottom,
    left: inner.left - outer.left,
  };
}

// The slot has the place the zone has in the same card without a file.
async function expectSlotInZonePlace(
  canvasElement: HTMLElement,
  height: number,
): Promise<void> {
  const slot = theSlot(slotPartsOf(canvasElement, NEW_FORMAT));
  const emptyCard = findReference(canvasElement, 'empty-holder');
  const zone = within(
    within(canvasElement).getByTestId('empty-holder'),
  ).getByRole('button');
  const slotPlace = readPlace(theCard(canvasElement), slot);
  for (const [side, room] of Object.entries(readPlace(emptyCard, zone))) {
    await expect(slotPlace[side], side).toBeCloseTo(room, 1);
  }
  await expect(slot.getBoundingClientRect().height, 'height').toBeCloseTo(
    height,
    1,
  );
}

// The icon, the name over its size line, the Tag and the buttons stand one
// below the other, 10 px apart, and as a group in the middle of the slot, each
// centred.
async function expectSlotPartsCentred(
  canvasElement: HTMLElement,
): Promise<void> {
  const parts = slotPartsOf(canvasElement, NEW_FORMAT);
  const slot = theSlot(parts).getBoundingClientRect();
  const icon = parts.icon.getBoundingClientRect();
  const name = parts.name.getBoundingClientRect();
  const size = parts.size.getBoundingClientRect();
  const tag = parts.tag.getBoundingClientRect();
  const replace = parts.replace.getBoundingClientRect();
  const remove = parts.remove.getBoundingClientRect();

  const gaps: [string, number, number][] = [
    ['icon to name', name.top - icon.bottom, PART_GAP],
    ['name to size line', size.top - name.bottom, NAME_GAP],
    ['size line to Tag', tag.top - size.bottom, PART_GAP],
    ['Tag to buttons', replace.top - tag.bottom, PART_GAP],
    ['Replace file to Remove', remove.left - replace.right, BUTTON_GAP],
    ['the buttons in one row', remove.top - replace.top, 0],
  ];
  for (const [label, gap, expected] of gaps) {
    await expect(gap, label).toBeCloseTo(expected, 1);
  }
  await expect(
    icon.top - slot.top - (slot.bottom - remove.bottom),
    'as much room above as below',
  ).toBeCloseTo(0, 1);

  const middles: [string, number][] = [
    ['icon centred', middleX(icon)],
    ['name centred', middleX(readTextBox(parts.name))],
    ['size line centred', middleX(readTextBox(parts.size))],
    ['Tag centred', middleX(tag)],
    ['buttons centred', (replace.left + remove.right) / 2],
  ];
  for (const [label, middle] of middles) {
    await expect(middle, label).toBeCloseTo(middleX(slot), 1);
  }
}

// The card beside what its slot is made of.
function renderWithSlotReferences(args: FileCardProps) {
  return (
    <>
      <Holder data-testid="holder" data-resting="">
        <FileCard {...args} />
      </Holder>
      <div data-testid="file-icon-reference" hidden>
        <Icon glyph="file" size={ICON_SIZE} />
      </div>
      <div data-testid="known-tag-reference" hidden>
        <Tag label={`${KNOWN_BANK} detected`} tone="accent" icon="check" />
      </div>
      <div data-testid="new-tag-reference" hidden>
        <Tag label={NEW_FORMAT} tone="warning" icon="info" />
      </div>
      <div data-testid="replace-reference" hidden>
        <Button label={REPLACE} variant="secondary" size="sm" icon="upload" />
      </div>
      <div data-testid="remove-reference" hidden>
        <Button label={REMOVE} variant="ghost" size="sm" icon="trash" />
      </div>
    </>
  );
}

// A caller that passes the last reported file only when its button is pressed.
function SlowCaller({ file, onFile, ...others }: FileCardProps) {
  const [shown, setShown] = useState(file);
  const [reported, setReported] = useState(file);

  return (
    <>
      <Holder data-testid="holder">
        <FileCard
          {...others}
          file={shown}
          onFile={(next) => {
            onFile(next);
            setReported(next);
          }}
        />
      </Holder>
      <button
        type="button"
        onClick={() => {
          setShown(reported);
        }}
      >
        {PASS_ON}
      </button>
    </>
  );
}

const meta = {
  title: 'Features/FileCard',
  component: FileCard,
  args: { file: null, profileName: null, onFile: fn(), onRemove: fn() },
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

// A file dropped on the zone is reported once. The browser neither refuses the
// drop, which it does unless dragover is prevented, nor opens the file.
export const DropFile: Story = {
  play: async ({ args, canvasElement }) => {
    const file = createSampleFile();
    const load = carryFiles([file]);
    const zone = theZone(canvasElement);
    const over = await dragOnto(canvasElement, load);
    await expectReported(args.onFile, [], 'only dragged over');
    const drop = await sendDrag('drop', zone, load);
    await expectReported(args.onFile, [file], 'dropped');
    await expect(over.defaultPrevented, 'the zone takes the drop').toBe(true);
    await expect(drop.defaultPrevented, 'the browser leaves the file').toBe(
      true,
    );
  },
};

// Of two dropped files the first is reported, and only that one.
export const DropTwoFiles: Story = {
  play: async ({ args, canvasElement }) => {
    const first = createSampleFile();
    const load = carryFiles([first, createSampleFile()]);
    await dragOnto(canvasElement, load);
    await sendDrag('drop', theZone(canvasElement), load);
    await expectReported(args.onFile, [first], 'the first of two');
  },
};

// The zone does not look at the name: a ".pdf" is reported too.
export const DropPdf: Story = {
  play: async ({ args, canvasElement }) => {
    const pdf = new File([new Uint8Array(16)], 'Statement_2026-10.pdf', {
      type: 'application/pdf',
    });
    const load = carryFiles([pdf]);
    await dragOnto(canvasElement, load);
    await sendDrag('drop', theZone(canvasElement), load);
    await expectReported(args.onFile, [pdf], 'a .pdf');
  },
};

// A dropped text brings no file: nothing is reported. The tint, which the text
// gives the zone as a file does, goes with the drop.
export const DropWithoutFile: Story = {
  play: async ({ args, canvasElement }) => {
    const load = carryText();
    const zone = theZone(canvasElement);
    await dragOnto(canvasElement, load);
    await expectTinted(zone, 'a text over the zone');
    const drop = await sendDrag('drop', zone, load);
    await expectReported(args.onFile, [], 'no file');
    await expect(drop.defaultPrevented, 'the browser leaves the text').toBe(
      true,
    );
    await expectUntinted(zone, 'dropped');
  },
};

// While a file is over the zone, its ground is accent 100 and its border the
// accent. On the way over its heading, icon and line the tint never goes, not
// even between leaving one part and the next dragover.
export const DragOver: Story = {
  play: async ({ canvasElement }) => {
    const load = carryFiles([createSampleFile()]);
    const zone = theZone(canvasElement);
    const { icon, heading, line } = partsOf(zone);
    await dragOnto(canvasElement, load);
    await expectTinted(zone, 'over the zone');

    const way: [string, Element][] = [
      ['heading', heading],
      ['zone again', zone],
      ['icon', icon],
      ['line', line],
    ];
    let from: Element = zone;
    for (const [name, to] of way) {
      await crossDrag(from, to, load);
      await expectTinted(zone, `onto the ${name}`);
      await sendDrag('dragover', to, load);
      await expectTinted(zone, `over the ${name}`);
      from = to;
    }
  },
};

// The tint goes when the file leaves the zone: from the zone itself, from a
// text inside it, and out of the window, where nothing is entered.
export const DragLeave: Story = {
  play: async ({ canvasElement }) => {
    const load = carryFiles([createSampleFile()]);
    const outside = theHolder(canvasElement);
    const zone = theZone(canvasElement);
    const { heading } = partsOf(zone);

    await dragOnto(canvasElement, load);
    await expectTinted(zone, 'over the zone');
    await crossDrag(zone, outside, load);
    await expectUntinted(zone, 'left from the zone');

    await dragOnto(canvasElement, load);
    await crossDrag(zone, heading, load);
    await sendDrag('dragover', heading, load);
    await expectTinted(zone, 'over the heading');
    await crossDrag(heading, outside, load);
    await expectUntinted(zone, 'left from the heading');

    await dragOnto(canvasElement, load);
    await expectTinted(zone, 'over the zone again');
    await sendDrag('dragleave', zone, load);
    await expectUntinted(zone, 'left the window');
  },
};

// The tint goes with the drop, here on a text inside the zone, and the next
// file dragged over the zone and away again tints it only for that time.
export const DragDropped: Story = {
  play: async ({ canvasElement }) => {
    const load = carryFiles([createSampleFile()]);
    const zone = theZone(canvasElement);
    const { heading } = partsOf(zone);

    await dragOnto(canvasElement, load);
    await crossDrag(zone, heading, load);
    await sendDrag('dragover', heading, load);
    await expectTinted(zone, 'over the heading');
    await sendDrag('drop', heading, load);
    await expectUntinted(zone, 'dropped');

    await dragOnto(canvasElement, load);
    await expectTinted(zone, 'the next file');
    await crossDrag(zone, theHolder(canvasElement), load);
    await expectUntinted(zone, 'the next file gone');
  },
};

// A disabled zone looks as at rest; only its cursor says that it is disabled.
// Neither a click, a file in the input nor a drop reports anything, and a file
// dragged over it does not tint it.
export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ args, canvasElement }) => {
    const holder = theHolder(canvasElement);
    const zone = theZone(canvasElement);
    await expect(zone, 'the zone').toBeDisabled();
    await expect(getComputedStyle(zone).cursor, 'cursor').toBe('not-allowed');
    await expectUntinted(zone, 'at rest');
    await expect(
      getComputedStyle(partsOf(zone).icon).color,
      'icon colour',
    ).toBe(readComputedColour(TEXT_MUTED));
    await expectRestingColour(holder, HEADING, INK);
    await expectRestingColour(holder, LINE, TEXT_MUTED);

    release(canvasElement);
    await expect(
      await countOpenings(canvasElement, () => userEvent.click(zone)),
      'dialogs opened',
    ).toBe(0);
    await userEvent.upload(theInput(canvasElement), createSampleFile());
    await expectReported(args.onFile, [], 'a file in the input');

    const load = carryFiles([createSampleFile()]);
    const over = await dragOnto(canvasElement, load);
    await expectUntinted(zone, 'a file over the zone');
    await expect(over.defaultPrevented, 'the zone takes no drop').toBe(false);
    await sendDrag('drop', zone, load);
    await expectReported(args.onFile, [], 'dropped');
  },
};

// The sample file of a known bank takes the zone's place: its icon, name and
// size, the accent Tag with the profile's name, and the two buttons.
export const KnownBank: Story = {
  args: { file: SAMPLE_FILE, profileName: KNOWN_BANK },
  render: renderWithSlotReferences,
  play: async ({ canvasElement }) => {
    await expectSlotContent(
      canvasElement,
      `${KNOWN_BANK} detected`,
      'known-tag-reference',
    );
  },
};

// Without a profile the Tag is the warning "New bank format".
export const NewBankFormat: Story = {
  args: { file: SAMPLE_FILE, profileName: null },
  render: renderWithSlotReferences,
  play: async ({ canvasElement }) => {
    await expectSlotContent(canvasElement, NEW_FORMAT, 'new-tag-reference');
  },
};

// An empty profile name is absent.
export const EmptyProfileName: Story = {
  args: { file: SAMPLE_FILE, profileName: '' },
  render: renderWithSlotReferences,
  play: async ({ canvasElement }) => {
    await expectSlotContent(canvasElement, NEW_FORMAT, 'new-tag-reference');
  },
};

// In a card of its own height the slot stands where the zone stood, 190 px
// high.
export const SlotOwnHeight: Story = {
  args: { file: SAMPLE_FILE },
  render: (args) => (
    <>
      <Holder data-testid="holder" data-resting="">
        <FileCard {...args} />
      </Holder>
      <Holder data-testid="empty-holder" data-resting="">
        <FileCard {...args} file={null} />
      </Holder>
    </>
  ),
  play: async ({ canvasElement }) => {
    await expectChosen(canvasElement);
    await expectSlotInZonePlace(canvasElement, ZONE_HEIGHT);
    await expectSlotPartsCentred(canvasElement);
  },
};

// In a taller card the slot grows as the zone does and keeps its content in the
// middle.
export const SlotTallCard: Story = {
  args: { file: SAMPLE_FILE },
  render: (args) => (
    <>
      <TallHolder data-testid="holder" data-resting="">
        <FileCard {...args} />
      </TallHolder>
      <TallHolder data-testid="empty-holder" data-resting="">
        <FileCard {...args} file={null} />
      </TallHolder>
    </>
  ),
  play: async ({ canvasElement }) => {
    await expectChosen(canvasElement);
    const title = within(theHolder(canvasElement))
      .getByText(TITLE)
      .getBoundingClientRect();
    const card = theCard(canvasElement).getBoundingClientRect();
    await expectSlotInZonePlace(
      canvasElement,
      card.bottom - CARD_INSET - (title.bottom + HEADER_GAP),
    );
    await expectSlotPartsCentred(canvasElement);
  },
};

// At rest: no ground and a solid hairline in the divider colour; the icon in
// accent 600, the name in the ink at 14 px, the size line faint at 12 px.
export const SlotResting: Story = {
  args: { file: SAMPLE_FILE },
  play: async ({ canvasElement }) => {
    await expectChosen(canvasElement);
    const holder = theHolder(canvasElement);
    const parts = slotPartsOf(canvasElement, NEW_FORMAT);
    const slot = theSlot(parts);
    await expect(holder.hasAttribute('data-resting'), 'held at rest').toBe(
      true,
    );
    await expect(slot.matches(':hover'), 'slot hovered').toBe(false);

    const style = getComputedStyle(slot);
    await expect(style.backgroundColor, 'no ground').toBe(
      readComputedColour(TRANSPARENT),
    );
    await expect(readBorder(style), 'border colour').toEqual(
      fourSides(DIVIDER),
    );
    for (const side of ['Top', 'Right', 'Bottom', 'Left'] as const) {
      await expect(style[`border${side}Style`], `${side} style`).toBe('solid');
      await expect(style[`border${side}Width`], `${side} width`).toBe(
        `${String(BORDER)}px`,
      );
    }

    await expect(getComputedStyle(parts.icon).color, 'icon colour').toBe(
      readComputedColour(ACCENT_600),
    );
    await expectRestingColour(holder, SAMPLE_FILE.name, INK);
    await expectRestingColour(holder, SAMPLE_SIZE, TEXT_FAINT);
    await expect(getComputedStyle(parts.name).fontSize, 'name size').toBe(
      NAME_FONT_SIZE,
    );
    await expect(getComputedStyle(parts.size).fontSize, 'size line size').toBe(
      SIZE_FONT_SIZE,
    );
  },
};

// A name longer than the card is wide, without a place to break at, takes
// several lines, each as wide as the slot's padding of --space-4 lets it be.
export const LongName: Story = {
  args: { file: LONG_FILE },
  play: async ({ canvasElement }) => {
    await expectChosen(canvasElement, LONG_SIZE);
    const parts = slotPartsOf(canvasElement, NEW_FORMAT, {
      name: LONG_FILE.name,
      size: LONG_SIZE,
    });
    const slot = theSlot(parts).getBoundingClientRect();
    const name = readTextBox(parts.name);
    await expect(name.height, 'several lines').toBeGreaterThan(
      2 * parseFloat(NAME_FONT_SIZE),
    );
    const room = slot.width - 2 * (BORDER + SLOT_PADDING);
    await expect(name.width, 'inside the padding').toBeLessThanOrEqual(
      room + 0.05,
    );
    await expect(name.width, 'up to the padding').toBeGreaterThan(
      room - WIDEST_LETTER,
    );
    await expect(middleX(name), 'centred').toBeCloseTo(middleX(slot), 1);
  },
};

// Remove reports once and chooses no file.
export const Remove: Story = {
  args: { file: SAMPLE_FILE },
  play: async ({ args, canvasElement }) => {
    await expectChosen(canvasElement);
    release(canvasElement);
    await userEvent.click(slotPartsOf(canvasElement, NEW_FORMAT).remove);
    await expect(args.onRemove, 'removed').toHaveBeenCalledTimes(1);
    await expectReported(args.onFile, [], 'removed');
  },
};

// Replace file opens the dialog once and reports nothing by itself; the file
// chosen in it is reported once.
export const Replace: Story = {
  args: { file: SAMPLE_FILE },
  play: async ({ args, canvasElement }) => {
    await expectChosen(canvasElement);
    release(canvasElement);
    const { replace } = slotPartsOf(canvasElement, NEW_FORMAT);
    await expect(
      await countOpenings(canvasElement, () => userEvent.click(replace)),
      'dialogs opened',
    ).toBe(1);
    await expectReported(args.onFile, [], 'a click alone');

    const file = createSampleFile();
    await userEvent.upload(theInput(canvasElement), file);
    await expectReported(args.onFile, [file], 'chosen');
  },
};

// The old file stays in the card until the caller passes the chosen one. That
// one, now shown, is reported again when it is chosen again.
export const ReplaceShown: Story = {
  args: { file: SAMPLE_FILE },
  render: (args) => <SlowCaller {...args} />,
  play: async ({ args, canvasElement }) => {
    const other = new File([new Uint8Array(OTHER_BYTES)], OTHER_NAME, {
      type: 'text/csv',
    });
    await replaceFile(canvasElement, other, 'another');
    await expectReported(args.onFile, [other], 'another');
    await expectShown(canvasElement, SAMPLE_FILE.name, SAMPLE_SIZE);

    await userEvent.click(
      within(canvasElement).getByRole('button', { name: PASS_ON }),
    );
    await expectShown(canvasElement, OTHER_NAME, OTHER_SIZE);

    await replaceFile(canvasElement, other, 'the one shown');
    await expectReported(args.onFile, [other, other], 'the one shown');
  },
};

// A file dropped on the slot is reported once. The browser neither refuses the
// drop nor opens the file.
export const SlotDropFile: Story = {
  args: { file: SAMPLE_FILE },
  play: async ({ args, canvasElement }) => {
    await expectChosen(canvasElement);
    const file = createSampleFile();
    const load = carryFiles([file]);
    const slot = theSlot(slotPartsOf(canvasElement, NEW_FORMAT));
    const over = await dragOnto(canvasElement, load, slot);
    await expectReported(args.onFile, [], 'only dragged over');
    const drop = await sendDrag('drop', slot, load);
    await expectReported(args.onFile, [file], 'dropped');
    await expect(over.defaultPrevented, 'the slot takes the drop').toBe(true);
    await expect(drop.defaultPrevented, 'the browser leaves the file').toBe(
      true,
    );
  },
};

// Of two files dropped on the slot the first is reported, and only that one.
export const SlotDropTwoFiles: Story = {
  args: { file: SAMPLE_FILE },
  play: async ({ args, canvasElement }) => {
    await expectChosen(canvasElement);
    const first = createSampleFile();
    const load = carryFiles([first, createSampleFile()]);
    const slot = theSlot(slotPartsOf(canvasElement, NEW_FORMAT));
    await dragOnto(canvasElement, load, slot);
    await sendDrag('drop', slot, load);
    await expectReported(args.onFile, [first], 'the first of two');
  },
};

// A text dropped on the slot brings no file: nothing is reported. It tints the
// slot as a file does, until the drop.
export const SlotDropWithoutFile: Story = {
  args: { file: SAMPLE_FILE },
  play: async ({ args, canvasElement }) => {
    await expectChosen(canvasElement);
    const load = carryText();
    const slot = theSlot(slotPartsOf(canvasElement, NEW_FORMAT));
    await dragOnto(canvasElement, load, slot);
    await expectSlotTinted(slot, 'a text over the slot');
    const drop = await sendDrag('drop', slot, load);
    await expectReported(args.onFile, [], 'no file');
    await expect(drop.defaultPrevented, 'the browser leaves the text').toBe(
      true,
    );
    await expectSlotUntinted(slot, 'dropped');
  },
};

// While a file is over the slot, its ground is accent 100 and its border the
// accent, solid. On the way over its parts the tint never goes, not even
// between leaving one part and the next dragover.
export const SlotDragOver: Story = {
  args: { file: SAMPLE_FILE },
  play: async ({ canvasElement }) => {
    await expectChosen(canvasElement);
    const load = carryFiles([createSampleFile()]);
    const parts = slotPartsOf(canvasElement, NEW_FORMAT);
    const slot = theSlot(parts);
    await dragOnto(canvasElement, load, slot);
    await expectSlotTinted(slot, 'over the slot');

    const way: [string, Element][] = [
      ['name', parts.name],
      ['slot again', slot],
      ['icon', parts.icon],
      ['Tag', parts.tag],
      ['Replace file', parts.replace],
    ];
    let from: Element = slot;
    for (const [name, to] of way) {
      await crossDrag(from, to, load);
      await expectSlotTinted(slot, `onto the ${name}`);
      await sendDrag('dragover', to, load);
      await expectSlotTinted(slot, `over the ${name}`);
      from = to;
    }
  },
};

// The tint goes when the file leaves the slot: from the slot itself, from the
// name inside it, and out of the window, where nothing is entered.
export const SlotDragLeave: Story = {
  args: { file: SAMPLE_FILE },
  play: async ({ canvasElement }) => {
    await expectChosen(canvasElement);
    const load = carryFiles([createSampleFile()]);
    const outside = theHolder(canvasElement);
    const parts = slotPartsOf(canvasElement, NEW_FORMAT);
    const slot = theSlot(parts);

    await dragOnto(canvasElement, load, slot);
    await expectSlotTinted(slot, 'over the slot');
    await crossDrag(slot, outside, load);
    await expectSlotUntinted(slot, 'left from the slot');

    await dragOnto(canvasElement, load, slot);
    await crossDrag(slot, parts.name, load);
    await sendDrag('dragover', parts.name, load);
    await expectSlotTinted(slot, 'over the name');
    await crossDrag(parts.name, outside, load);
    await expectSlotUntinted(slot, 'left from the name');

    await dragOnto(canvasElement, load, slot);
    await expectSlotTinted(slot, 'over the slot again');
    await sendDrag('dragleave', slot, load);
    await expectSlotUntinted(slot, 'left the window');
  },
};

// The tint goes with the drop, here on the name inside the slot, and the next
// file dragged over the slot and away again tints it only for that time.
export const SlotDragDropped: Story = {
  args: { file: SAMPLE_FILE },
  play: async ({ canvasElement }) => {
    await expectChosen(canvasElement);
    const load = carryFiles([createSampleFile()]);
    const parts = slotPartsOf(canvasElement, NEW_FORMAT);
    const slot = theSlot(parts);

    await dragOnto(canvasElement, load, slot);
    await crossDrag(slot, parts.name, load);
    await sendDrag('dragover', parts.name, load);
    await expectSlotTinted(slot, 'over the name');
    await sendDrag('drop', parts.name, load);
    await expectSlotUntinted(slot, 'dropped');

    await dragOnto(canvasElement, load, slot);
    await expectSlotTinted(slot, 'the next file');
    await crossDrag(slot, theHolder(canvasElement), load);
    await expectSlotUntinted(slot, 'the next file gone');
  },
};

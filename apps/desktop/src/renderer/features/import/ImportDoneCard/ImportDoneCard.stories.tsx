import type { ComponentProps } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import styled from 'styled-components';
import { expect, fn, userEvent, within } from 'storybook/test';
import { Card } from '../../../components/Card/Card.tsx';
import { Button } from '../../../primitives/Button/Button.tsx';
import { Icon } from '../../../primitives/Icon/Icon.tsx';
import { expectRestingColour } from '../../../test-support/expectRestingColour/expectRestingColour.ts';
import { findReference } from '../../../test-support/findReference/findReference.ts';
import { readComputedColour } from '../../../test-support/readComputedColour/readComputedColour.ts';
import { readTextBox } from '../../../test-support/readTextBox/readTextBox.ts';
import { setViewport } from '../../../test-support/setViewport/setViewport.ts';
import { ImportDoneCard } from './ImportDoneCard.tsx';

// ImportWizard.dc.html, the card of the finished import, apart from the Theme.
// --color-accent: the ground of the square
const ACCENT = '#749dc4';
// --color-bg: the check on it
const GROUND = '#1b2a39';
// --sb-text-muted: the sentence
const TEXT_MUTED = 'color-mix(in srgb, #e9f1fa 62%, transparent)';
const TEXT_SIZE = '14px';

// The card's hairline and its padding lg, --space-6.
const INSET = 1 + 20.4;
const SQUARE = 32;
const ICON_SIZE = 18;
// --space-3 between the square and the sentence
const GAP = 10.2;
// --space-2 between the buttons and between their lines
const BUTTON_GAP = 6.8;

const WIDE = { width: 1160, height: 800 };
const NARROW = { width: 400, height: 800 };

const KICKER = 'Import complete';
const SAMPLE_TITLE = 'Imported 20 rows into Sparkasse Giro';
const SAMPLE_SENTENCE =
  '20 rows are left uncategorised. 5 duplicates found · 2 imported anyway.';

const DASHBOARD = 'Go to dashboard';
const REVIEW = 'Review uncategorised';
const ANOTHER = 'Import another file';
const ALL_BUTTONS = [DASHBOARD, REVIEW, ANOTHER];

// The tickets' seven props, required, and no other. Typecheck fails when one
// turns optional or changes its type, or when another is added.
type ImportDoneCardProps = ComponentProps<typeof ImportDoneCard>;
type ListedProps = {
  newCount: number;
  foundCount: number;
  keptCount: number;
  accountName: string;
  onDashboard: () => void;
  onReview: () => void;
  onAnother: () => void;
};
type Exactly<Actual, Expected> = [Actual] extends [Expected]
  ? [Expected] extends [Actual]
    ? true
    : false
  : false;
const ONLY_THE_LISTED_PROPS: Exactly<
  keyof ImportDoneCardProps,
  keyof ListedProps
> = true;
const THE_LISTED_TYPES: Exactly<ImportDoneCardProps, ListedProps> = true;

// Holds the card out of the pointer's reach, for the resting colours: Chromium
// on Linux can apply :hover without pointer movement.
const Holder = styled.div`
  pointer-events: none;
`;

// The prototype's row with its own rules, laid out as wide as the card but not
// shown: what its square does beside a sentence that wraps.
const Prototype = styled.div`
  visibility: hidden;
`;

const PrototypeRow = styled.div`
  display: flex;
  align-items: center;
  gap: ${String(GAP)}px;
  font-size: ${TEXT_SIZE};
`;

const PrototypeSquare = styled.span`
  width: ${String(SQUARE)}px;
  height: ${String(SQUARE)}px;
  display: grid;
  place-items: center;
`;

function theHolder(canvasElement: HTMLElement): HTMLElement {
  return within(canvasElement).getByTestId('holder');
}

function boxOf(element: Element): DOMRect {
  return element.getBoundingClientRect();
}

function centreOf(box: DOMRect): { x: number; y: number } {
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
}

// The elements that hold a text of their own, in document order.
function elementsWithText(container: HTMLElement): HTMLElement[] {
  return [...container.querySelectorAll<HTMLElement>('*')].filter((element) =>
    [...element.childNodes].some((node) => node.nodeType === Node.TEXT_NODE),
  );
}

type DoneCard = {
  card: Element;
  square: Element;
  icon: SVGSVGElement;
  sentence: HTMLElement;
};

// The card starts with the kicker, this title and this sentence, each in an
// element of its own, and its first icon stands in the square.
async function findDoneCard(
  canvasElement: HTMLElement,
  expectedTitle: string,
  expectedSentence: string,
): Promise<DoneCard> {
  const holder = theHolder(canvasElement);
  const texts = elementsWithText(holder).slice(0, 3);
  await expect(
    texts.map((element) => element.textContent),
    'the kicker, the title and the sentence',
  ).toEqual([KICKER, expectedTitle, expectedSentence]);

  const sentence = texts[2];
  const icon = holder.querySelector('svg');
  const square = icon?.parentElement;
  const card = holder.firstElementChild;
  if (!sentence || !icon || !square || !card) {
    throw new Error('no done card');
  }
  return { card, square, icon, sentence };
}

// Texts are measured in their own fonts, never in the fallback.
async function loadFontOf(element: HTMLElement): Promise<void> {
  const faces = await document.fonts.load(getComputedStyle(element).font);
  await expect(
    faces,
    `the loaded faces of ${element.textContent}`,
  ).not.toHaveLength(0);
}

// The square at the card's padding, the sentence --space-3 beside it, both on
// one middle line, and the icon in the middle of the square.
async function expectPlaces({
  card,
  square,
  icon,
  sentence,
}: DoneCard): Promise<void> {
  // Read at once, so no late font moves one of them between two readings.
  const outer = boxOf(card);
  const mark = boxOf(square);
  const glyph = boxOf(icon);
  const text = readTextBox(sentence);

  await expect(mark.left - outer.left, 'square left').toBeCloseTo(INSET, 1);
  await expect(text.left - mark.right, 'square to sentence').toBeCloseTo(
    GAP,
    1,
  );
  // A line's text may stand up to half a pixel off the middle of the line.
  await expect(
    Math.abs(centreOf(text).y - centreOf(mark).y),
    'the sentence off the middle of the square',
  ).toBeLessThan(1);

  await expect(centreOf(glyph).x - centreOf(mark).x, 'icon across').toBeCloseTo(
    0,
    1,
  );
  await expect(centreOf(glyph).y - centreOf(mark).y, 'icon down').toBeCloseTo(
    0,
    1,
  );
}

// The card's buttons, which carry these labels in this order.
async function findButtons(
  canvasElement: HTMLElement,
  expectedLabels: string[],
): Promise<HTMLElement[]> {
  const buttons = within(canvasElement).queryAllByRole('button');
  await expect(
    buttons.map((button) => button.textContent),
    'the buttons, in order',
  ).toEqual(expectedLabels);
  return buttons;
}

// Each button drawn as the reference in its place, variant and icon included.
async function expectDrawnAs(
  canvasElement: HTMLElement,
  buttons: HTMLElement[],
  references: string[],
): Promise<void> {
  await expect(
    buttons.map((button, index) =>
      button.isEqualNode(findReference(canvasElement, references[index] ?? '')),
    ),
    `drawn as ${references.join(', ')}`,
  ).toEqual(references.map(() => true));
}

function renderWithButtonReferences(args: ImportDoneCardProps) {
  return (
    <>
      <ImportDoneCard {...args} />
      <div data-testid="dashboard-reference" hidden>
        <Button variant="primary" icon="dashboard" label={DASHBOARD} />
      </div>
      <div data-testid="review-reference" hidden>
        <Button variant="secondary" icon="inbox" label={REVIEW} />
      </div>
      <div data-testid="another-reference" hidden>
        <Button variant="ghost" icon="upload" label={ANOTHER} />
      </div>
    </>
  );
}

const meta = {
  title: 'Features/ImportDoneCard',
  component: ImportDoneCard,
  args: {
    newCount: 20,
    foundCount: 5,
    keptCount: 2,
    accountName: 'Sparkasse Giro',
    onDashboard: fn(),
    onReview: fn(),
    onAnother: fn(),
  },
  render: (args) => (
    <>
      <Holder data-testid="holder">
        <ImportDoneCard {...args} />
      </Holder>
      <div data-testid="icon-reference" hidden>
        <Icon glyph="check" size={ICON_SIZE} />
      </div>
    </>
  ),
  beforeEach: async () => {
    await setViewport(WIDE.width, WIDE.height);
  },
} satisfies Meta<typeof ImportDoneCard>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Sample: Story = {
  play: async ({ canvasElement }) => {
    await expect(ONLY_THE_LISTED_PROPS).toBe(true);
    await expect(THE_LISTED_TYPES).toBe(true);
    await findDoneCard(canvasElement, SAMPLE_TITLE, SAMPLE_SENTENCE);
  },
};

// Every row of the file a Duplicate, and every one of them kept.
export const EveryDuplicateKept: Story = {
  args: { newCount: 106, foundCount: 106, keptCount: 106 },
  play: async ({ canvasElement }) => {
    await findDoneCard(
      canvasElement,
      'Imported 106 rows into Sparkasse Giro',
      '106 rows are left uncategorised. 106 duplicates found · 106 imported anyway.',
    );
  },
};

export const OneOfEach: Story = {
  args: { newCount: 1, foundCount: 1, keptCount: 1 },
  play: async ({ canvasElement }) => {
    await findDoneCard(
      canvasElement,
      'Imported 1 row into Sparkasse Giro',
      '1 row is left uncategorised. 1 duplicate found · 1 imported anyway.',
    );
  },
};

// Without a New row nothing is left to categorise.
export const NoneOfBoth: Story = {
  args: { newCount: 0, foundCount: 0, keptCount: 0 },
  play: async ({ canvasElement }) => {
    await findDoneCard(
      canvasElement,
      'Imported 0 rows into Sparkasse Giro',
      'Every row is categorised. 0 duplicates found · 0 imported anyway.',
    );
  },
};

export const Thousands: Story = {
  args: { newCount: 3_456, foundCount: 2_345, keptCount: 1_234 },
  play: async ({ canvasElement }) => {
    await findDoneCard(
      canvasElement,
      'Imported 3.456 rows into Sparkasse Giro',
      '3.456 rows are left uncategorised. 2.345 duplicates found · 1.234 imported anyway.',
    );
  },
};

export const AnotherAccount: Story = {
  args: { accountName: 'Renault Bank Tagesgeld' },
  play: async ({ canvasElement }) => {
    await findDoneCard(
      canvasElement,
      'Imported 20 rows into Renault Bank Tagesgeld',
      SAMPLE_SENTENCE,
    );
  },
};

// The check in the ground's colour on the accent; the sentence at 14 px, muted.
export const Look: Story = {
  play: async ({ canvasElement }) => {
    const { square, icon, sentence } = await findDoneCard(
      canvasElement,
      SAMPLE_TITLE,
      SAMPLE_SENTENCE,
    );
    await expect(square.matches(':hover'), 'hovered').toBe(false);
    await expect(
      getComputedStyle(square).backgroundColor,
      'ground of the square',
    ).toBe(readComputedColour(ACCENT));
    await expect(
      icon.isEqualNode(findReference(canvasElement, 'icon-reference')),
      'the check icon at 18 px',
    ).toBe(true);
    await expect(getComputedStyle(icon).color, 'icon colour').toBe(
      readComputedColour(GROUND),
    );

    await expect(getComputedStyle(sentence).fontSize, 'sentence size').toBe(
      TEXT_SIZE,
    );
    await expectRestingColour(
      theHolder(canvasElement),
      SAMPLE_SENTENCE,
      TEXT_MUTED,
    );
  },
};

export const Places: Story = {
  play: async ({ canvasElement }) => {
    const doneCard = await findDoneCard(
      canvasElement,
      SAMPLE_TITLE,
      SAMPLE_SENTENCE,
    );
    await loadFontOf(doneCard.sentence);
    const mark = boxOf(doneCard.square);
    await expect(mark.width, 'square width').toBeCloseTo(SQUARE, 1);
    await expect(mark.height, 'square height').toBeCloseTo(SQUARE, 1);
    await expectPlaces(doneCard);
  },
};

// Too narrow for the sentence on one line: it wraps beside the square, which
// gives way as the prototype's does and keeps its height.
export const NarrowCard: Story = {
  render: (args) => (
    <>
      <Holder data-testid="holder">
        <ImportDoneCard {...args} />
      </Holder>
      <Prototype aria-hidden="true">
        <Card padding="lg">
          <PrototypeRow data-testid="prototype-row">
            <PrototypeSquare>
              <Icon glyph="check" size={ICON_SIZE} />
            </PrototypeSquare>
            <span>{SAMPLE_SENTENCE}</span>
          </PrototypeRow>
        </Card>
      </Prototype>
    </>
  ),
  beforeEach: async () => {
    await setViewport(NARROW.width, NARROW.height);
  },
  play: async ({ canvasElement }) => {
    const doneCard = await findDoneCard(
      canvasElement,
      SAMPLE_TITLE,
      SAMPLE_SENTENCE,
    );
    await loadFontOf(doneCard.sentence);
    // Read at once, so no late font moves one of them between two readings.
    const mark = boxOf(doneCard.square);
    const reference = boxOf(findReference(canvasElement, 'prototype-row'));
    const text = readTextBox(doneCard.sentence);

    await expect(text.height, 'several lines').toBeGreaterThan(SQUARE);
    await expect(
      reference.width,
      "the prototype's square gives way",
    ).toBeLessThan(SQUARE - 1);
    await expect(mark.width, 'square width').toBeCloseTo(reference.width, 1);
    await expect(mark.height, 'square height').toBeCloseTo(SQUARE, 1);
    await expectPlaces(doneCard);
  },
};

export const Buttons: Story = {
  render: renderWithButtonReferences,
  play: async ({ canvasElement }) => {
    const buttons = await findButtons(canvasElement, ALL_BUTTONS);
    await expectDrawnAs(canvasElement, buttons, [
      'dashboard-reference',
      'review-reference',
      'another-reference',
    ]);
  },
};

// One New row is enough to review, also when no Duplicate was found.
export const ButtonsAfterOneNewRow: Story = {
  args: { newCount: 1, foundCount: 0, keptCount: 0 },
  play: async ({ canvasElement }) => {
    await findButtons(canvasElement, ALL_BUTTONS);
  },
};

// Nothing to review, however many Duplicates were found.
export const ButtonsWithoutANewRow: Story = {
  args: { newCount: 0, keptCount: 0 },
  render: renderWithButtonReferences,
  play: async ({ canvasElement }) => {
    const buttons = await findButtons(canvasElement, [DASHBOARD, ANOTHER]);
    await expectDrawnAs(canvasElement, buttons, [
      'dashboard-reference',
      'another-reference',
    ]);
  },
};

// Each press adds one call, to the button's own callback.
export const EachButtonReports: Story = {
  render: (args) => <ImportDoneCard {...args} />,
  play: async ({ args, canvasElement }) => {
    const buttons = await findButtons(canvasElement, ALL_BUTTONS);
    const callbacks = [args.onDashboard, args.onReview, args.onAnother];
    for (const [index, button] of buttons.entries()) {
      await userEvent.click(button);
      for (const [place, callback] of callbacks.entries()) {
        await expect(
          callback,
          `callback ${String(place + 1)} after button ${String(index + 1)}`,
        ).toHaveBeenCalledTimes(place <= index ? 1 : 0);
      }
    }
  },
};

// Below the sentence, from the left, all in one line.
export const ButtonsInOneLine: Story = {
  play: async ({ canvasElement }) => {
    const buttons = await findButtons(canvasElement, ALL_BUTTONS);
    const { card, square } = await findDoneCard(
      canvasElement,
      SAMPLE_TITLE,
      SAMPLE_SENTENCE,
    );
    for (const button of buttons) {
      await loadFontOf(button);
    }
    // Read at once, so no late font moves one of them between two readings.
    const outer = boxOf(card);
    const mark = boxOf(square);
    const [dashboard, review, another] = buttons.map(boxOf);
    if (!dashboard || !review || !another) {
      throw new Error('no three buttons');
    }

    await expect(dashboard.left - outer.left, 'first left').toBeCloseTo(
      INSET,
      1,
    );
    await expect(dashboard.top - mark.bottom, 'sentence to row').toBeCloseTo(
      GAP,
      1,
    );
    await expect(review.top, 'second on the line').toBeCloseTo(
      dashboard.top,
      1,
    );
    await expect(another.top, 'third on the line').toBeCloseTo(
      dashboard.top,
      1,
    );
    await expect(review.left - dashboard.right, 'first gap').toBeCloseTo(
      BUTTON_GAP,
      1,
    );
    await expect(another.left - review.right, 'second gap').toBeCloseTo(
      BUTTON_GAP,
      1,
    );
  },
};

// Just wide enough for the first two: the third wraps below them, at the left,
// as far away as the two are from each other.
export const ButtonsInANarrowCard: Story = {
  play: async ({ canvasElement }) => {
    const buttons = await findButtons(canvasElement, ALL_BUTTONS);
    for (const button of buttons) {
      await loadFontOf(button);
    }
    const holder = theHolder(canvasElement);
    const [dashboard, review, another] = buttons;
    if (!dashboard || !review || !another) {
      throw new Error('no three buttons');
    }
    const firstTwo = boxOf(dashboard).width + BUTTON_GAP + boxOf(review).width;
    holder.style.width = `${String(2 * INSET + firstTwo + 0.5)}px`;

    const first = boxOf(dashboard);
    const second = boxOf(review);
    const third = boxOf(another);
    await expect(second.top, 'second on the first line').toBeCloseTo(
      first.top,
      1,
    );
    await expect(second.left - first.right, 'gap in the line').toBeCloseTo(
      BUTTON_GAP,
      1,
    );
    await expect(third.top - first.bottom, 'gap between lines').toBeCloseTo(
      BUTTON_GAP,
      1,
    );
    await expect(third.left - boxOf(holder).left, 'third left').toBeCloseTo(
      INSET,
      1,
    );
  },
};

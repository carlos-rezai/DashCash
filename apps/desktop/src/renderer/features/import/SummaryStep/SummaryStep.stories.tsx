import { useState, type ComponentProps } from 'react';
import type { ImportPreview } from '@dashcash/contract';
import { toCents } from '@dashcash/domain/money/cents/cents';
import type { Meta, StoryObj } from '@storybook/react-vite';
import styled from 'styled-components';
import { expect, userEvent, within } from 'storybook/test';
import { TodayProvider } from '../../../hooks/useToday/useToday.ts';
import { expectRestingColour } from '../../../test-support/expectRestingColour/expectRestingColour.ts';
import { SAMPLE_PREVIEW } from '../../../test-support/fakeImport/fakeImport.ts';
import { readComputedColour } from '../../../test-support/readComputedColour/readComputedColour.ts';
import { readTextBox } from '../../../test-support/readTextBox/readTextBox.ts';
import { readTexts } from '../../../test-support/readTexts/readTexts.ts';
import { setViewport } from '../../../test-support/setViewport/setViewport.ts';
import { SummaryStep } from './SummaryStep.tsx';

// ImportWizard.dc.html, the last step: --space-6 between the tiles.
const GAP = 20.4;
// --sb-negative, raised to #ed8c80 (D1): an amount below zero.
const NEGATIVE = '#ed8c80';
// --sb-positive: an amount above zero.
const POSITIVE = '#7cc59a';
// --sb-warning: the warning tone.
const WARNING = '#e0b469';
// --color-text: a value without a tone.
const INK = '#e9f1fa';
// --sb-text-muted: the line with the target account.
const TEXT_MUTED = 'color-mix(in srgb, #e9f1fa 62%, transparent)';
const TARGET_SIZE = 14;

const WIDE = { width: 1160, height: 1000 };
const NARROW = { width: 400, height: 1000 };

const LONG_NAME =
  'Gemeinschaftskonto für Urlaube, Geschenke, Reparaturen am Haus und den Garten';

const TODAY = new Date(2026, 9, 26);

const SPENDING_LABEL = 'Spending · Oct to date';
const INCOME_LABEL = 'Income · Oct to date';
const UNCATEGORISED_LABEL = 'Left uncategorised';
// The three tiles' texts: each a label and a value, the first two also a hint.
const TILE_TEXTS = 8;

const SAMPLE_TARGET = 'Target: Sparkasse Giro';
// The sample's five Duplicates, none of them kept.
const NONE_KEPT = '5 duplicates found · 0 imported anyway';
const OTHER_FILE = 'Another file';

// The sample without its Duplicates: nothing stands between the tiles and the
// target line.
const NO_DUPLICATE_PREVIEW: ImportPreview = {
  ...SAMPLE_PREVIEW,
  duplicates: [],
  skippedCount: 0,
};

// What the step must not name before the features that fill it (C7).
const HIDDEN_TOPICS = /rule|recurring|transfer/i;

// The sample with these sums of this month and the one before, in Cents. The
// income differs between the months, so neither stands in for the other.
function previewWithSpending(current: number, previous: number): ImportPreview {
  return {
    ...SAMPLE_PREVIEW,
    months: {
      current: { spending: toCents(current), income: toCents(61_050) },
      previous: { spending: toCents(previous), income: toCents(52_300) },
    },
  };
}

// The tickets' two props, required, and no other. Typecheck fails when one turns
// optional or changes its type, or when another is added.
type SummaryStepProps = ComponentProps<typeof SummaryStep>;
type ListedProps = { preview: ImportPreview; accountName: string };
type Exactly<Actual, Expected> = [Actual] extends [Expected]
  ? [Expected] extends [Actual]
    ? true
    : false
  : false;
const ONLY_THE_LISTED_PROPS: Exactly<
  keyof SummaryStepProps,
  keyof ListedProps
> = true;
const THE_LISTED_TYPES: Exactly<SummaryStepProps, ListedProps> = true;

// Holds the step out of the pointer's reach, for the resting colours: Chromium
// on Linux can apply :hover without pointer movement.
const OutOfReach = styled.div`
  pointer-events: none;
`;

function renderOn(today: Date, args: SummaryStepProps) {
  return (
    <TodayProvider today={today}>
      <OutOfReach data-testid="holder">
        <SummaryStep {...args} />
      </OutOfReach>
    </TodayProvider>
  );
}

function theHolder(canvasElement: HTMLElement): HTMLElement {
  return within(canvasElement).getByTestId('holder');
}

// The row of the tiles: the smallest element around these labels.
function theTileRow(
  canvasElement: HTMLElement,
  labels: (string | RegExp)[],
): Element {
  const holder = within(theHolder(canvasElement));
  const found = labels.map((label) => holder.getByText(label));
  let row: Element | null | undefined = found[0];
  while (row && !found.every((label) => row?.contains(label))) {
    row = row.parentElement;
  }
  if (!row) {
    throw new Error('no row around the labels');
  }
  return row;
}

// Every text of the tile with this label: the label, the value and, where the
// tile has one, the hint.
function readTile(canvasElement: HTMLElement, label: string): string[] {
  const row = theTileRow(canvasElement, [
    /^Spending/,
    /^Income/,
    UNCATEGORISED_LABEL,
  ]);
  const tiles = [...row.children].map((tile) => readTexts(tile));
  return tiles.find(([first]) => first === label) ?? [];
}

// The line that names the target account, checked to be there.
async function findTargetLine(
  canvasElement: HTMLElement,
  accountName: string,
): Promise<HTMLElement> {
  const holder = theHolder(canvasElement);
  const line = `Target: ${accountName}`;
  await expect(readTexts(holder).join(''), 'the target line').toContain(line);
  return within(holder).getByText(line);
}

// Between the tiles and the sample's target line stands this line alone: as far
// from the one as from the other, from the same left edge, and like the target
// line at 14 px, muted.
async function expectDuplicatesLine(
  canvasElement: HTMLElement,
  text: string,
): Promise<void> {
  const holder = theHolder(canvasElement);
  await expect(
    readTexts(holder).slice(TILE_TEXTS),
    'the texts below the tiles',
  ).toEqual([text, SAMPLE_TARGET]);

  const line = within(holder).getByText(text);
  const target = within(holder).getByText(SAMPLE_TARGET);
  const row = theTileRow(canvasElement, [
    SPENDING_LABEL,
    INCOME_LABEL,
    UNCATEGORISED_LABEL,
  ]);
  // Read at once, so no late font moves one of them between two readings.
  const tiles = row.getBoundingClientRect();
  const lineBox = line.getBoundingClientRect();
  const targetBox = target.getBoundingClientRect();
  await expect(lineBox.top - tiles.bottom, 'below the tiles').toBeCloseTo(
    GAP,
    1,
  );
  await expect(
    targetBox.top - lineBox.bottom,
    'above the target line',
  ).toBeCloseTo(GAP, 1);
  await expect(lineBox.left - targetBox.left, 'its left edge').toBeCloseTo(
    0,
    1,
  );

  await expect(getComputedStyle(line).fontSize, 'its size').toBe(
    `${String(TARGET_SIZE)}px`,
  );
  await expectRestingColour(holder, text, TEXT_MUTED);
}

// The step with the preview it was given until the button is pressed, then with
// the one of a file without a Duplicate.
function StepOfTwoFiles(args: SummaryStepProps) {
  const [preview, setPreview] = useState(args.preview);
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setPreview(NO_DUPLICATE_PREVIEW);
        }}
      >
        {OTHER_FILE}
      </button>
      {renderOn(TODAY, { ...args, preview })}
    </>
  );
}

const meta = {
  title: 'Features/SummaryStep',
  component: SummaryStep,
  args: { preview: SAMPLE_PREVIEW, accountName: 'Sparkasse Giro' },
  render: (args) => renderOn(TODAY, args),
  beforeEach: async () => {
    await setViewport(WIDE.width, WIDE.height);
  },
} satisfies Meta<typeof SummaryStep>;

export default meta;

type Story = StoryObj<typeof meta>;

// The sample's three tiles, and no other: the spending in red, the rows left
// uncategorised in the warning tone and without a hint.
export const Sample: Story = {
  play: async ({ canvasElement }) => {
    await expect(ONLY_THE_LISTED_PROPS).toBe(true);
    await expect(THE_LISTED_TYPES).toBe(true);

    const holder = theHolder(canvasElement);
    const row = theTileRow(canvasElement, [
      SPENDING_LABEL,
      INCOME_LABEL,
      UNCATEGORISED_LABEL,
    ]);
    await expect(readTexts(row), 'the texts of the tiles').toEqual([
      SPENDING_LABEL,
      '\u2212382,40\u00a0€',
      'vs 441,20\u00a0€ in September (58,80\u00a0€ less)',
      INCOME_LABEL,
      '500,00\u00a0€',
      'vs 500,00\u00a0€ in September',
      UNCATEGORISED_LABEL,
      '20',
    ]);
    await expect(
      readTexts(holder).filter((text) => HIDDEN_TOPICS.test(text)),
      'texts about rules, recurring items or transfers',
    ).toEqual([]);

    await expectRestingColour(holder, '\u2212382,40\u00a0€', NEGATIVE);
    await expectRestingColour(holder, '500,00\u00a0€', POSITIVE);
    await expectRestingColour(holder, '20', WARNING);
  },
};

// Three tiles side by side, equally wide, 20,4 px apart, over the whole width.
export const TileColumns: Story = {
  play: async ({ canvasElement }) => {
    const row = theTileRow(canvasElement, [
      SPENDING_LABEL,
      INCOME_LABEL,
      UNCATEGORISED_LABEL,
    ]);
    // Read at once, so no late font moves one tile between two readings.
    const step = theHolder(canvasElement).getBoundingClientRect();
    const tiles = [...row.children].map((tile) => tile.getBoundingClientRect());
    await expect(tiles, 'three tiles').toHaveLength(3);
    const width = (step.width - 2 * GAP) / 3;
    for (const [index, tile] of tiles.entries()) {
      const name = `tile ${String(index + 1)}`;
      await expect(tile.top - step.top, `${name}, its top`).toBeCloseTo(0, 1);
      await expect(tile.width, `${name}, its width`).toBeCloseTo(width, 1);
      await expect(tile.left - step.left, `${name}, its left`).toBeCloseTo(
        index * (width + GAP),
        1,
      );
    }
  },
};

// The difference is shown without a minus: "more" says which way it goes.
export const MoreSpending: Story = {
  args: { preview: previewWithSpending(130_005, 44_120) },
  play: async ({ canvasElement }) => {
    await expect(readTile(canvasElement, SPENDING_LABEL), 'spending').toEqual([
      SPENDING_LABEL,
      '\u22121.300,05\u00a0€',
      'vs 441,20\u00a0€ in September (858,85\u00a0€ more)',
    ]);
    await expect(readTile(canvasElement, INCOME_LABEL), 'income').toEqual([
      INCOME_LABEL,
      '610,50\u00a0€',
      'vs 523,00\u00a0€ in September',
    ]);
  },
};

export const EqualSpending: Story = {
  args: { preview: previewWithSpending(44_120, 44_120) },
  play: async ({ canvasElement }) => {
    await expect(readTile(canvasElement, SPENDING_LABEL), 'spending').toEqual([
      SPENDING_LABEL,
      '\u2212441,20\u00a0€',
      'vs 441,20\u00a0€ in September (0,00\u00a0€ less)',
    ]);
  },
};

// Neither the value nor the difference is shown as -0.
export const NoSpending: Story = {
  args: { preview: previewWithSpending(0, 0) },
  play: async ({ canvasElement }) => {
    await expect(readTile(canvasElement, SPENDING_LABEL), 'spending').toEqual([
      SPENDING_LABEL,
      '0,00\u00a0€',
      'vs 0,00\u00a0€ in September (0,00\u00a0€ less)',
    ]);
  },
};

// The month before January is the December of the year before.
export const January: Story = {
  render: (args) => renderOn(new Date(2027, 0, 15), args),
  play: async ({ canvasElement }) => {
    await expect(
      readTile(canvasElement, 'Spending · Jan to date'),
      'spending',
    ).toEqual([
      'Spending · Jan to date',
      '\u2212382,40\u00a0€',
      'vs 441,20\u00a0€ in December (58,80\u00a0€ less)',
    ]);
    await expect(
      readTile(canvasElement, 'Income · Jan to date'),
      'income',
    ).toEqual([
      'Income · Jan to date',
      '500,00\u00a0€',
      'vs 500,00\u00a0€ in December',
    ]);
  },
};

// February has no 31st: the month before is still February, not March again.
export const LastDayOfMarch: Story = {
  render: (args) => renderOn(new Date(2027, 2, 31), args),
  play: async ({ canvasElement }) => {
    await expect(
      readTile(canvasElement, 'Income · Mar to date'),
      'income',
    ).toEqual([
      'Income · Mar to date',
      '500,00\u00a0€',
      'vs 500,00\u00a0€ in February',
    ]);
  },
};

export const NoNewRow: Story = {
  args: { preview: { ...SAMPLE_PREVIEW, newCount: 0 } },
  play: async ({ canvasElement }) => {
    await expect(
      readTile(canvasElement, UNCATEGORISED_LABEL),
      'left uncategorised',
    ).toEqual([UNCATEGORISED_LABEL, '0']);
    await expectRestingColour(theHolder(canvasElement), '0', INK);
  },
};

export const ManyNewRows: Story = {
  args: { preview: { ...SAMPLE_PREVIEW, rowCount: 1_239, newCount: 1_234 } },
  play: async ({ canvasElement }) => {
    await expect(
      readTile(canvasElement, UNCATEGORISED_LABEL),
      'left uncategorised',
    ).toEqual([UNCATEGORISED_LABEL, '1.234']);
  },
};

export const SomeDuplicatesKept: Story = {
  args: { preview: { ...SAMPLE_PREVIEW, newCount: 22, skippedCount: 3 } },
  play: async ({ canvasElement }) => {
    await expectDuplicatesLine(
      canvasElement,
      '5 duplicates found · 2 imported anyway',
    );
  },
};

// Every Duplicate kept: none is skipped, and the line still says that the file
// holds them.
export const EveryDuplicateKept: Story = {
  args: { preview: { ...SAMPLE_PREVIEW, newCount: 25, skippedCount: 0 } },
  play: async ({ canvasElement }) => {
    await expectDuplicatesLine(
      canvasElement,
      '5 duplicates found · 5 imported anyway',
    );
  },
};

// The line goes with the Duplicates: the next file holds none.
export const NoDuplicateFound: Story = {
  render: (args) => <StepOfTwoFiles {...args} />,
  play: async ({ canvasElement }) => {
    await expectDuplicatesLine(canvasElement, NONE_KEPT);
    await userEvent.click(
      within(canvasElement).getByRole('button', { name: OTHER_FILE }),
    );
    await expect(
      readTexts(theHolder(canvasElement)).slice(TILE_TEXTS),
      'the target line alone below the tiles',
    ).toEqual([SAMPLE_TARGET]);
  },
};

// Without a Duplicate the target account comes right below the tiles, from the
// step's left edge: 14 px, muted.
export const Target: Story = {
  args: { preview: NO_DUPLICATE_PREVIEW },
  play: async ({ canvasElement }) => {
    const line = await findTargetLine(canvasElement, 'Sparkasse Giro');
    const row = theTileRow(canvasElement, [
      SPENDING_LABEL,
      INCOME_LABEL,
      UNCATEGORISED_LABEL,
    ]);
    // Read at once, so no late font moves one of them between two readings.
    const tiles = row.getBoundingClientRect();
    const target = line.getBoundingClientRect();
    await expect(target.top - tiles.bottom, 'below the tiles').toBeCloseTo(
      GAP,
      1,
    );
    await expect(target.left - tiles.left, 'its left edge').toBeCloseTo(0, 1);

    await expect(getComputedStyle(line).fontSize, 'its size').toBe(
      `${String(TARGET_SIZE)}px`,
    );
    await expectRestingColour(
      theHolder(canvasElement),
      SAMPLE_TARGET,
      TEXT_MUTED,
    );
  },
};

export const TargetOfAnotherAccount: Story = {
  args: {
    preview: NO_DUPLICATE_PREVIEW,
    accountName: 'Renault Bank Tagesgeld',
  },
  play: async ({ canvasElement }) => {
    await expect(
      readTexts(theHolder(canvasElement)).slice(TILE_TEXTS).join(''),
      'the text below the tiles',
    ).toBe('Target: Renault Bank Tagesgeld');
  },
};

// Too long for one line of a narrow step: the name wraps and stays inside.
export const LongAccountName: Story = {
  args: { accountName: LONG_NAME },
  beforeEach: async () => {
    await setViewport(NARROW.width, NARROW.height);
  },
  play: async ({ canvasElement }) => {
    const line = await findTargetLine(canvasElement, LONG_NAME);
    const step = theHolder(canvasElement).getBoundingClientRect();
    const text = readTextBox(line);
    // One line is less than twice its text size high.
    await expect(text.height, 'several lines').toBeGreaterThan(2 * TARGET_SIZE);
    await expect(text.right, 'its right edge').toBeLessThanOrEqual(step.right);
  },
};

// The tiles and the two lines are the whole step: nothing about rules, recurring
// items or transfers (C7), and the last line stands on the page's own ground.
export const NothingElse: Story = {
  play: async ({ canvasElement }) => {
    const holder = theHolder(canvasElement);
    await expect(readTexts(holder), 'the texts of the step').toEqual([
      SPENDING_LABEL,
      '\u2212382,40\u00a0€',
      'vs 441,20\u00a0€ in September (58,80\u00a0€ less)',
      INCOME_LABEL,
      '500,00\u00a0€',
      'vs 500,00\u00a0€ in September',
      UNCATEGORISED_LABEL,
      '20',
      NONE_KEPT,
      SAMPLE_TARGET,
    ]);

    const line = await findTargetLine(canvasElement, 'Sparkasse Giro');
    // Read at once, so no late font moves one of them between two readings.
    const end = holder.getBoundingClientRect().bottom;
    const lineEnd = line.getBoundingClientRect().bottom;
    await expect(end - lineEnd, 'nothing below the line').toBeCloseTo(0, 1);

    for (
      let part: HTMLElement | null = line;
      part && part !== holder;
      part = part.parentElement
    ) {
      const style = getComputedStyle(part);
      await expect(style.backgroundColor, 'no ground').toBe(
        readComputedColour('transparent'),
      );
      await expect(style.boxShadow, 'no shadow').toBe('none');
      for (const side of ['Top', 'Right', 'Bottom', 'Left'] as const) {
        await expect(style[`border${side}Width`], `no ${side} border`).toBe(
          '0px',
        );
      }
    }
  },
};

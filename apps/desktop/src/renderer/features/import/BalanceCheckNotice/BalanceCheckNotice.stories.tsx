import type { ComponentProps } from 'react';
import type { ImportPreview } from '@dashcash/contract';
import { toCents } from '@dashcash/domain/money/cents/cents';
import type { Meta, StoryObj } from '@storybook/react-vite';
import styled from 'styled-components';
import { expect, within } from 'storybook/test';
import { Icon } from '../../../primitives/Icon/Icon.tsx';
import { expectRestingColour } from '../../../test-support/expectRestingColour/expectRestingColour.ts';
import { SAMPLE_PREVIEW } from '../../../test-support/fakeImport/fakeImport.ts';
import { findReference } from '../../../test-support/findReference/findReference.ts';
import { readComputedColour } from '../../../test-support/readComputedColour/readComputedColour.ts';
import { readTextBox } from '../../../test-support/readTextBox/readTextBox.ts';
import { setViewport } from '../../../test-support/setViewport/setViewport.ts';
import { BalanceCheckNotice } from './BalanceCheckNotice.tsx';

// ImportWizard.dc.html, the box of the balance check, apart from the Theme.
// --sb-warning: the hairline and the icon
const WARNING = '#e0b469';
// --sb-warning-tint: the ground
const WARNING_TINT = 'color-mix(in srgb, #e0b469 14%, transparent)';
// --sb-text-muted: the second text
const TEXT_MUTED = 'color-mix(in srgb, #e9f1fa 62%, transparent)';
const TEXT_SIZE = '14px';
const TITLE_WEIGHT = '500';

const BORDER = 1;
// --space-4 inside the hairline, --space-3 between the icon and the texts
const PADDING = 13.6;
const INSET = BORDER + PADDING;
const ICON_GAP = 10.2;
const ICON_SIZE = 18;
const ICON_NUDGE = 2;
const TEXT_GAP = 2;

const WIDE = { width: 1160, height: 800 };
const NARROW = { width: 400, height: 800 };

const SAMPLE_TITLE = 'Balance check: difference of \u22121,50\u00a0€';
const SAMPLE_MESSAGE =
  'The CSV states 1.529,60\u00a0€ on 25 Oct 2026; DashCash calculates 1.531,10\u00a0€ for that date. You can import anyway and correct the balance on the account page.';

type BalanceCheck = ImportPreview['balanceCheck'];

// The bank states more than DashCash calculates, on a day of one digit.
const STATED_MORE: BalanceCheck = {
  day: '2026-03-05',
  stated: toCents(200_010),
  calculated: toCents(195_005),
};
const STATED_MORE_TITLE = 'Balance check: difference of 50,05\u00a0€';
const STATED_MORE_MESSAGE =
  'The CSV states 2.000,10\u00a0€ on 5 Mar 2026; DashCash calculates 1.950,05\u00a0€ for that date. You can import anyway and correct the balance on the account page.';

const EQUAL: BalanceCheck = {
  day: '2026-10-25',
  stated: toCents(152_960),
  calculated: toCents(152_960),
};

// The one prop. Typecheck fails when it is missing, turns optional or changes
// its type, or when another is added.
type BalanceCheckNoticeProps = ComponentProps<typeof BalanceCheckNotice>;
type ListedProps = { check: BalanceCheck };
type Exactly<Actual, Expected> = [Actual] extends [Expected]
  ? [Expected] extends [Actual]
    ? true
    : false
  : false;
const ONLY_THE_LISTED_PROP: Exactly<
  keyof BalanceCheckNoticeProps,
  keyof ListedProps
> = true;
const THE_LISTED_TYPE: Exactly<BalanceCheckNoticeProps, ListedProps> = true;

// Holds the notice out of the pointer's reach, for the resting colours:
// Chromium on Linux can apply :hover without pointer movement.
const Holder = styled.div`
  pointer-events: none;
`;

function theHolder(canvasElement: HTMLElement): HTMLElement {
  return within(canvasElement).getByTestId('holder');
}

function boxOf(element: Element): DOMRect {
  return element.getBoundingClientRect();
}

// The elements that hold a text of their own, in document order.
function elementsWithText(container: HTMLElement): HTMLElement[] {
  return [...container.querySelectorAll<HTMLElement>('*')].filter((element) =>
    [...element.childNodes].some((node) => node.nodeType === Node.TEXT_NODE),
  );
}

type Notice = {
  box: Element;
  icon: SVGSVGElement;
  title: HTMLElement;
  message: HTMLElement;
};

// The notice shows these two texts, each in an element of its own, and nothing
// else but one icon.
async function findNotice(
  canvasElement: HTMLElement,
  expectedTitle: string,
  expectedMessage: string,
): Promise<Notice> {
  const holder = theHolder(canvasElement);
  const texts = elementsWithText(holder);
  await expect(
    texts.map((element) => element.textContent),
    'the two texts',
  ).toEqual([expectedTitle, expectedMessage]);
  const icons = holder.querySelectorAll('svg');
  await expect(icons, 'one icon').toHaveLength(1);
  await expect(holder.children, 'one box').toHaveLength(1);

  const [title, message] = texts;
  const [icon] = icons;
  const box = holder.firstElementChild;
  if (!title || !message || !icon || !box) {
    throw new Error('no notice');
  }
  return { box, icon, title, message };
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

// The icon at the top left inside the padding, 2 px lower; the texts beside it
// at the top, one below the other, down to the padding.
async function expectPlaces({
  box,
  icon,
  title,
  message,
}: Notice): Promise<void> {
  const outer = boxOf(box);
  const glyph = boxOf(icon);
  const first = boxOf(title);
  const second = boxOf(message);
  await expect(glyph.left - outer.left, 'icon left').toBeCloseTo(INSET, 1);
  await expect(glyph.top - outer.top, 'icon top').toBeCloseTo(
    INSET + ICON_NUDGE,
    1,
  );
  await expect(first.top - outer.top, 'title top').toBeCloseTo(INSET, 1);
  await expect(first.left - glyph.right, 'icon to title').toBeCloseTo(
    ICON_GAP,
    1,
  );
  await expect(second.left - glyph.right, 'icon to message').toBeCloseTo(
    ICON_GAP,
    1,
  );
  await expect(second.top - first.bottom, 'title to message').toBeCloseTo(
    TEXT_GAP,
    1,
  );
  await expect(outer.bottom - second.bottom, 'message bottom').toBeCloseTo(
    INSET,
    1,
  );
}

const meta = {
  title: 'Features/BalanceCheckNotice',
  component: BalanceCheckNotice,
  args: { check: SAMPLE_PREVIEW.balanceCheck },
  render: (args) => (
    <>
      <Holder data-testid="holder">
        <BalanceCheckNotice {...args} />
      </Holder>
      <div data-testid="icon-reference" hidden>
        <Icon glyph="alert" size={ICON_SIZE} />
      </div>
    </>
  ),
  beforeEach: async () => {
    await setViewport(WIDE.width, WIDE.height);
  },
} satisfies Meta<typeof BalanceCheckNotice>;

export default meta;

type Story = StoryObj<typeof meta>;

// The prototype's sample: the bank states 1,50 € less than DashCash calculates.
export const Sample: Story = {
  play: async ({ canvasElement }) => {
    await expect(ONLY_THE_LISTED_PROP).toBe(true);
    await expect(THE_LISTED_TYPE).toBe(true);
    await findNotice(canvasElement, SAMPLE_TITLE, SAMPLE_MESSAGE);
  },
};

// The bank states more: the difference is stated less calculated, so it has no
// sign.
export const PositiveDifference: Story = {
  args: { check: STATED_MORE },
  play: async ({ canvasElement }) => {
    await findNotice(canvasElement, STATED_MORE_TITLE, STATED_MORE_MESSAGE);
  },
};

// Both balances are the same: there is nothing to warn about.
export const EqualBalances: Story = {
  args: { check: EQUAL },
  play: async ({ canvasElement }) => {
    await expect(
      theHolder(canvasElement).childNodes,
      'nothing rendered',
    ).toHaveLength(0);
  },
};

// The file states no balance.
export const WithoutCheck: Story = {
  args: { check: null },
  play: async ({ canvasElement }) => {
    await expect(
      theHolder(canvasElement).childNodes,
      'nothing rendered',
    ).toHaveLength(0);
  },
};

// The warning's hairline, tint and icon; both texts at 14 px, the first at
// weight 500 and the second muted.
export const Look: Story = {
  play: async ({ canvasElement }) => {
    const { box, icon, title, message } = await findNotice(
      canvasElement,
      SAMPLE_TITLE,
      SAMPLE_MESSAGE,
    );
    await expect(box.matches(':hover'), 'hovered').toBe(false);

    const style = getComputedStyle(box);
    await expect(style.backgroundColor, 'ground').toBe(
      readComputedColour(WARNING_TINT),
    );
    for (const side of ['Top', 'Right', 'Bottom', 'Left'] as const) {
      await expect(style[`border${side}Width`], `${side} border`).toBe(
        `${String(BORDER)}px`,
      );
      await expect(style[`border${side}Style`], `${side} style`).toBe('solid');
      await expect(style[`border${side}Color`], `${side} colour`).toBe(
        readComputedColour(WARNING),
      );
    }

    await expect(
      icon.isEqualNode(findReference(canvasElement, 'icon-reference')),
      'the alert icon at 18 px',
    ).toBe(true);
    await expect(getComputedStyle(icon).color, 'icon colour').toBe(
      readComputedColour(WARNING),
    );

    const titleStyle = getComputedStyle(title);
    await expect(titleStyle.fontSize, 'title size').toBe(TEXT_SIZE);
    await expect(titleStyle.fontWeight, 'title weight').toBe(TITLE_WEIGHT);
    await expect(getComputedStyle(message).fontSize, 'message size').toBe(
      TEXT_SIZE,
    );
    // getByText reads a no-break space as a space.
    await expectRestingColour(
      theHolder(canvasElement),
      SAMPLE_MESSAGE.replaceAll('\u00a0', ' '),
      TEXT_MUTED,
    );
  },
};

// The icon, the texts and the gaps between them, inside the padding.
export const Places: Story = {
  play: async ({ canvasElement }) => {
    const notice = await findNotice(
      canvasElement,
      SAMPLE_TITLE,
      SAMPLE_MESSAGE,
    );
    await loadFontsOf(notice.title, notice.message);
    const glyph = boxOf(notice.icon);
    await expect(glyph.width, 'icon width').toBeCloseTo(ICON_SIZE, 1);
    await expect(glyph.height, 'icon height').toBeCloseTo(ICON_SIZE, 1);
    await expectPlaces(notice);
  },
};

// Too narrow for the second text on one line: it wraps beside the icon, never
// below it, and ends at the padding.
export const NarrowBox: Story = {
  beforeEach: async () => {
    await setViewport(NARROW.width, NARROW.height);
  },
  play: async ({ canvasElement }) => {
    const notice = await findNotice(
      canvasElement,
      SAMPLE_TITLE,
      SAMPLE_MESSAGE,
    );
    const { box, icon, title, message } = notice;
    await loadFontsOf(title, message);
    const text = readTextBox(message);
    await expect(text.height, 'several lines').toBeGreaterThan(
      2 * readTextBox(title).height,
    );
    await expect(text.left - boxOf(icon).right, 'beside the icon').toBeCloseTo(
      ICON_GAP,
      1,
    );
    await expect(
      boxOf(box).right - boxOf(message).right,
      'message right',
    ).toBeCloseTo(INSET, 1);
    await expectPlaces(notice);
  },
};

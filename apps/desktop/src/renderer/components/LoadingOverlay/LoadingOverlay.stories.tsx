import type { ComponentProps } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import styled from 'styled-components';
import { expect, within } from 'storybook/test';
import { Loader } from '../../primitives/Loader/Loader.tsx';
import { readComputedColour } from '../../test-support/readComputedColour/readComputedColour.ts';
import { readFirstFamily } from '../../test-support/readFirstFamily/readFirstFamily.ts';
import { stripIds } from '../../test-support/stripIds/stripIds.ts';
import { takeElementAt } from '../../test-support/takeElementAt/takeElementAt.ts';
import * as components from '../index.ts';
import { LoadingOverlay } from './LoadingOverlay.tsx';

// The colours and the shadow a reader sees, written out from dashcash-dark.css
// apart from the Theme.
// --color-bg: the splash's ground
const GROUND = '#1b2a39';
// --sb-backdrop: the overlay's dark backdrop
const BACKDROP = 'rgba(9, 15, 22, 0.66)';
// --sb-raised-bg: the panel's fill
const RAISED = '#213345';
// --sb-card-border: the text colour at 8 %, the panel's outline
const CARD_BORDER = 'color-mix(in srgb, #e9f1fa 8%, transparent)';
// --shadow-lg: the panel's large shadow
const SHADOW_LG =
  '0 0 0 1px color-mix(in srgb, #e9f1fa 8%, transparent), 0 18px 48px rgba(5, 10, 16, 0.55)';
// --sb-text-muted: the splash's title
const TEXT_MUTED = 'color-mix(in srgb, #e9f1fa 62%, transparent)';
// --sb-text-faint: the overlay's message
const TEXT_FAINT = 'color-mix(in srgb, #e9f1fa 60%, transparent)';

// LoadingOverlay.dc.html: the overlay at z-index 70, the splash above it at
// 80.
const OVERLAY_Z_INDEX = '70';
const SPLASH_Z_INDEX = '80';

// LoadingOverlay.dc.html, the splash: the 72 px Loader, the wordmark and the
// title one above the other, 18 px apart, in the middle of the ground; the
// wordmark in the heading font at 28 px, weight 600, letter-spaced 0.02em
// (0.56 px at 28 px); the title at 13 px.
const SPLASH_LOADER = 72;
const SPLASH_GAP = 18;
const WORDMARK = 'DashCash';
const HEADING_FONT = 'Barlow Condensed';
const WORDMARK_SIZE = '28px';
const WORDMARK_WEIGHT = '600';
const WORDMARK_LETTER_SPACING = '0.56px';
const SPLASH_TITLE_SIZE = '13px';

// LoadingOverlay.dc.html, the overlay: a panel in the middle of the backdrop,
// at least 280 px wide, with a 1 px outline, 28 px inside it above and below
// and 32 px at the sides; the 48 px Loader, the title and the message one
// above the other, 14 px apart; the title at 14 px, the message at 12 px.
const OVERLAY_LOADER = 48;
const PANEL_MIN_WIDTH = 280;
const BORDER = 1;
const BORDER_WIDTH = `${String(BORDER)}px`;
const INSET_Y = BORDER + 28;
const INSET_X = BORDER + 32;
const PANEL_GAP = 14;
const OVERLAY_TITLE_SIZE = '14px';
const MESSAGE_SIZE = '12px';

// The prototype's preview frame, 600 by 400. The frame is the containing block
// of the fixed ground, so the ground covers the frame, not the test's
// viewport. A narrow frame makes a long message wrap.
const FRAME_WIDTH = 600;
const FRAME_HEIGHT = 400;
const NARROW_FRAME_WIDTH = 320;

// LoadingOverlay.dc.html's defaults and its fallback titles; the other copy is
// invented.
const TITLE = 'Moving the database…';
const MESSAGE = "DashCash restarts when it's done.";
const OVERLAY_FALLBACK = 'Working…';
const SPLASH_FALLBACK = 'Opening your accounts…';
const SPLASH_TITLE = 'Reading your settings…';
const LONG_TITLE = 'Moving the database to the new data folder on drive D…';
// Each long word, with no place to break inside it, is wider than half the
// narrow panel's text and narrower than all of it, so each takes a line of
// its own and the short last word ends the message on a short line.
const WRAPPING_MESSAGE =
  'Kontoauszug_Girokonto_2026_11.csv Kontoauszug_Girokonto_2026_12.csv fertig.';
// The name of the Loader inside, which carries no label of its own.
const LOADER_NAME = 'Loading';

// SPEC section 3 and the ticket: open, variant, title and message, and no
// others; only open is required. Typecheck fails when a prop is missing, one
// is added, or one changes between required and optional.
type LoadingOverlayProps = ComponentProps<typeof LoadingOverlay>;
type ListedProp = 'open' | 'variant' | 'title' | 'message';
type OverlayProp = keyof LoadingOverlayProps;
type MissingProp = Exclude<ListedProp, OverlayProp>;
type UnlistedProp = Exclude<OverlayProp, ListedProp>;
type OptionalProp = {
  [Key in OverlayProp]-?: object extends Pick<LoadingOverlayProps, Key>
    ? Key
    : never;
}[OverlayProp];
type Exactly<Actual, Expected> = [Actual] extends [Expected]
  ? [Expected] extends [Actual]
    ? true
    : false
  : false;
const NO_MISSING_PROP: [MissingProp] extends [never] ? true : false = true;
const NO_UNLISTED_PROP: [UnlistedProp] extends [never] ? true : false = true;
const ONLY_OPEN_REQUIRED: Exactly<
  OptionalProp,
  'variant' | 'title' | 'message'
> = true;
const OPEN_IS_A_BOOLEAN: Exactly<LoadingOverlayProps['open'], boolean> = true;
const VARIANTS_ARE_OVERLAY_AND_SPLASH: Exactly<
  NonNullable<LoadingOverlayProps['variant']>,
  'overlay' | 'splash'
> = true;
const TITLE_IS_A_STRING: Exactly<
  NonNullable<LoadingOverlayProps['title']>,
  string
> = true;
const MESSAGE_IS_A_STRING: Exactly<
  NonNullable<LoadingOverlayProps['message']>,
  string
> = true;

// What Chromium computes for a box shadow, read from a probe element.
function computedShadow(css: string): string {
  const probe = document.createElement('span');
  probe.style.boxShadow = css;
  if (probe.style.boxShadow === '') {
    throw new Error(`not a CSS box shadow: ${css}`);
  }
  document.body.append(probe);
  try {
    return getComputedStyle(probe).boxShadow;
  } finally {
    probe.remove();
  }
}

// The preview frame. Its transform makes it the containing block of the fixed
// ground. It holds the LoadingOverlay out of the pointer's reach while its
// resting colours are read: Chromium on Linux can apply :hover without
// pointer movement.
const Frame = styled.div`
  width: ${FRAME_WIDTH}px;
  height: ${FRAME_HEIGHT}px;
  transform: translate(0);
  pointer-events: none;
`;

const NarrowFrame = styled(Frame)`
  width: ${NARROW_FRAME_WIDTH}px;
`;

// The Loaders the LoadingOverlay shows, rendered alone for the comparison;
// never shown.
function References() {
  return (
    <div hidden data-testid="reference">
      <span data-testid={`loader-${String(OVERLAY_LOADER)}`}>
        <Loader variant="draw" size={OVERLAY_LOADER} delay={0} />
      </span>
      <span data-testid={`loader-${String(SPLASH_LOADER)}`}>
        <Loader variant="draw" size={SPLASH_LOADER} delay={0} />
      </span>
    </div>
  );
}

function theReference(canvasElement: HTMLElement, size: number): string {
  const part = within(canvasElement).getByTestId(
    `loader-${String(size)}`,
  ).firstElementChild;
  if (part === null) {
    throw new Error(`no reference Loader of ${String(size)} px`);
  }
  return part.outerHTML;
}

function theFrame(canvasElement: HTMLElement): HTMLElement {
  return within(canvasElement).getByTestId('frame');
}

// The LoadingOverlay: the status named by its title.
function theStatus(canvasElement: HTMLElement, title: string): HTMLElement {
  return within(theFrame(canvasElement)).getByRole('status', { name: title });
}

// The panel of the overlay, the backdrop's only child.
function thePanel(status: HTMLElement): HTMLElement {
  const panel = status.firstElementChild;
  if (!(panel instanceof HTMLElement) || status.childElementCount !== 1) {
    throw new Error('the backdrop holds no single panel');
  }
  return panel;
}

// The Loader inside, and the mark it draws.
function theLoader(status: HTMLElement): HTMLElement {
  return within(status).getByRole('status', { name: LOADER_NAME });
}

function theMark(loader: HTMLElement): SVGSVGElement {
  const mark = loader.querySelector('svg');
  if (mark === null) {
    throw new Error('the Loader draws no mark');
  }
  return mark;
}

function box(element: Element): DOMRect {
  return element.getBoundingClientRect();
}

function centreX(rect: DOMRect): number {
  return (rect.left + rect.right) / 2;
}

function centreY(rect: DOMRect): number {
  return (rect.top + rect.bottom) / 2;
}

// The Loader of the given size, drawing at once: the draw variant at delay 0.
async function expectLoader(
  canvasElement: HTMLElement,
  status: HTMLElement,
  size: number,
): Promise<HTMLElement> {
  const loaders = within(status).getAllByRole('status', { name: LOADER_NAME });
  await expect(loaders.length, 'one Loader').toBe(1);
  const loader = theLoader(status);
  await expect(
    stripIds(loader.outerHTML) === stripIds(theReference(canvasElement, size)),
    `the ${String(size)} px draw Loader, at once`,
  ).toBe(true);
  return loader;
}

// The ground covers the frame, at the given z-index, in the given colour.
// Read inside the resting frame.
async function expectGround(
  canvasElement: HTMLElement,
  status: HTMLElement,
  colour: string,
  zIndex: string,
): Promise<void> {
  await expect(status.matches(':hover'), 'hovered').toBe(false);
  const frame = box(theFrame(canvasElement));
  const cover = box(status);
  await expect(cover.left, 'ground left').toBeCloseTo(frame.left, 1);
  await expect(cover.top, 'ground top').toBeCloseTo(frame.top, 1);
  await expect(cover.width, 'ground width').toBeCloseTo(frame.width, 1);
  await expect(cover.height, 'ground height').toBeCloseTo(frame.height, 1);
  const style = getComputedStyle(status);
  await expect(style.backgroundColor, 'ground colour').toBe(
    readComputedColour(colour),
  );
  await expect(style.zIndex, 'z-index').toBe(zIndex);
}

// The splash: the 72 px Loader, the wordmark and the title, nothing else, in a
// column in the middle of the ground, 18 px apart; the wordmark in the heading
// font, the title muted.
async function expectSplash(
  canvasElement: HTMLElement,
  title: string,
): Promise<void> {
  const status = theStatus(canvasElement, title);
  await expect(status.textContent, 'the wordmark and the title alone').toBe(
    `${WORDMARK}${title}`,
  );
  await expectGround(canvasElement, status, GROUND, SPLASH_Z_INDEX);

  const mark = box(
    theMark(await expectLoader(canvasElement, status, SPLASH_LOADER)),
  );
  const wordmark = within(status).getByText(WORDMARK);
  const heading = within(status).getByText(title);
  const frame = box(theFrame(canvasElement));
  const word = box(wordmark);
  const line = box(heading);

  for (const [name, rect] of [
    ['loader', mark],
    ['wordmark', word],
    ['title', line],
  ] as const) {
    await expect(centreX(rect), `${name} centre`).toBeCloseTo(
      centreX(frame),
      1,
    );
  }
  await expect(word.top - mark.bottom, 'loader to wordmark').toBeCloseTo(
    SPLASH_GAP,
    1,
  );
  await expect(line.top - word.bottom, 'wordmark to title').toBeCloseTo(
    SPLASH_GAP,
    1,
  );
  await expect(mark.top - frame.top, 'column in the middle').toBeCloseTo(
    frame.bottom - line.bottom,
    1,
  );

  const wordStyle = getComputedStyle(wordmark);
  await expect(readFirstFamily(wordStyle), 'wordmark font').toBe(HEADING_FONT);
  await expect(wordStyle.fontSize, 'wordmark size').toBe(WORDMARK_SIZE);
  await expect(wordStyle.fontWeight, 'wordmark weight').toBe(WORDMARK_WEIGHT);
  await expect(wordStyle.letterSpacing, 'wordmark letter spacing').toBe(
    WORDMARK_LETTER_SPACING,
  );

  await expect(heading.matches(':hover'), 'title hovered').toBe(false);
  const titleStyle = getComputedStyle(heading);
  await expect(titleStyle.fontSize, 'title size').toBe(SPLASH_TITLE_SIZE);
  await expect(titleStyle.color, 'title colour').toBe(
    readComputedColour(TEXT_MUTED),
  );
}

// The overlay: the backdrop over the frame, the raised panel in its middle
// inside the card border with the large shadow; in it the 48 px Loader, the
// title and, when given, the message, centred, 14 px apart, 28 px inside the
// panel above and below. Returns the panel and the title.
async function expectOverlay(
  canvasElement: HTMLElement,
  title: string,
  message: string | undefined,
): Promise<{ panel: HTMLElement; heading: HTMLElement }> {
  const status = theStatus(canvasElement, title);
  await expect(status.textContent, 'the title and the message alone').toBe(
    `${title}${message ?? ''}`,
  );
  await expectGround(canvasElement, status, BACKDROP, OVERLAY_Z_INDEX);

  const panel = thePanel(status);
  await expect(panel.matches(':hover'), 'panel hovered').toBe(false);
  const style = getComputedStyle(panel);
  await expect(style.backgroundColor, 'panel fill').toBe(
    readComputedColour(RAISED),
  );
  for (const side of ['Top', 'Right', 'Bottom', 'Left'] as const) {
    await expect(style[`border${side}Width`], `${side} border`).toBe(
      BORDER_WIDTH,
    );
    await expect(style[`border${side}Style`], `${side} style`).toBe('solid');
    await expect(style[`border${side}Color`], `${side} colour`).toBe(
      readComputedColour(CARD_BORDER),
    );
  }
  await expect(style.boxShadow, 'panel shadow').toBe(computedShadow(SHADOW_LG));

  const frame = box(theFrame(canvasElement));
  const outer = box(panel);
  await expect(centreX(outer), 'panel centre, across').toBeCloseTo(
    centreX(frame),
    1,
  );
  await expect(centreY(outer), 'panel centre, down').toBeCloseTo(
    centreY(frame),
    1,
  );

  const loader = await expectLoader(canvasElement, status, OVERLAY_LOADER);
  await expect(panel.contains(loader), 'the Loader in the panel').toBe(true);
  const mark = box(theMark(loader));
  const heading = within(panel).getByText(title);
  const line = box(heading);
  await expect(getComputedStyle(heading).fontSize, 'title size').toBe(
    OVERLAY_TITLE_SIZE,
  );
  await expect(mark.top - outer.top, 'loader top').toBeCloseTo(INSET_Y, 1);
  await expect(line.top - mark.bottom, 'loader to title').toBeCloseTo(
    PANEL_GAP,
    1,
  );
  await expect(centreX(mark), 'loader centre').toBeCloseTo(centreX(outer), 1);
  await expect(centreX(line), 'title centre').toBeCloseTo(centreX(outer), 1);

  if (message === undefined) {
    await expect(outer.bottom - line.bottom, 'title bottom').toBeCloseTo(
      INSET_Y,
      1,
    );
    return { panel, heading };
  }

  const text = within(panel).getByText(message);
  const note = box(text);
  await expect(note.top - line.bottom, 'title to message').toBeCloseTo(
    PANEL_GAP,
    1,
  );
  await expect(outer.bottom - note.bottom, 'message bottom').toBeCloseTo(
    INSET_Y,
    1,
  );
  await expect(centreX(note), 'message centre').toBeCloseTo(centreX(outer), 1);
  await expect(text.matches(':hover'), 'message hovered').toBe(false);
  const noteStyle = getComputedStyle(text);
  await expect(noteStyle.fontSize, 'message size').toBe(MESSAGE_SIZE);
  await expect(noteStyle.color, 'message colour').toBe(
    readComputedColour(TEXT_FAINT),
  );
  return { panel, heading };
}

// Closed, nothing renders inside the frame.
async function expectNothing(canvasElement: HTMLElement): Promise<void> {
  const frame = theFrame(canvasElement);
  await expect(within(frame).queryByRole('status'), 'no status').toBeNull();
  await expect(frame.childElementCount, 'nothing rendered').toBe(0);
  await expect(frame.textContent, 'no text').toBe('');
}

const meta = {
  title: 'Components/LoadingOverlay',
  component: LoadingOverlay,
  render: (args) => (
    <>
      <Frame data-testid="frame">
        <LoadingOverlay {...args} />
      </Frame>
      <References />
    </>
  ),
  args: {
    open: true,
    title: TITLE,
    message: MESSAGE,
  },
} satisfies Meta<typeof LoadingOverlay>;

export default meta;

type Story = StoryObj<typeof meta>;

// LoadingOverlay.dc.html's defaults: the overlay, which is the variant when
// none is given, with its title and message, announced as a status named by
// the title.
export const Overlay: Story = {
  play: async ({ canvasElement }) => {
    await expect(NO_MISSING_PROP).toBe(true);
    await expect(NO_UNLISTED_PROP).toBe(true);
    await expect(ONLY_OPEN_REQUIRED).toBe(true);
    await expect(OPEN_IS_A_BOOLEAN).toBe(true);
    await expect(VARIANTS_ARE_OVERLAY_AND_SPLASH).toBe(true);
    await expect(TITLE_IS_A_STRING).toBe(true);
    await expect(MESSAGE_IS_A_STRING).toBe(true);
    await expect(
      components.LoadingOverlay === LoadingOverlay,
      'exported by the barrel',
    ).toBe(true);

    await expectOverlay(canvasElement, TITLE, MESSAGE);
  },
};

// The overlay named explicitly, without a message: no message element, the
// title ends the panel.
export const OverlayWithoutMessage: Story = {
  args: { variant: 'overlay', message: undefined },
  play: async ({ canvasElement }) => {
    const { panel } = await expectOverlay(canvasElement, TITLE, undefined);
    await expect(panel.childElementCount, 'the Loader and the title').toBe(2);
  },
};

// Without a title the overlay falls back to "Working…"; the short title leaves
// the panel at its least width.
export const OverlayFallbackTitle: Story = {
  args: { title: undefined, message: undefined },
  play: async ({ canvasElement }) => {
    const { panel } = await expectOverlay(
      canvasElement,
      OVERLAY_FALLBACK,
      undefined,
    );
    await expect(box(panel).width, 'least width').toBeCloseTo(
      PANEL_MIN_WIDTH,
      1,
    );
  },
};

// An empty title is no title: the overlay shows its fallback.
export const OverlayEmptyTitle: Story = {
  args: { title: '' },
  play: async ({ canvasElement }) => {
    await expectOverlay(canvasElement, OVERLAY_FALLBACK, MESSAGE);
  },
};

// An empty message is no message: no message element, and no gap for one.
export const OverlayEmptyMessage: Story = {
  args: { message: '' },
  play: async ({ canvasElement }) => {
    const { panel } = await expectOverlay(canvasElement, TITLE, undefined);
    await expect(panel.childElementCount, 'the Loader and the title').toBe(2);
  },
};

// A title wider than the least width: the panel grows with it and keeps 32 px
// beside it on either side.
export const OverlayLongTitle: Story = {
  args: { title: LONG_TITLE, message: undefined },
  play: async ({ canvasElement }) => {
    const { panel, heading } = await expectOverlay(
      canvasElement,
      LONG_TITLE,
      undefined,
    );
    const outer = box(panel);
    const line = box(heading);
    await expect(outer.width > PANEL_MIN_WIDTH, 'wider than the least').toBe(
      true,
    );
    await expect(line.left - outer.left, 'title left').toBeCloseTo(INSET_X, 1);
    await expect(outer.right - line.right, 'title right').toBeCloseTo(
      INSET_X,
      1,
    );
  },
};

// A message that wraps in a narrow window: every line is centred, the short
// last one too.
export const OverlayWrappedMessage: Story = {
  args: { message: WRAPPING_MESSAGE },
  render: (args) => (
    <>
      <NarrowFrame data-testid="frame">
        <LoadingOverlay {...args} />
      </NarrowFrame>
      <References />
    </>
  ),
  play: async ({ canvasElement }) => {
    const status = theStatus(canvasElement, TITLE);
    const panel = thePanel(status);
    const text = within(panel).getByText(WRAPPING_MESSAGE);
    const range = document.createRange();
    range.selectNodeContents(text);
    const lines = Array.from(range.getClientRects()).filter(
      (rect) => rect.width > 0,
    );
    await expect(lines.length > 1, 'the message wraps').toBe(true);
    const last = takeElementAt(lines, lines.length - 1);
    await expect(centreX(last), 'last line centred').toBeCloseTo(
      centreX(box(panel)),
      1,
    );
  },
};

// The splash without a title: the wordmark over "Opening your accounts…". A
// message is never shown on the splash.
export const Splash: Story = {
  args: { variant: 'splash', title: undefined },
  play: async ({ canvasElement }) => {
    await expectSplash(canvasElement, SPLASH_FALLBACK);
  },
};

// The splash with a given title.
export const SplashWithTitle: Story = {
  args: { variant: 'splash', title: SPLASH_TITLE },
  play: async ({ canvasElement }) => {
    await expectSplash(canvasElement, SPLASH_TITLE);
  },
};

// An empty title is no title: the splash shows its fallback.
export const SplashEmptyTitle: Story = {
  args: { variant: 'splash', title: '' },
  play: async ({ canvasElement }) => {
    await expectSplash(canvasElement, SPLASH_FALLBACK);
  },
};

// Closed, the overlay renders nothing.
export const Closed: Story = {
  args: { open: false },
  play: async ({ canvasElement }) => {
    await expectNothing(canvasElement);
  },
};

// Closed, the splash renders nothing either.
export const ClosedSplash: Story = {
  args: { open: false, variant: 'splash' },
  play: async ({ canvasElement }) => {
    await expectNothing(canvasElement);
  },
};

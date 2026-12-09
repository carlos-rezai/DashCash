import { useState, type ComponentProps, type ReactNode } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import styled from 'styled-components';
import { expect, fn, userEvent, within } from 'storybook/test';
import type { PageId } from '@dashcash/contract';
import { readComputedColour } from '../../test-support/readComputedColour/readComputedColour.ts';
import { readFirstFamily } from '../../test-support/readFirstFamily/readFirstFamily.ts';
import { setViewport } from '../../test-support/setViewport/setViewport.ts';
import { stripIds } from '../../test-support/stripIds/stripIds.ts';
import { Sidebar } from '../Sidebar/Sidebar.tsx';
import { AppShell } from './AppShell.tsx';

// AppShell.dc.html and SPEC section 3, written out apart from the Theme: the
// grid reserves the 64 px Rail; the Sidebar on top is 208 px expanded; the
// content column at most 1320 px, padded 24 / 24 / 48 px; the shell at least
// 600 px high; the Sidebar's form follows a 1200 px window.
const RAIL_WIDTH = 64;
const SIDEBAR_WIDTH = 208;
const CONTENT_MAX_WIDTH = 1320;
const PAD_TOP = 24;
const PAD_X = 24;
const PAD_BOTTOM = 48;
const MIN_HEIGHT = 600;
// AppShell.dc.html: width and shadow move over 180 ms, ease.
const DURATION_MS = 180;
// --color-bg: the page ground; --font-body's first family.
const GROUND = '#1b2a39';
const BODY_FAMILY = 'Barlow';
// --shadow-lg: the expanded Sidebar's shadow.
const SHADOW_LG =
  '0 0 0 1px color-mix(in srgb, #e9f1fa 8%, transparent), 0 18px 48px rgba(5, 10, 16, 0.55)';

type Size = { width: number; height: number };

// AppShell.dc.html's preview frame; the rest are invented, either side of the
// 1200 px breakpoint and right at it.
const PREVIEW: Size = { width: 1440, height: 900 };
const AT_BREAKPOINT: Size = { width: 1200, height: 900 };
const BELOW_BREAKPOINT: Size = { width: 1199, height: 900 };
const NARROW: Size = { width: 960, height: 900 };
const SHORT_WINDOW: Size = { width: 1440, height: 760 };

// Invented: the App version, the uncategorised count, the heights.
const VERSION = '1.4.0';
const UNCATEGORISED = 7;
const GIVEN_HEIGHT = 720;
const BELOW_MIN_HEIGHT = 480;
const SCROLLED = 600;
const ANCHORED = 1000;
const ABOVE_HEIGHT = 400;
const ABOVE_GROWN = 600;
const NAME = 'Main';
const COLLAPSE = 'Collapse sidebar';
const EXPAND = 'Expand sidebar';
const STORE_THE_RAIL = 'Store the Rail';

// The ticket's props, and no others; height, version and sidebarCompact alone
// are optional. Typecheck fails when a prop is missing, one is added, or one
// changes between required and optional.
type AppShellProps = ComponentProps<typeof AppShell>;
type ListedProp =
  | 'active'
  | 'uncategorised'
  | 'onNavigate'
  | 'height'
  | 'children'
  | 'version'
  | 'sidebarCompact'
  | 'onSidebarCompactChange';
type AppShellProp = keyof AppShellProps;
type MissingProp = Exclude<ListedProp, AppShellProp>;
type UnlistedProp = Exclude<AppShellProp, ListedProp>;
type OptionalProp = {
  [Key in AppShellProp]-?: object extends Pick<AppShellProps, Key>
    ? Key
    : never;
}[AppShellProp];
type ListedOptional = 'height' | 'version' | 'sidebarCompact';
const NO_MISSING_PROP: [MissingProp] extends [never] ? true : false = true;
const NO_UNLISTED_PROP: [UnlistedProp] extends [never] ? true : false = true;
const ONLY_LISTED_OPTIONAL: [OptionalProp] extends [ListedOptional]
  ? [ListedOptional] extends [OptionalProp]
    ? true
    : false
  : false = true;
type Exactly<Actual, Expected> = [Actual] extends [Expected]
  ? [Expected] extends [Actual]
    ? true
    : false
  : false;
const ACTIVE_IS_A_PAGE_ID: Exactly<AppShellProps['active'], PageId> = true;
const UNCATEGORISED_IS_A_NUMBER: Exactly<
  AppShellProps['uncategorised'],
  number
> = true;
const ON_NAVIGATE_TAKES_A_PAGE_AND_AN_ACCOUNT: Exactly<
  Parameters<AppShellProps['onNavigate']>,
  [page: PageId, accountId?: string]
> = true;
const HEIGHT_IS_A_STRING: Exactly<
  NonNullable<AppShellProps['height']>,
  string
> = true;
const CHILDREN_ARE_A_NODE: Exactly<AppShellProps['children'], ReactNode> = true;
const VERSION_IS_A_STRING: Exactly<
  NonNullable<AppShellProps['version']>,
  string
> = true;
const SIDEBAR_COMPACT_IS_A_BOOLEAN: Exactly<
  NonNullable<AppShellProps['sidebarCompact']>,
  boolean
> = true;
const ON_CHANGE_TAKES_THE_FORM: Exactly<
  Parameters<AppShellProps['onSidebarCompactChange']>,
  [compact: boolean]
> = true;

// The page around the shell, in a serif face, so the shell's own body font
// shows.
const Frame = styled.div`
  font-family: serif;
`;

const Block = styled.div<{ $height: number }>`
  height: ${({ $height }) => $height}px;
`;

// Page content that is positioned and stacked, as a page's own layers are:
// the Sidebar still lies on top of it.
const Raised = styled.div`
  position: relative;
  z-index: 1;
`;

// Invented page content: a short block, and a tall page under a first block.
const SHORT_CONTENT = (
  <Raised data-testid="content">
    <Block $height={200}>Net worth this month</Block>
  </Raised>
);
const TALL_CONTENT = (
  <>
    <Block data-testid="above" $height={ABOVE_HEIGHT}>
      Goals on track
    </Block>
    <Raised data-testid="content">
      <Block $height={3000}>Net worth this month</Block>
    </Raised>
  </>
);

function noop(): void {
  // A reference Sidebar is never clicked.
}

function viewport(size: Size): () => Promise<void> {
  return async () => {
    await setViewport(size.width, size.height);
  };
}

// The Sidebar AppShell.dc.html renders for these props in this form; never
// shown.
function renderReference(args: AppShellProps, compact: boolean): ReactNode {
  return (
    <div hidden data-testid={`reference-${compact ? 'rail' : 'expanded'}`}>
      <Sidebar
        active={args.active}
        version={args.version}
        compact={compact}
        uncategorised={args.uncategorised}
        onNavigate={noop}
        onToggleCompact={noop}
      />
    </div>
  );
}

function renderShell(args: AppShellProps) {
  return (
    <>
      <Frame data-testid="frame">
        <AppShell {...args} />
      </Frame>
      {renderReference(args, false)}
      {renderReference(args, true)}
    </>
  );
}

// The shell with its active page held in state, as the App holds it: a link
// in the Sidebar changes the page.
function NavigatingShell(args: AppShellProps) {
  const [active, setActive] = useState<PageId>(args.active);
  return (
    <Frame data-testid="frame">
      <AppShell
        {...args}
        active={active}
        onNavigate={(page) => {
          setActive(page);
        }}
      />
    </Frame>
  );
}

// The shell whose stored choice changes after it mounted: a button in the
// page stores the Rail.
function RestoringShell(args: AppShellProps) {
  const [stored, setStored] = useState(args.sidebarCompact);
  return (
    <Frame data-testid="frame">
      <AppShell {...args} sidebarCompact={stored}>
        {args.children}
        <button
          type="button"
          onClick={() => {
            setStored(true);
          }}
        >
          {STORE_THE_RAIL}
        </button>
      </AppShell>
    </Frame>
  );
}

function theFrame(canvasElement: HTMLElement): HTMLElement {
  return within(canvasElement).getByTestId('frame');
}

// The shell: the one element AppShell renders.
function theShell(canvasElement: HTMLElement): HTMLElement {
  const shell = theFrame(canvasElement).firstElementChild;
  if (!(shell instanceof HTMLElement)) {
    throw new Error('nothing rendered');
  }
  return shell;
}

function theNav(canvasElement: HTMLElement): HTMLElement {
  return within(theFrame(canvasElement)).getByRole('navigation', {
    name: NAME,
  });
}

// The layer the Sidebar lies in, over the content: the element around it,
// which carries the shadow (AppShell.dc.html).
function theOverlay(canvasElement: HTMLElement): HTMLElement {
  const overlay = theNav(canvasElement).parentElement;
  if (overlay === null) {
    throw new Error('no layer around the Sidebar');
  }
  return overlay;
}

function theMain(canvasElement: HTMLElement): HTMLElement {
  return within(theFrame(canvasElement)).getByRole('main');
}

function theContent(canvasElement: HTMLElement): HTMLElement {
  return within(theFrame(canvasElement)).getByTestId('content');
}

function theToggle(canvasElement: HTMLElement, compact: boolean): HTMLElement {
  return within(theNav(canvasElement)).getByRole('button', {
    name: compact ? EXPAND : COLLAPSE,
  });
}

function box(element: Element): DOMRect {
  return element.getBoundingClientRect();
}

// The main column's visible area: inside its border, without a scrollbar.
function visibleArea(main: HTMLElement): {
  left: number;
  right: number;
  bottom: number;
} {
  const left = box(main).left + main.clientLeft;
  const top = box(main).top + main.clientTop;
  return {
    left,
    right: left + main.clientWidth,
    bottom: top + main.clientHeight,
  };
}

// What Chromium computes as the box-shadow of a probe element for a CSS
// value, so a written-out shadow can be compared with what an element
// computes.
function readComputedShadow(css: string): string {
  const probe = document.createElement('div');
  probe.style.boxShadow = css;
  if (probe.style.boxShadow === '') {
    throw new Error(`not a CSS shadow: ${css}`);
  }
  document.body.append(probe);
  try {
    return getComputedStyle(probe).boxShadow;
  } finally {
    probe.remove();
  }
}

function nextFrame(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => {
      resolve();
    });
  });
}

// Lets a resize, a click or a prop change reach the screen: React renders,
// two frames pass, and every transition jumps to its end.
async function settle(): Promise<void> {
  await new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
  await nextFrame();
  await nextFrame();
  for (const animation of document.getAnimations()) {
    animation.finish();
  }
}

async function resizeTo(size: Size): Promise<void> {
  await setViewport(size.width, size.height);
  await settle();
}

async function press(
  canvasElement: HTMLElement,
  compact: boolean,
): Promise<void> {
  await userEvent.click(theToggle(canvasElement, compact));
  await settle();
}

// The Sidebar in one form: its toggle names the other; the Sidebar and the
// layer it lies in are the form's width and the shell's full height at its
// left edge, with --shadow-lg when expanded and none on the Rail. Whatever
// the form, the main column starts after the 64 px Rail and reaches the
// shell's right edge.
async function expectForm(
  canvasElement: HTMLElement,
  compact: boolean,
): Promise<void> {
  const form = compact ? 'the Rail' : 'expanded';
  const nav = theNav(canvasElement);
  await expect(
    within(nav).queryByRole('button', { name: compact ? EXPAND : COLLAPSE }),
    `${form}: the toggle`,
  ).not.toBeNull();
  const width = compact ? RAIL_WIDTH : SIDEBAR_WIDTH;
  const shell = box(theShell(canvasElement));
  const overlay = theOverlay(canvasElement);
  for (const element of [nav, overlay]) {
    const edges = box(element);
    await expect(edges.width, `${form}: width`).toBeCloseTo(width, 1);
    await expect(edges.left, `${form}: left`).toBeCloseTo(shell.left, 1);
    await expect(edges.top, `${form}: top`).toBeCloseTo(shell.top, 1);
    await expect(edges.bottom, `${form}: bottom`).toBeCloseTo(shell.bottom, 1);
  }
  await expect(getComputedStyle(overlay).boxShadow, `${form}: shadow`).toBe(
    compact ? 'none' : readComputedShadow(SHADOW_LG),
  );
  const main = box(theMain(canvasElement));
  await expect(
    main.left - shell.left,
    'the main column after the Rail',
  ).toBeCloseTo(RAIL_WIDTH, 1);
  await expect(main.right, 'the main column to the right edge').toBeCloseTo(
    shell.right,
    1,
  );
}

// The Sidebar is the one AppShell.dc.html renders for the shell's active
// page, version and uncategorised count, in this form.
async function expectSidebarProps(
  canvasElement: HTMLElement,
  compact: boolean,
): Promise<void> {
  const reference = within(canvasElement).getByTestId(
    `reference-${compact ? 'rail' : 'expanded'}`,
  ).firstElementChild;
  await expect(
    reference !== null &&
      stripIds(theNav(canvasElement).outerHTML) ===
        stripIds(reference.outerHTML),
    'the Sidebar for these props',
  ).toBe(true);
}

// The shell is this many pixels high.
async function expectHeight(
  canvasElement: HTMLElement,
  height: number,
): Promise<void> {
  await expect(box(theShell(canvasElement)).height, 'height').toBeCloseTo(
    height,
    1,
  );
}

// CSS's ease, cubic-bezier(0.25, 0.1, 0.25, 1): how far a value has moved at
// a share of the time.
function ease(time: number): number {
  const curve = (t: number, p1: number, p2: number): number =>
    3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t ** 2 * p2 + t ** 3;
  let low = 0;
  let high = 1;
  for (let step = 0; step < 50; step += 1) {
    const middle = (low + high) / 2;
    if (curve(middle, 0.25, 0.25) < time) {
      low = middle;
    } else {
      high = middle;
    }
  }
  return curve((low + high) / 2, 0.1, 1);
}

function findTransition(
  element: Element,
  property: string,
): CSSTransition | undefined {
  return element
    .getAnimations()
    .find(
      (animation): animation is CSSTransition =>
        animation instanceof CSSTransition &&
        animation.transitionProperty === property,
    );
}

// After a press on the toggle the layer's width and shadow move over 180 ms;
// halfway through the time the width stands where ease puts it.
async function expectFormMoves(
  canvasElement: HTMLElement,
  compact: boolean,
): Promise<void> {
  const overlay = theOverlay(canvasElement);
  const from = compact ? RAIL_WIDTH : SIDEBAR_WIDTH;
  const to = compact ? SIDEBAR_WIDTH : RAIL_WIDTH;
  await userEvent.click(theToggle(canvasElement, compact));
  await nextFrame();
  const shadow = findTransition(overlay, 'box-shadow');
  await expect(shadow, 'a shadow transition').toBeDefined();
  await expect(shadow?.effect?.getTiming().duration, 'shadow duration').toBe(
    DURATION_MS,
  );
  const moving = findTransition(overlay, 'width');
  await expect(moving, 'a width transition').toBeDefined();
  if (moving === undefined) {
    return;
  }
  await expect(moving.effect?.getTiming().duration, 'width duration').toBe(
    DURATION_MS,
  );
  moving.pause();
  moving.currentTime = DURATION_MS / 2;
  await expect(box(overlay).width, 'halfway').toBeCloseTo(
    from + (to - from) * ease(0.5),
    0,
  );
  await settle();
  await expectForm(canvasElement, !compact);
}

const meta = {
  title: 'Layouts/AppShell',
  component: AppShell,
  parameters: { layout: 'fullscreen' },
  beforeEach: viewport(PREVIEW),
  render: (args) => renderShell(args),
  args: {
    active: 'dashboard',
    uncategorised: UNCATEGORISED,
    version: VERSION,
    onNavigate: fn(),
    onSidebarCompactChange: fn(),
    children: SHORT_CONTENT,
  },
} satisfies Meta<typeof AppShell>;

export default meta;

type Story = StoryObj<typeof meta>;

// AppShell.dc.html's preview, wider than 1200 px without a choice: the
// Sidebar expanded with the shell's page, version and count, over the 64 px
// Rail's slot, with the shadow; the page in the main column. A link reports
// its page.
export const Expanded: Story = {
  args: { active: 'import' },
  play: async ({ args, canvasElement }) => {
    await expect(NO_MISSING_PROP).toBe(true);
    await expect(NO_UNLISTED_PROP).toBe(true);
    await expect(ONLY_LISTED_OPTIONAL).toBe(true);
    await expect(ACTIVE_IS_A_PAGE_ID).toBe(true);
    await expect(UNCATEGORISED_IS_A_NUMBER).toBe(true);
    await expect(ON_NAVIGATE_TAKES_A_PAGE_AND_AN_ACCOUNT).toBe(true);
    await expect(HEIGHT_IS_A_STRING).toBe(true);
    await expect(CHILDREN_ARE_A_NODE).toBe(true);
    await expect(VERSION_IS_A_STRING).toBe(true);
    await expect(SIDEBAR_COMPACT_IS_A_BOOLEAN).toBe(true);
    await expect(ON_CHANGE_TAKES_THE_FORM).toBe(true);

    await expectForm(canvasElement, false);
    await expectSidebarProps(canvasElement, false);
    await expect(
      theMain(canvasElement).contains(theContent(canvasElement)),
      'the page in the main column',
    ).toBe(true);
    await expect(args.onNavigate).not.toHaveBeenCalled();
    await userEvent.click(
      within(theNav(canvasElement)).getByRole('button', { name: 'Accounts' }),
    );
    await expect(args.onNavigate).toHaveBeenCalledTimes(1);
    await expect(args.onNavigate).toHaveBeenCalledWith('accounts');
    await expect(args.onSidebarCompactChange).not.toHaveBeenCalled();
  },
};

// A window exactly 1200 px wide is not narrower: expanded.
export const AtTheBreakpoint: Story = {
  beforeEach: viewport(AT_BREAKPOINT),
  play: async ({ canvasElement }) => {
    await expectForm(canvasElement, false);
  },
};

// Narrower than 1200 px without a choice: the Rail, with the shell's page,
// version and count, and no shadow.
export const BelowTheBreakpoint: Story = {
  args: { active: 'settings', uncategorised: 0 },
  beforeEach: viewport(BELOW_BREAKPOINT),
  play: async ({ args, canvasElement }) => {
    await expectForm(canvasElement, true);
    await expectSidebarProps(canvasElement, true);
    await expect(args.onSidebarCompactChange).not.toHaveBeenCalled();
  },
};

// Without a choice the form follows the window across 1200 px, and nothing is
// reported.
export const ResizeAcrossTheBreakpoint: Story = {
  play: async ({ args, canvasElement }) => {
    await expectForm(canvasElement, false);
    await resizeTo(BELOW_BREAKPOINT);
    await expectForm(canvasElement, true);
    await resizeTo(AT_BREAKPOINT);
    await expectForm(canvasElement, false);
    await resizeTo(NARROW);
    await expectForm(canvasElement, true);
    await expect(args.onSidebarCompactChange).not.toHaveBeenCalled();
  },
};

// A stored Rail on a wide window stays the Rail across resizes.
export const StoredRailOnWide: Story = {
  args: { sidebarCompact: true },
  play: async ({ args, canvasElement }) => {
    await expectForm(canvasElement, true);
    await resizeTo(NARROW);
    await expectForm(canvasElement, true);
    await resizeTo(PREVIEW);
    await expectForm(canvasElement, true);
    await expect(args.onSidebarCompactChange).not.toHaveBeenCalled();
  },
};

// A stored expanded Sidebar on a narrow window stays expanded across
// resizes.
export const StoredExpandedOnNarrow: Story = {
  args: { sidebarCompact: false },
  beforeEach: viewport(NARROW),
  play: async ({ args, canvasElement }) => {
    await expectForm(canvasElement, false);
    await resizeTo(PREVIEW);
    await expectForm(canvasElement, false);
    await resizeTo(NARROW);
    await expectForm(canvasElement, false);
    await expect(args.onSidebarCompactChange).not.toHaveBeenCalled();
  },
};

// On a wide window the toggle makes the Rail the choice and reports it; the
// Rail holds across resizes. Pressed again it makes the expanded Sidebar the
// choice, which holds on a narrow window.
export const ToggleOnWide: Story = {
  play: async ({ args, canvasElement }) => {
    await press(canvasElement, false);
    await expectForm(canvasElement, true);
    await expect(args.onSidebarCompactChange).toHaveBeenCalledTimes(1);
    await expect(args.onSidebarCompactChange).toHaveBeenLastCalledWith(true);
    await resizeTo(NARROW);
    await expectForm(canvasElement, true);
    await resizeTo(PREVIEW);
    await expectForm(canvasElement, true);

    await press(canvasElement, true);
    await expectForm(canvasElement, false);
    await expect(args.onSidebarCompactChange).toHaveBeenCalledTimes(2);
    await expect(args.onSidebarCompactChange).toHaveBeenLastCalledWith(false);
    await resizeTo(NARROW);
    await expectForm(canvasElement, false);
    await expect(args.onNavigate).not.toHaveBeenCalled();
  },
};

// On a narrow window the toggle makes the expanded Sidebar the choice and
// reports it; it holds across resizes.
export const ToggleOnNarrow: Story = {
  beforeEach: viewport(NARROW),
  play: async ({ args, canvasElement }) => {
    await press(canvasElement, true);
    await expectForm(canvasElement, false);
    await expect(args.onSidebarCompactChange).toHaveBeenCalledTimes(1);
    await expect(args.onSidebarCompactChange).toHaveBeenLastCalledWith(false);
    await resizeTo(PREVIEW);
    await expectForm(canvasElement, false);
    await resizeTo(NARROW);
    await expectForm(canvasElement, false);
  },
};

// The choice is read once, when the shell mounts: a stored choice that
// changes later does not move the Sidebar.
export const LaterChoiceDoesNotMove: Story = {
  args: { sidebarCompact: false },
  beforeEach: viewport(NARROW),
  render: (args) => <RestoringShell {...args} />,
  play: async ({ args, canvasElement }) => {
    await expectForm(canvasElement, false);
    await userEvent.click(
      within(theMain(canvasElement)).getByRole('button', {
        name: STORE_THE_RAIL,
      }),
    );
    await settle();
    await expectForm(canvasElement, false);
    await expect(args.onSidebarCompactChange).not.toHaveBeenCalled();
  },
};

// Mounted without a choice, the shell stays without one when a choice is
// stored later: it keeps following the window.
export const LaterChoiceWithoutSeed: Story = {
  render: (args) => <RestoringShell {...args} />,
  play: async ({ canvasElement }) => {
    await expectForm(canvasElement, false);
    await userEvent.click(
      within(theMain(canvasElement)).getByRole('button', {
        name: STORE_THE_RAIL,
      }),
    );
    await settle();
    await expectForm(canvasElement, false);
    await resizeTo(NARROW);
    await expectForm(canvasElement, true);
    await resizeTo(PREVIEW);
    await expectForm(canvasElement, false);
  },
};

// The expanded Sidebar lies over the page, even over its stacked content, and
// casts the shadow; collapsing it leaves the page where it was.
export const OverlaysTheContent: Story = {
  play: async ({ canvasElement }) => {
    await expectForm(canvasElement, false);
    const overlay = box(theOverlay(canvasElement));
    const content = box(theContent(canvasElement));
    await expect(content.left < overlay.right, 'the page under it').toBe(true);
    const hit = document.elementFromPoint(
      (content.left + overlay.right) / 2,
      content.top + PAD_TOP / 2,
    );
    await expect(
      hit !== null && theNav(canvasElement).contains(hit),
      'the Sidebar on top',
    ).toBe(true);
    const main = box(theMain(canvasElement));
    await press(canvasElement, false);
    await expectForm(canvasElement, true);
    await expect(box(theMain(canvasElement)).left, 'main column').toBeCloseTo(
      main.left,
      1,
    );
    await expect(box(theContent(canvasElement)).left, 'the page').toBeCloseTo(
      content.left,
      1,
    );
  },
};

// Collapsing moves the width from 208 to 64 px and the shadow away, over
// 180 ms.
export const Collapsing: Story = {
  play: async ({ canvasElement }) => {
    await expectFormMoves(canvasElement, false);
  },
};

// Expanding moves them back.
export const Expanding: Story = {
  beforeEach: viewport(NARROW),
  play: async ({ canvasElement }) => {
    await expectFormMoves(canvasElement, true);
  },
};

// A tall page scrolls inside the main column: the shell keeps the window's
// height and the Sidebar stays where it is.
export const MainColumnScrolls: Story = {
  args: { children: TALL_CONTENT },
  play: async ({ canvasElement }) => {
    const main = theMain(canvasElement);
    const content = box(theContent(canvasElement));
    const nav = box(theNav(canvasElement));
    await expectHeight(canvasElement, PREVIEW.height);
    main.scrollTop = SCROLLED;
    await settle();
    await expect(main.scrollTop, 'scrolled').toBe(SCROLLED);
    await expect(
      content.top - box(theContent(canvasElement)).top,
      'the page moved up',
    ).toBeCloseTo(SCROLLED, 1);
    await expect(box(theNav(canvasElement)).top, 'the Sidebar stays').toBe(
      nav.top,
    );
    await expectHeight(canvasElement, PREVIEW.height);
  },
};

// A change of the active page scrolls the main column back to the top; a
// press on the toggle, which keeps the page, does not.
export const ScrollResetsOnNavigation: Story = {
  args: { children: TALL_CONTENT },
  render: (args) => <NavigatingShell {...args} />,
  play: async ({ canvasElement }) => {
    const main = theMain(canvasElement);
    main.scrollTop = SCROLLED;
    await settle();
    await expect(main.scrollTop, 'scrolled').toBe(SCROLLED);
    await press(canvasElement, false);
    await expect(main.scrollTop, 'kept on a toggle').toBe(SCROLLED);
    const accounts = within(theNav(canvasElement)).getByRole('button', {
      name: 'Accounts',
    });
    await userEvent.click(accounts);
    await settle();
    await expect(accounts, 'Accounts active').toHaveAttribute(
      'aria-current',
      'page',
    );
    await expect(main.scrollTop, 'back at the top').toBe(0);
  },
};

// The main column does not anchor its scroll: when the page above the view
// grows, the view stays at the same offset.
export const NoScrollAnchoring: Story = {
  args: { children: TALL_CONTENT },
  play: async ({ canvasElement }) => {
    const main = theMain(canvasElement);
    main.scrollTop = ANCHORED;
    await settle();
    await expect(main.scrollTop, 'scrolled').toBe(ANCHORED);
    within(theMain(canvasElement)).getByTestId('above').style.height =
      `${String(ABOVE_GROWN)}px`;
    await settle();
    await expect(main.scrollTop, 'not anchored').toBe(ANCHORED);
  },
};

// On a wide window the content column is 1320 px wide, centred in the main
// column, the page 24 px in from its sides and its top.
export const ContentColumnWide: Story = {
  play: async ({ canvasElement }) => {
    const area = visibleArea(theMain(canvasElement));
    const content = box(theContent(canvasElement));
    await expect(area.right - area.left, 'room to spare').toBeGreaterThan(
      CONTENT_MAX_WIDTH,
    );
    await expect(content.width, 'capped').toBeCloseTo(
      CONTENT_MAX_WIDTH - 2 * PAD_X,
      1,
    );
    await expect(content.left - area.left, 'centred').toBeCloseTo(
      area.right - content.right,
      1,
    );
    await expect(
      content.top - box(theMain(canvasElement)).top,
      'top padding',
    ).toBeCloseTo(PAD_TOP, 1);
  },
};

// On a narrow window the column fills the main column, the page 24 px in
// from each side.
export const ContentColumnNarrow: Story = {
  beforeEach: viewport(NARROW),
  play: async ({ canvasElement }) => {
    const area = visibleArea(theMain(canvasElement));
    const content = box(theContent(canvasElement));
    await expect(content.left - area.left, 'left padding').toBeCloseTo(
      PAD_X,
      1,
    );
    await expect(area.right - content.right, 'right padding').toBeCloseTo(
      PAD_X,
      1,
    );
  },
};

// Scrolled to the end, the page stops 48 px above the main column's bottom.
export const ContentBottomPadding: Story = {
  args: { children: TALL_CONTENT },
  play: async ({ canvasElement }) => {
    const main = theMain(canvasElement);
    main.scrollTop = main.scrollHeight;
    await settle();
    await expect(
      visibleArea(main).bottom - box(theContent(canvasElement)).bottom,
      'bottom padding',
    ).toBeCloseTo(PAD_BOTTOM, 1);
  },
};

// Without a height the shell is the window's height.
export const DefaultHeight: Story = {
  beforeEach: viewport(SHORT_WINDOW),
  play: async ({ canvasElement }) => {
    await expectHeight(canvasElement, SHORT_WINDOW.height);
  },
};

// An empty height is absent: the window's height.
export const EmptyHeight: Story = {
  args: { height: '' },
  beforeEach: viewport(SHORT_WINDOW),
  play: async ({ canvasElement }) => {
    await expectHeight(canvasElement, SHORT_WINDOW.height);
  },
};

// A given height sets the shell's height.
export const GivenHeight: Story = {
  args: { height: `${String(GIVEN_HEIGHT)}px` },
  play: async ({ canvasElement }) => {
    await expectHeight(canvasElement, GIVEN_HEIGHT);
    await expectForm(canvasElement, false);
  },
};

// Never lower than 600 px; the Sidebar still spans the whole shell.
export const MinimumHeight: Story = {
  args: { height: `${String(BELOW_MIN_HEIGHT)}px` },
  play: async ({ canvasElement }) => {
    await expectHeight(canvasElement, MIN_HEIGHT);
    await expectForm(canvasElement, false);
  },
};

// The shell lays its own page ground and body font, whatever is around it.
export const GroundAndFont: Story = {
  play: async ({ canvasElement }) => {
    const style = getComputedStyle(theShell(canvasElement));
    await expect(style.backgroundColor, 'ground').toBe(
      readComputedColour(GROUND),
    );
    await expect(readFirstFamily(style), 'font').toBe(BODY_FAMILY);
  },
};

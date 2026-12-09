import { useState, type ComponentProps, type ReactNode } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import styled from 'styled-components';
import { expect, fn, userEvent, within } from 'storybook/test';
import type { PageId } from '@dashcash/contract';
import { Logo } from '../../components/Logo/Logo.tsx';
import { NavItem } from '../../components/NavItem/NavItem.tsx';
import { Icon, type IconName } from '../../primitives/Icon/Icon.tsx';
import { readComputedColour } from '../../test-support/readComputedColour/readComputedColour.ts';
import { readHoveredStyle } from '../../test-support/readHoveredStyle/readHoveredStyle.ts';
import { takeElementAt } from '../../test-support/takeElementAt/takeElementAt.ts';
import { Sidebar } from './Sidebar.tsx';

// The colours a reader sees, written out from dashcash-dark.css and
// Sidebar.dc.html, apart from the Theme. The mixes stay color-mix() strings,
// so each colour is compared through what Chromium computes for it.
// --sb-ground-sunken: the Sidebar's ground
const SUNKEN = '#16222f';
// --color-divider: the hairline on its right
const DIVIDER = 'color-mix(in srgb, #e9f1fa 16%, transparent)';
// --sb-text-faint, raised to 60 % (design log D1): the version line, the
// kicker and the resting toggle
const TEXT_FAINT = 'color-mix(in srgb, #e9f1fa 60%, transparent)';
// --sb-hover and --color-text: the toggle under the pointer
const HOVER = 'color-mix(in srgb, #e9f1fa 6%, transparent)';
const INK = '#e9f1fa';
// --color-accent: the focus ring
const ACCENT = '#749dc4';
const TRANSPARENT = 'transparent';

// SPEC section 1 and Sidebar.dc.html: 208 px expanded, the Rail 64 px, a 1 px
// hairline on the right; --space-6 (20.4 px) above and below and between the
// groups; --space-3 (10.2 px) at the sides, the Rail 10 px.
const WIDTH = 208;
const RAIL_WIDTH = 64;
const HAIRLINE = 1;
const PAD_Y = 20.4;
const PAD_X = 10.2;
const RAIL_PAD_X = 10;
const GROUP_GAP = 20.4;
// Sidebar.dc.html: the Logo at 28 px, 6 px in from the side when expanded;
// the version line 4 px below it, 11 px text tracked 0.04em, its text under
// the wordmark.
const LOGO_SIZE = 28;
const LOGO_INSET = 6;
const VERSION_GAP = 4;
const VERSION_FONT_SIZE = '11px';
const VERSION_TRACKING = '0.44px';
// Sidebar.dc.html: 2 px between the links; the kicker 11 px, tracked 0.1em,
// 12 px in, 6 px above Uncategorised; 8 px between Settings and the toggle.
const LINK_GAP = 2;
const KICKER_FONT_SIZE = '11px';
const KICKER_TRACKING = '1.1px';
const KICKER_INSET = 12;
const KICKER_GAP = 6;
const BOTTOM_GAP = 8;
// Sidebar.dc.html: the toggle 38 px high inside a 1 px border, its 16 px icon
// 12 px in when expanded, centred on the Rail.
const TOGGLE_HEIGHT = 38;
const TOGGLE_BORDER = 1;
const TOGGLE_PADDING = 12;
const TOGGLE_ICON = 16;
// Sidebar.dc.html: the width moves over 180 ms, ease.
const WIDTH_DURATION_MS = 180;
const WIDTH_DURATION = '0.18s';
const WIDTH_EASE = 'ease';

// Sidebar.dc.html's preview frame: 900 px high; the short frame is an invented
// one lower than the Sidebar's content.
const FRAME_HEIGHT = 900;
const SHORT_HEIGHT = 240;

// Invented: the App version and the uncategorised count (the prototype's 7).
const VERSION = '1.4.0';
const VERSION_TEXT = `Version ${VERSION}`;
const UNCATEGORISED = 7;
const NAME = 'Main';
const KICKER = 'To do';
const COLLAPSE = 'Collapse sidebar';
const EXPAND = 'Expand sidebar';

type Link = { page: PageId; label: string; icon: IconName };

// Sidebar.dc.html: the five page links, in order, with their icons.
const LINKS: readonly Link[] = [
  { page: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
  { page: 'accounts', label: 'Accounts', icon: 'wallet' },
  { page: 'import', label: 'Import', icon: 'upload' },
  { page: 'compare', label: 'Compare', icon: 'columns' },
  { page: 'categories', label: 'Categories', icon: 'tags' },
];
const UNCATEGORISED_LINK: Link = {
  page: 'uncategorised',
  label: 'Uncategorised',
  icon: 'inbox',
};
const SETTINGS_LINK: Link = {
  page: 'settings',
  label: 'Settings',
  icon: 'settings',
};

// The ticket's props, and no others; version and compact alone are optional.
// Typecheck fails when a prop is missing, one is added, or one changes
// between required and optional.
type SidebarProps = ComponentProps<typeof Sidebar>;
type ListedProp =
  | 'active'
  | 'version'
  | 'compact'
  | 'uncategorised'
  | 'onNavigate'
  | 'onToggleCompact';
type SidebarProp = keyof SidebarProps;
type MissingProp = Exclude<ListedProp, SidebarProp>;
type UnlistedProp = Exclude<SidebarProp, ListedProp>;
type OptionalProp = {
  [Key in SidebarProp]-?: object extends Pick<SidebarProps, Key> ? Key : never;
}[SidebarProp];
type ListedOptional = 'version' | 'compact';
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
const ACTIVE_IS_A_PAGE_ID: Exactly<SidebarProps['active'], PageId> = true;
const VERSION_IS_A_STRING: Exactly<
  NonNullable<SidebarProps['version']>,
  string
> = true;
const COMPACT_IS_A_BOOLEAN: Exactly<
  NonNullable<SidebarProps['compact']>,
  boolean
> = true;
const UNCATEGORISED_IS_A_NUMBER: Exactly<
  SidebarProps['uncategorised'],
  number
> = true;
const ON_NAVIGATE_TAKES_A_PAGE_ID: Exactly<
  SidebarProps['onNavigate'],
  (page: PageId) => void
> = true;
const ON_TOGGLE_TAKES_NOTHING: Exactly<
  SidebarProps['onToggleCompact'],
  () => void
> = true;

// The column the Sidebar fills. While its resting colours are read, it holds
// the Sidebar out of the pointer's reach: Chromium on Linux can apply :hover
// without pointer movement.
const Frame = styled.div<{ $height: number }>`
  height: ${({ $height }) => $height}px;

  &[data-resting] {
    pointer-events: none;
  }
`;

function noop(): void {
  // A reference item is never clicked.
}

function isCompact(args: SidebarProps): boolean {
  return args.compact === true;
}

// The links the Sidebar shows for these props, in order: the five, then
// Uncategorised while the count is above 0, then Settings.
function shownLinks(args: SidebarProps): Link[] {
  return [
    ...LINKS,
    ...(args.uncategorised > 0 ? [UNCATEGORISED_LINK] : []),
    SETTINGS_LINK,
  ];
}

// The NavItems Sidebar.dc.html renders for these props, the Logo and the
// toggle's icon; never shown.
function renderReferences(args: SidebarProps): ReactNode {
  const compact = isCompact(args);
  return (
    <>
      <div hidden data-testid="reference-links">
        {shownLinks(args).map((link) => (
          <NavItem
            key={link.page}
            icon={link.icon}
            label={link.label}
            active={args.active === link.page}
            compact={compact}
            onClick={noop}
            {...(link.page === 'uncategorised'
              ? { badge: args.uncategorised, badgeTone: 'warning' as const }
              : {})}
          />
        ))}
      </div>
      <div hidden data-testid="reference-logo">
        <Logo variant={compact ? 'mark' : 'full'} size={LOGO_SIZE} />
      </div>
      <div hidden data-testid="reference-toggle-icon">
        <Icon
          glyph={compact ? 'chevronRight' : 'chevronLeft'}
          size={TOGGLE_ICON}
        />
      </div>
    </>
  );
}

function renderSidebar(args: SidebarProps, height = FRAME_HEIGHT) {
  return (
    <>
      <Frame data-testid="frame" data-resting="" $height={height}>
        <Sidebar {...args} />
      </Frame>
      {renderReferences(args)}
    </>
  );
}

// The Sidebar with its form held in state, as AppShell will hold it: the
// toggle reports and flips the form.
function TogglingSidebar(args: SidebarProps) {
  const [compact, setCompact] = useState(isCompact(args));
  return (
    <Frame data-testid="frame" $height={FRAME_HEIGHT}>
      <Sidebar
        {...args}
        compact={compact}
        onToggleCompact={() => {
          args.onToggleCompact();
          setCompact((shown) => !shown);
        }}
      />
    </Frame>
  );
}

function theFrame(canvasElement: HTMLElement): HTMLElement {
  return within(canvasElement).getByTestId('frame');
}

function theNav(canvasElement: HTMLElement): HTMLElement {
  return within(theFrame(canvasElement)).getByRole('navigation', {
    name: NAME,
  });
}

// Every button of the Sidebar in document order: the links, then the toggle.
function theButtons(canvasElement: HTMLElement): HTMLElement[] {
  return within(theNav(canvasElement)).getAllByRole('button');
}

function theToggle(canvasElement: HTMLElement, compact: boolean): HTMLElement {
  return within(theNav(canvasElement)).getByRole('button', {
    name: compact ? EXPAND : COLLAPSE,
  });
}

function theIcon(element: Element): SVGElement {
  const icon = element.querySelector('svg');
  if (icon === null) {
    throw new Error('no icon');
  }
  return icon;
}

// The Logo's mark: the one image named after the app.
function theMark(canvasElement: HTMLElement): Element {
  return within(theNav(canvasElement)).getByLabelText('DashCash');
}

function box(element: Element): DOMRect {
  return element.getBoundingClientRect();
}

// Where the first glyph of an element's text starts.
function textLeft(element: Element): number {
  const glyphs = document.createRange();
  glyphs.selectNodeContents(element);
  return glyphs.getBoundingClientRect().left;
}

// The left and right edge of the Sidebar's content: inside its side padding,
// and the hairline on the right.
function contentEdges(
  canvasElement: HTMLElement,
  compact: boolean,
): { left: number; right: number } {
  const nav = box(theNav(canvasElement));
  const pad = compact ? RAIL_PAD_X : PAD_X;
  return { left: nav.left + pad, right: nav.right - HAIRLINE - pad };
}

// The markup of a Logo, without the clip path's id, which useId makes unique.
function withoutIds(html: string): string {
  return html.replace(/id="[^"]*"/g, '').replace(/url\(#[^)]*\)/g, '');
}

// Lets the pointer reach the Sidebar again.
function release(canvasElement: HTMLElement): void {
  theFrame(canvasElement).removeAttribute('data-resting');
}

// The nav: labelled "Main", as wide as its form and as high as its frame, on
// the sunken ground with a 1 px divider hairline on the right only; the width
// moves over 180 ms, ease.
async function expectNav(
  canvasElement: HTMLElement,
  compact: boolean,
): Promise<void> {
  const nav = theNav(canvasElement);
  await expect(nav.tagName, 'a nav').toBe('NAV');
  await expect(box(nav).width, 'width').toBeCloseTo(
    compact ? RAIL_WIDTH : WIDTH,
    1,
  );
  await expect(box(nav).height, 'height').toBeCloseTo(
    box(theFrame(canvasElement)).height,
    1,
  );
  const style = getComputedStyle(nav);
  await expect(style.backgroundColor, 'ground').toBe(
    readComputedColour(SUNKEN),
  );
  await expect(style.borderRightWidth, 'hairline width').toBe(
    `${String(HAIRLINE)}px`,
  );
  await expect(style.borderRightStyle, 'hairline style').toBe('solid');
  await expect(style.borderRightColor, 'hairline colour').toBe(
    readComputedColour(DIVIDER),
  );
  for (const side of ['Top', 'Bottom', 'Left'] as const) {
    await expect(style[`border${side}Width`], `no ${side} border`).toBe('0px');
  }
  await expect(style.transitionProperty, 'width transition').toBe('width');
  await expect(style.transitionDuration, 'width duration').toBe(WIDTH_DURATION);
  await expect(style.transitionTimingFunction, 'width ease').toBe(WIDTH_EASE);
}

// The Logo at 28 px, PAD_Y below the top: the full Logo 6 px in from the
// content's left, or the mark alone centred on the Rail.
async function expectLogo(
  canvasElement: HTMLElement,
  compact: boolean,
): Promise<void> {
  const mark = theMark(canvasElement);
  const logo = mark.parentElement;
  const reference =
    within(canvasElement).getByTestId('reference-logo').firstElementChild;
  await expect(
    logo !== null &&
      reference !== null &&
      withoutIds(logo.outerHTML) === withoutIds(reference.outerHTML),
    compact ? 'the mark' : 'the full Logo',
  ).toBe(true);
  const nav = box(theNav(canvasElement));
  const edges = contentEdges(canvasElement, compact);
  await expect(box(mark).top - nav.top, 'logo top').toBeCloseTo(PAD_Y, 1);
  await expect(box(mark).width, 'mark size').toBeCloseTo(LOGO_SIZE, 1);
  if (compact) {
    await expect(
      within(theNav(canvasElement)).queryByText('DashCash'),
      'no wordmark',
    ).toBeNull();
    await expect(
      (box(mark).left + box(mark).right) / 2,
      'mark centred',
    ).toBeCloseTo((edges.left + edges.right) / 2, 1);
    return;
  }
  await expect(box(mark).left - edges.left, 'logo left').toBeCloseTo(
    LOGO_INSET,
    1,
  );
}

// The version line, 4 px under the Logo, its text starting where the
// wordmark's does: 11 px tabular figures tracked 0.04em, in the faint text.
async function expectVersion(canvasElement: HTMLElement): Promise<Element> {
  const nav = theNav(canvasElement);
  const line = within(nav).getByText(VERSION_TEXT);
  await expect(line.textContent, 'the version line').toBe(VERSION_TEXT);
  await expect(
    box(line).top - box(theMark(canvasElement)).bottom,
    'gap',
  ).toBeCloseTo(VERSION_GAP, 1);
  await expect(textLeft(line), 'under the wordmark').toBeCloseTo(
    textLeft(within(nav).getByText('DashCash')),
    1,
  );
  const style = getComputedStyle(line);
  await expect(style.fontSize, 'version size').toBe(VERSION_FONT_SIZE);
  await expect(style.letterSpacing, 'version tracking').toBe(VERSION_TRACKING);
  await expect(style.fontVariantNumeric, 'version figures').toBe(
    'tabular-nums',
  );
  await expect(style.color, 'version colour').toBe(
    readComputedColour(TEXT_FAINT),
  );
  return line;
}

// No version line: nothing names a version, and the links start one group gap
// under the Logo.
async function expectNoVersion(
  canvasElement: HTMLElement,
  compact: boolean,
): Promise<void> {
  const nav = theNav(canvasElement);
  await expect(within(nav).queryByText(/Version/), 'no version').toBeNull();
  await expect(
    box(takeElementAt(theButtons(canvasElement), 0)).top -
      box(theMark(canvasElement)).bottom,
    'links under the Logo',
  ).toBeCloseTo(GROUP_GAP, 1);
  await expectLogo(canvasElement, compact);
}

// The links are Sidebar.dc.html's NavItems for these props, in order, then
// the toggle; exactly the active one is the current page.
async function expectLinks(
  canvasElement: HTMLElement,
  args: SidebarProps,
): Promise<HTMLElement[]> {
  const links = shownLinks(args);
  const buttons = theButtons(canvasElement);
  await expect(buttons, 'the links and the toggle').toHaveLength(
    links.length + 1,
  );
  const references = [
    ...within(canvasElement).getByTestId('reference-links').children,
  ];
  for (const [index, link] of links.entries()) {
    await expect(
      takeElementAt(buttons, index).outerHTML === references[index]?.outerHTML,
      `the ${link.label} NavItem`,
    ).toBe(true);
  }
  const current = buttons.filter(
    (button) => button.getAttribute('aria-current') === 'page',
  );
  await expect(current, 'one current page').toHaveLength(1);
  await expect(
    current[0] ===
      buttons[links.findIndex((link) => link.page === args.active)],
    'the active link',
  ).toBe(true);
  return buttons.slice(0, links.length);
}

// The five links fill the content's width, 2 px apart, one group gap under
// what is above them.
async function expectPageLinks(
  canvasElement: HTMLElement,
  compact: boolean,
  above: Element,
): Promise<void> {
  const buttons = theButtons(canvasElement);
  const edges = contentEdges(canvasElement, compact);
  await expect(
    box(takeElementAt(buttons, 0)).top - box(above).bottom,
    'group gap',
  ).toBeCloseTo(GROUP_GAP, 1);
  for (const [index] of LINKS.entries()) {
    const link = box(takeElementAt(buttons, index));
    await expect(link.left, 'link left').toBeCloseTo(edges.left, 1);
    await expect(link.right, 'link right').toBeCloseTo(edges.right, 1);
    if (index > 0) {
      await expect(
        link.top - box(takeElementAt(buttons, index - 1)).bottom,
        'link gap',
      ).toBeCloseTo(LINK_GAP, 1);
    }
  }
}

// Expanded, the "To do" group: its kicker in faint 11 px capitals tracked
// 0.1em, 12 px in, one group gap under the links; Uncategorised 6 px under it.
async function expectToDoGroup(canvasElement: HTMLElement): Promise<void> {
  const nav = theNav(canvasElement);
  const buttons = theButtons(canvasElement);
  const kicker = within(nav).getByText(KICKER);
  const uncategorised = takeElementAt(buttons, LINKS.length);
  await expect(kicker.innerText, 'in capitals').toBe(KICKER.toUpperCase());
  const style = getComputedStyle(kicker);
  await expect(style.fontSize, 'kicker size').toBe(KICKER_FONT_SIZE);
  await expect(style.letterSpacing, 'kicker tracking').toBe(KICKER_TRACKING);
  await expect(style.color, 'kicker colour').toBe(
    readComputedColour(TEXT_FAINT),
  );
  await expect(
    textLeft(kicker) - contentEdges(canvasElement, false).left,
    'kicker inset',
  ).toBeCloseTo(KICKER_INSET, 1);
  await expect(
    box(kicker).top - box(takeElementAt(buttons, LINKS.length - 1)).bottom,
    'kicker gap',
  ).toBeCloseTo(GROUP_GAP, 1);
  await expect(
    box(uncategorised).top - box(kicker).bottom,
    'Uncategorised under the kicker',
  ).toBeCloseTo(KICKER_GAP, 1);
}

// On the Rail the kicker is hidden: Uncategorised one group gap under the
// links.
async function expectRailToDoGroup(canvasElement: HTMLElement): Promise<void> {
  const buttons = theButtons(canvasElement);
  await expect(
    within(theNav(canvasElement)).queryByText(KICKER),
    'no kicker',
  ).toBeNull();
  await expect(
    box(takeElementAt(buttons, LINKS.length)).top -
      box(takeElementAt(buttons, LINKS.length - 1)).bottom,
    'Uncategorised gap',
  ).toBeCloseTo(GROUP_GAP, 1);
}

// No "To do" group: no kicker and no Uncategorised.
async function expectNoToDoGroup(canvasElement: HTMLElement): Promise<void> {
  const nav = theNav(canvasElement);
  await expect(within(nav).queryByText(KICKER), 'no kicker').toBeNull();
  await expect(
    within(nav).queryByRole('button', { name: /Uncategorised/ }),
    'no Uncategorised',
  ).toBeNull();
}

// Settings then the toggle at the bottom: the toggle PAD_Y above the bottom,
// Settings 8 px above it, both the content's width.
async function expectBottom(
  canvasElement: HTMLElement,
  compact: boolean,
): Promise<void> {
  const buttons = theButtons(canvasElement);
  const toggle = theToggle(canvasElement, compact);
  const settings = takeElementAt(buttons, buttons.length - 2);
  const edges = contentEdges(canvasElement, compact);
  await expect(buttons[buttons.length - 1] === toggle, 'toggle last').toBe(
    true,
  );
  await expect(
    box(theNav(canvasElement)).bottom - box(toggle).bottom,
    'toggle at the bottom',
  ).toBeCloseTo(PAD_Y, 1);
  await expect(
    box(toggle).top - box(settings).bottom,
    'Settings above the toggle',
  ).toBeCloseTo(BOTTOM_GAP, 1);
  for (const element of [settings, toggle]) {
    await expect(box(element).left, 'left').toBeCloseTo(edges.left, 1);
    await expect(box(element).right, 'right').toBeCloseTo(edges.right, 1);
  }
}

// The toggle: named and titled for what it does, its 16 px chevron 12 px in
// when expanded and centred on the Rail, 38 px high.
async function expectToggle(
  canvasElement: HTMLElement,
  compact: boolean,
): Promise<void> {
  const label = compact ? EXPAND : COLLAPSE;
  const toggle = theToggle(canvasElement, compact);
  await expect(toggle, 'tooltip').toHaveAttribute('title', label);
  await expect(toggle.textContent, 'icon only').toBe('');
  const reference = within(canvasElement).getByTestId(
    'reference-toggle-icon',
  ).firstElementChild;
  await expect(
    theIcon(toggle).outerHTML === reference?.outerHTML,
    compact ? 'chevronRight' : 'chevronLeft',
  ).toBe(true);
  const frame = box(toggle);
  const icon = box(theIcon(toggle));
  await expect(frame.height, 'toggle height').toBeCloseTo(TOGGLE_HEIGHT, 1);
  await expect((icon.top + icon.bottom) / 2, 'icon middle').toBeCloseTo(
    (frame.top + frame.bottom) / 2,
    1,
  );
  if (compact) {
    await expect((icon.left + icon.right) / 2, 'icon centred').toBeCloseTo(
      (frame.left + frame.right) / 2,
      1,
    );
    return;
  }
  await expect(icon.left - frame.left, 'icon left').toBeCloseTo(
    TOGGLE_BORDER + TOGGLE_PADDING,
    1,
  );
}

// The toggle at rest: no fill inside a 1 px transparent border, the faint
// text colour on its icon, the pointer cursor. Read inside the resting frame.
async function expectRestingToggle(
  canvasElement: HTMLElement,
  compact: boolean,
): Promise<void> {
  const toggle = theToggle(canvasElement, compact);
  await expect(
    theFrame(canvasElement).hasAttribute('data-resting'),
    'held at rest',
  ).toBe(true);
  await expect(toggle.matches(':hover'), 'hovered').toBe(false);
  const style = getComputedStyle(toggle);
  await expect(style.backgroundColor, 'toggle fill').toBe(
    readComputedColour(TRANSPARENT),
  );
  for (const side of ['Top', 'Right', 'Bottom', 'Left'] as const) {
    await expect(style[`border${side}Width`], `${side} border`).toBe(
      `${String(TOGGLE_BORDER)}px`,
    );
    await expect(style[`border${side}Style`], `${side} style`).toBe('solid');
    await expect(style[`border${side}Color`], `${side} colour`).toBe(
      readComputedColour(TRANSPARENT),
    );
  }
  await expect(getComputedStyle(theIcon(toggle)).color, 'toggle ink').toBe(
    readComputedColour(TEXT_FAINT),
  );
  await expect(style.cursor, 'cursor').toBe('pointer');
}

// The whole Sidebar for the story's props.
async function expectSidebar(
  canvasElement: HTMLElement,
  args: SidebarProps,
): Promise<void> {
  const compact = isCompact(args);
  await expectNav(canvasElement, compact);
  await expectRestingToggle(canvasElement, compact);
  release(canvasElement);
  await expectLogo(canvasElement, compact);
  await expectLinks(canvasElement, args);
  await expectToggle(canvasElement, compact);
  await expectBottom(canvasElement, compact);
}

// A keyboard focus on the toggle shows the 2 px accent ring, offset 2 (SPEC,
// Focus/hover).
async function expectFocusRing(element: HTMLElement): Promise<void> {
  await expect(element.matches(':focus-visible'), 'focus-visible').toBe(true);
  const style = getComputedStyle(element);
  await expect(style.outlineStyle, 'outline style').toBe('solid');
  await expect(style.outlineWidth, 'outline width').toBe('2px');
  await expect(style.outlineColor, 'outline colour').toBe(
    readComputedColour(ACCENT),
  );
  await expect(style.outlineOffset, 'outline offset').toBe('2px');
}

// Tab reaches every link, then the toggle, in order.
async function expectTabOrder(
  canvasElement: HTMLElement,
  compact: boolean,
): Promise<void> {
  release(canvasElement);
  const buttons = theButtons(canvasElement);
  for (const button of buttons) {
    await userEvent.tab();
    await expect(document.activeElement === button, 'focus moves on').toBe(
      true,
    );
  }
  await expectFocusRing(theToggle(canvasElement, compact));
}

// Under the pointer the toggle takes the hover tint and the text colour.
async function expectToggleHover(
  canvasElement: HTMLElement,
  compact: boolean,
): Promise<void> {
  release(canvasElement);
  const hovered = readHoveredStyle(
    theToggle(canvasElement, compact),
    (style) => ({
      backgroundColor: style.backgroundColor,
      color: style.color,
    }),
  );
  await expect(hovered.backgroundColor, 'hover fill').toBe(
    readComputedColour(HOVER),
  );
  await expect(hovered.color, 'hover ink').toBe(readComputedColour(INK));
}

// A click on each link reports its Page id once; the toggle reports once,
// with nothing.
async function expectClicks(
  canvasElement: HTMLElement,
  args: SidebarProps,
): Promise<void> {
  release(canvasElement);
  const links = shownLinks(args);
  const buttons = theButtons(canvasElement);
  for (const [index, link] of links.entries()) {
    await userEvent.click(takeElementAt(buttons, index));
    await expect(args.onNavigate).toHaveBeenCalledTimes(index + 1);
    await expect(args.onNavigate).toHaveBeenLastCalledWith(link.page);
  }
  await expect(args.onToggleCompact).not.toHaveBeenCalled();
  await userEvent.click(theToggle(canvasElement, isCompact(args)));
  await expect(args.onToggleCompact).toHaveBeenCalledTimes(1);
  await expect(args.onToggleCompact).toHaveBeenCalledWith();
  await expect(args.onNavigate).toHaveBeenCalledTimes(links.length);
}

// CSS's ease, cubic-bezier(0.25, 0.1, 0.25, 1): how far the width has moved
// at a share of the time.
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

// A quarter of the way through the time, the width of an expanding Rail is
// about 122 px. The Brand's column, with the prototype's min-width: 0, is
// narrower than the Logo then, so the version line, already shown, wraps onto
// two lines and pushes the links down one line until the width has passed
// about 140 px. Without the rule the column would stay as wide as the Logo.
const EARLY = 0.25;

// The version line's height and the first link's top, as they are now.
function readVersionAndFirstLink(canvasElement: HTMLElement): {
  versionHeight: number;
  firstLinkTop: number;
} {
  const line = within(theNav(canvasElement)).getByText(VERSION_TEXT);
  return {
    versionHeight: box(line).height,
    firstLinkTop: box(takeElementAt(theButtons(canvasElement), 0)).top,
  };
}

// After a press on the toggle the width moves from one form's to the other's
// over 180 ms, ease: halfway through the time it stands where ease puts it.
async function expectWidthMoves(
  canvasElement: HTMLElement,
  from: number,
  to: number,
): Promise<void> {
  const nav = theNav(canvasElement);
  const expanding = to > from;
  await expect(box(nav).width, 'before').toBeCloseTo(from, 1);
  await userEvent.click(theToggle(canvasElement, from === RAIL_WIDTH));
  await new Promise(requestAnimationFrame);
  const moving = nav
    .getAnimations()
    .find(
      (animation) =>
        animation instanceof CSSTransition &&
        animation.transitionProperty === 'width',
    );
  await expect(moving, 'a width transition').toBeDefined();
  if (moving === undefined) {
    return;
  }
  await expect(moving.effect?.getTiming().duration, 'duration').toBe(
    WIDTH_DURATION_MS,
  );
  moving.pause();
  moving.currentTime = WIDTH_DURATION_MS * EARLY;
  const early = expanding ? readVersionAndFirstLink(canvasElement) : undefined;
  moving.currentTime = WIDTH_DURATION_MS / 2;
  await expect(box(nav).width, 'halfway').toBeCloseTo(
    from + (to - from) * ease(0.5),
    0,
  );
  moving.finish();
  await expect(box(nav).width, 'after').toBeCloseTo(to, 1);
  if (early !== undefined) {
    const settled = readVersionAndFirstLink(canvasElement);
    await expect(
      early.versionHeight,
      'the version on two lines while it widens',
    ).toBeCloseTo(settled.versionHeight * 2, 1);
    await expect(
      early.firstLinkTop - settled.firstLinkTop,
      'the links pushed down a line',
    ).toBeCloseTo(settled.versionHeight, 1);
  }
}

const meta = {
  title: 'Layouts/Sidebar',
  component: Sidebar,
  render: (args) => renderSidebar(args),
  args: {
    active: 'dashboard',
    version: VERSION,
    uncategorised: UNCATEGORISED,
    onNavigate: fn(),
    onToggleCompact: fn(),
  },
} satisfies Meta<typeof Sidebar>;

export default meta;

type Story = StoryObj<typeof meta>;

// Sidebar.dc.html's defaults, expanded: the full Logo and the version line,
// the five links with Dashboard current, the "To do" group with Uncategorised
// and its warning count, Settings and the Collapse toggle at the bottom.
export const Expanded: Story = {
  play: async ({ args, canvasElement }) => {
    await expect(NO_MISSING_PROP).toBe(true);
    await expect(NO_UNLISTED_PROP).toBe(true);
    await expect(ONLY_LISTED_OPTIONAL).toBe(true);
    await expect(ACTIVE_IS_A_PAGE_ID).toBe(true);
    await expect(VERSION_IS_A_STRING).toBe(true);
    await expect(COMPACT_IS_A_BOOLEAN).toBe(true);
    await expect(UNCATEGORISED_IS_A_NUMBER).toBe(true);
    await expect(ON_NAVIGATE_TAKES_A_PAGE_ID).toBe(true);
    await expect(ON_TOGGLE_TAKES_NOTHING).toBe(true);

    await expectSidebar(canvasElement, args);
    const version = await expectVersion(canvasElement);
    await expectPageLinks(canvasElement, false, version);
    await expectToDoGroup(canvasElement);
    await expect(args.onNavigate).not.toHaveBeenCalled();
    await expect(args.onToggleCompact).not.toHaveBeenCalled();
  },
};

// Without a version: no version line.
export const WithoutVersion: Story = {
  args: { version: undefined },
  play: async ({ args, canvasElement }) => {
    await expectSidebar(canvasElement, args);
    await expectNoVersion(canvasElement, false);
  },
};

// An empty version is absent: no version line.
export const EmptyVersion: Story = {
  args: { version: '' },
  play: async ({ args, canvasElement }) => {
    await expectSidebar(canvasElement, args);
    await expectNoVersion(canvasElement, false);
  },
};

// No uncategorised rows: no "To do" group; Settings and the toggle stay at the
// bottom.
export const NothingUncategorised: Story = {
  args: { uncategorised: 0 },
  play: async ({ args, canvasElement }) => {
    await expectSidebar(canvasElement, args);
    await expectNoToDoGroup(canvasElement);
  },
};

// Each link marked when its Page id is active.
export const DashboardActive: Story = {
  args: { active: 'dashboard' },
  play: async ({ args, canvasElement }) => {
    await expectLinks(canvasElement, args);
  },
};

export const AccountsActive: Story = {
  args: { active: 'accounts' },
  play: async ({ args, canvasElement }) => {
    await expectLinks(canvasElement, args);
  },
};

export const ImportActive: Story = {
  args: { active: 'import' },
  play: async ({ args, canvasElement }) => {
    await expectLinks(canvasElement, args);
  },
};

export const CompareActive: Story = {
  args: { active: 'compare' },
  play: async ({ args, canvasElement }) => {
    await expectLinks(canvasElement, args);
  },
};

export const CategoriesActive: Story = {
  args: { active: 'categories' },
  play: async ({ args, canvasElement }) => {
    await expectLinks(canvasElement, args);
  },
};

export const UncategorisedActive: Story = {
  args: { active: 'uncategorised' },
  play: async ({ args, canvasElement }) => {
    await expectLinks(canvasElement, args);
  },
};

export const SettingsActive: Story = {
  args: { active: 'settings' },
  play: async ({ args, canvasElement }) => {
    await expectLinks(canvasElement, args);
  },
};

// The Rail: 64 px, the mark alone, no version line even with a version,
// icon-only links with Uncategorised's count as a corner chip, no kicker, the
// Expand toggle centred.
export const Rail: Story = {
  args: { compact: true },
  play: async ({ args, canvasElement }) => {
    await expectSidebar(canvasElement, args);
    await expectNoVersion(canvasElement, true);
    await expectPageLinks(canvasElement, true, theMark(canvasElement));
    await expectRailToDoGroup(canvasElement);
  },
};

// The Rail with no uncategorised rows: no Uncategorised.
export const RailNothingUncategorised: Story = {
  args: { compact: true, uncategorised: 0 },
  play: async ({ args, canvasElement }) => {
    await expectSidebar(canvasElement, args);
    await expectNoToDoGroup(canvasElement);
  },
};

// The Rail with Settings current.
export const RailSettingsActive: Story = {
  args: { compact: true, active: 'settings' },
  play: async ({ args, canvasElement }) => {
    await expectLinks(canvasElement, args);
  },
};

// Sidebar.dc.html: the toggle's hover fill and ink, expanded and on the Rail.
export const ToggleHover: Story = {
  play: async ({ canvasElement }) => {
    await expectToggleHover(canvasElement, false);
  },
};

export const RailToggleHover: Story = {
  args: { compact: true },
  play: async ({ canvasElement }) => {
    await expectToggleHover(canvasElement, true);
  },
};

// Tab reaches every link and then the toggle, which shows the focus ring.
export const TabOrder: Story = {
  play: async ({ canvasElement }) => {
    await expectTabOrder(canvasElement, false);
  },
};

export const RailTabOrder: Story = {
  args: { compact: true },
  play: async ({ canvasElement }) => {
    await expectTabOrder(canvasElement, true);
  },
};

// A click on each link reports its Page id; the toggle reports once.
export const Navigating: Story = {
  play: async ({ args, canvasElement }) => {
    await expectClicks(canvasElement, args);
  },
};

export const RailNavigating: Story = {
  args: { compact: true },
  play: async ({ args, canvasElement }) => {
    await expectClicks(canvasElement, args);
  },
};

// Collapsing moves the width from 208 to 64 px over 180 ms.
export const Collapsing: Story = {
  render: (args) => <TogglingSidebar {...args} />,
  play: async ({ args, canvasElement }) => {
    await expectWidthMoves(canvasElement, WIDTH, RAIL_WIDTH);
    await expect(args.onToggleCompact).toHaveBeenCalledTimes(1);
  },
};

// Expanding moves it back from 64 to 208 px.
export const Expanding: Story = {
  args: { compact: true },
  render: (args) => <TogglingSidebar {...args} />,
  play: async ({ args, canvasElement }) => {
    await expectWidthMoves(canvasElement, RAIL_WIDTH, WIDTH);
    await expect(args.onToggleCompact).toHaveBeenCalledTimes(1);
  },
};

// In a frame lower than its content the Sidebar keeps the frame's height and
// shows nothing below it: the toggle, pushed past the bottom, is cut off.
export const Short: Story = {
  render: (args) => renderSidebar(args, SHORT_HEIGHT),
  play: async ({ canvasElement }) => {
    release(canvasElement);
    const nav = theNav(canvasElement);
    const toggle = box(theToggle(canvasElement, false));
    await expect(box(nav).height, 'the frame height').toBeCloseTo(
      SHORT_HEIGHT,
      1,
    );
    await expect(toggle.top > box(nav).bottom, 'the toggle below').toBe(true);
    const hit = document.elementFromPoint(
      (toggle.left + toggle.right) / 2,
      (toggle.top + toggle.bottom) / 2,
    );
    await expect(hit !== null && nav.contains(hit), 'cut off').toBe(false);
  },
};

import type { ComponentProps } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import styled from 'styled-components';
import { expect, fn, mocked, userEvent, within } from 'storybook/test';
import type { IconName } from '../../primitives/Icon/Icon.tsx';
import { setViewport } from '../../test-support/setViewport/setViewport.ts';
import { cloneWithoutIds } from '../../test-support/cloneWithoutIds/cloneWithoutIds.ts';
import { takeElementAt } from '../../test-support/takeElementAt/takeElementAt.ts';
import * as components from '../index.ts';
import type { SnackbarItem } from '../index.ts';
import { Snackbar } from '../Snackbar/Snackbar.tsx';
import { SnackbarHost } from './SnackbarHost.tsx';

// SnackbarHost.dc.html: fixed 24 px from the bottom right, at z-index 60,
// 400 px wide and at most 100vw - 48px; the snackbars 10 px apart.
const EDGE = 24;
const WIDTH = 400;
const STACK_GAP = 10;
const Z_INDEX = '60';
// SnackbarHost.dc.html: at most the newest three snackbars.
const SHOWN = 3;

// The host's accessible name, and the name of each Snackbar's close button.
const LABEL = 'Notifications';
const CLOSE = 'Dismiss';
// The name of the Loader a loading Snackbar shows.
const LOADER_NAME = 'Loading';

// Story windows: wide enough for the 400 px host and tall enough for three
// snackbars; and one narrower than 400 + 48 px.
type Size = { width: number; height: number };
const WINDOW: Size = { width: 1024, height: 768 };
const NARROW_WINDOW: Size = { width: 360, height: 640 };

// The inline story's frame: SnackbarHost.dc.html's preview width, with a block
// above the host.
const FRAME_WIDTH = 460;
const ABOVE_HEIGHT = 40;

// The copy of Component Inventory.dc.html, store.js's update and Loader
// Options.dc.html's installing snackbar, as Snackbar.stories.tsx uses it; the
// backup copy is invented. Each call makes fresh callbacks, so no story sees
// another's calls.
const IMPORT_TITLE = 'Imported 20 rows into Sparkasse Giro';
const IMPORT_ACTION = 'View account';
const UPDATE_TITLE = 'DashCash 2.1.0 is available';
const UPDATE_ACTION = 'Restart and update';
const REMINDER_TITLE = 'Time for a fresh import';
const REMINDER_ACTION = 'Import CSV';
const LATER = 'Later';
const ERROR_TITLE = 'Couldn’t read Kontoauszug_Oktober.pdf';
const BACKUP_TITLE = 'Backup saved';
const INSTALLING_TITLE = 'Installing 2.1.0…';

function imported(): SnackbarItem {
  return {
    id: 'import',
    tone: 'success',
    title: IMPORT_TITLE,
    message: '9 rules matched, 5 duplicates skipped.',
    actionLabel: IMPORT_ACTION,
    onAction: fn(),
  };
}

function update(): SnackbarItem {
  return {
    id: 'update',
    tone: 'info',
    icon: 'download',
    title: UPDATE_TITLE,
    message:
      'You have 2.0.0. The update installs on restart; your data stays as it is.',
    actionLabel: UPDATE_ACTION,
    actionIcon: 'refresh',
    onAction: fn(),
    secondaryLabel: LATER,
    onSecondary: fn(),
  };
}

function reminder(): SnackbarItem {
  return {
    id: 'reminder',
    tone: 'warning',
    icon: 'calendar',
    title: REMINDER_TITLE,
    message:
      'Visa Card (12 days) and Sparkasse Giro (9 days) haven’t been imported for a while.',
    actionLabel: REMINDER_ACTION,
    actionIcon: 'upload',
    onAction: fn(),
    secondaryLabel: LATER,
    onSecondary: fn(),
  };
}

function failed(): SnackbarItem {
  return {
    id: 'error',
    tone: 'error',
    title: ERROR_TITLE,
    message: 'This isn’t a CSV export.',
    actionLabel: 'Choose another file',
    actionIcon: 'upload',
    onAction: fn(),
  };
}

function backup(): SnackbarItem {
  return {
    id: 'backup',
    tone: 'success',
    title: BACKUP_TITLE,
    actionLabel: 'Show file',
    onAction: fn(),
  };
}

function installing(): SnackbarItem {
  return {
    id: 'installing',
    tone: 'info',
    icon: 'refresh',
    title: INSTALLING_TITLE,
    message: 'DashCash restarts in a moment.',
    loading: true,
  };
}

// The ticket: items, onDismiss and inline, and no others; inline alone is
// optional. SnackbarItem is SnackbarHost.dc.html's item without autoHide; id,
// tone and title alone are required. Typecheck fails when a prop or a field is
// missing, one is added, or one changes between required and optional.
type Equal<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
type RequiredKey<T> = {
  [Key in keyof T]-?: object extends Pick<T, Key> ? never : Key;
}[keyof T];

type HostProps = ComponentProps<typeof SnackbarHost>;
const EXACTLY_THE_LISTED_PROPS: Equal<
  keyof HostProps,
  'items' | 'onDismiss' | 'inline'
> = true;
const ONLY_INLINE_OPTIONAL: Equal<
  RequiredKey<HostProps>,
  'items' | 'onDismiss'
> = true;
const PROP_TYPES: [
  Equal<HostProps['items'], SnackbarItem[]>,
  Equal<HostProps['onDismiss'], (id: string) => void>,
  Equal<NonNullable<HostProps['inline']>, boolean>,
] = [true, true, true];

type ItemField =
  | 'id'
  | 'tone'
  | 'title'
  | 'message'
  | 'icon'
  | 'loading'
  | 'actionLabel'
  | 'actionIcon'
  | 'onAction'
  | 'secondaryLabel'
  | 'onSecondary'
  | 'dismissOnAction';
type FieldIs<Key extends keyof SnackbarItem, Type> = Equal<
  NonNullable<SnackbarItem[Key]>,
  Type
>;
const EXACTLY_THE_LISTED_FIELDS: Equal<keyof SnackbarItem, ItemField> = true;
const ONLY_ID_TONE_TITLE_REQUIRED: Equal<
  RequiredKey<SnackbarItem>,
  'id' | 'tone' | 'title'
> = true;
const FIELD_TYPES: [
  FieldIs<'id', string>,
  FieldIs<'tone', ComponentProps<typeof Snackbar>['tone']>,
  FieldIs<'title', string>,
  FieldIs<'message', string>,
  FieldIs<'icon', IconName>,
  FieldIs<'loading', boolean>,
  FieldIs<'actionLabel', string>,
  FieldIs<'actionIcon', IconName>,
  FieldIs<'onAction', () => void>,
  FieldIs<'secondaryLabel', string>,
  FieldIs<'onSecondary', () => void>,
  FieldIs<'dismissOnAction', boolean>,
] = [true, true, true, true, true, true, true, true, true, true, true, true];

// The inline story's frame and the block above the host.
const Frame = styled.div`
  width: ${FRAME_WIDTH}px;
`;

const Above = styled.div`
  height: ${ABOVE_HEIGHT}px;
`;

// The page behind the host: it covers the whole window, under everything else.
const Behind = styled.div`
  position: fixed;
  inset: 0;
`;

// Each item as the Snackbar alone shows it, with a close button, rendered for
// the comparison; never shown.
function References({ items }: { items: SnackbarItem[] }) {
  return (
    <div hidden data-testid="reference">
      {items.map((item) => (
        <span key={item.id} data-testid={`reference-${item.id}`}>
          <Snackbar
            tone={item.tone}
            title={item.title}
            message={item.message}
            icon={item.icon}
            loading={item.loading}
            actionLabel={item.actionLabel}
            actionIcon={item.actionIcon}
            secondaryLabel={item.secondaryLabel}
            onClose={() => undefined}
          />
        </span>
      ))}
    </div>
  );
}

function theReference(canvasElement: HTMLElement, id: string): Element {
  const part = within(canvasElement).getByTestId(
    `reference-${id}`,
  ).firstElementChild;
  if (part === null) {
    throw new Error(`no reference for ${id}`);
  }
  return part;
}

// The host: the element labelled "Notifications".
function theHost(canvasElement: HTMLElement): HTMLElement {
  return within(canvasElement).getByLabelText(LABEL);
}

// The Snackbar that holds a title: the nearest status or alert around it.
function theSnackbar(host: HTMLElement, title: string): HTMLElement {
  const snackbar = within(host)
    .getByText(title)
    .closest<HTMLElement>('[role="status"], [role="alert"]');
  if (snackbar === null) {
    throw new Error(`no status or alert around ${title}`);
  }
  return snackbar;
}

function theButton(element: HTMLElement, name: string): HTMLElement {
  return within(element).getByRole('button', { name });
}

function theMock(callback: (() => void) | undefined) {
  if (callback === undefined) {
    throw new Error('the item has no callback');
  }
  return mocked(callback);
}

// Whether the first callback was first called before the second one was.
function calledBefore(
  first: (() => void) | undefined,
  second: (id: string) => void,
): boolean {
  const [firstOrder] = theMock(first).mock.invocationCallOrder;
  const [secondOrder] = mocked(second).mock.invocationCallOrder;
  return (
    firstOrder !== undefined &&
    secondOrder !== undefined &&
    firstOrder < secondOrder
  );
}

function box(element: Element): DOMRect {
  return element.getBoundingClientRect();
}

function viewport(size: Size): () => Promise<void> {
  return async () => {
    await setViewport(size.width, size.height);
  };
}

// The host shows exactly these items, each as the Snackbar shows it with a
// close button, in list order from the top, 10 px apart, each as wide as the
// host; the stack fills the host from its top to its bottom.
async function expectShown(
  canvasElement: HTMLElement,
  items: SnackbarItem[],
): Promise<HTMLElement[]> {
  const host = theHost(canvasElement);
  await expect(
    within(host).queryAllByRole('button', { name: CLOSE }).length,
    'one close button per snackbar shown',
  ).toBe(items.length);

  const snackbars: HTMLElement[] = [];
  for (const item of items) {
    const snackbar = theSnackbar(host, item.title);
    await expect(
      cloneWithoutIds(snackbar).isEqualNode(
        cloneWithoutIds(theReference(canvasElement, item.id)),
      ),
      `${item.id}: the Snackbar with its close button`,
    ).toBe(true);
    await expect(box(snackbar).width, `${item.id} width`).toBeCloseTo(
      box(host).width,
      1,
    );
    await expect(box(snackbar).left, `${item.id} left`).toBeCloseTo(
      box(host).left,
      1,
    );
    snackbars.push(snackbar);
  }

  for (let index = 1; index < snackbars.length; index += 1) {
    const above = box(takeElementAt(snackbars, index - 1));
    const below = box(takeElementAt(snackbars, index));
    await expect(below.top - above.bottom, `gap ${String(index)}`).toBeCloseTo(
      STACK_GAP,
      1,
    );
  }
  if (snackbars.length > 0) {
    await expect(box(takeElementAt(snackbars, 0)).top, 'stack top').toBeCloseTo(
      box(host).top,
      1,
    );
    await expect(
      box(takeElementAt(snackbars, snackbars.length - 1)).bottom,
      'stack bottom',
    ).toBeCloseTo(box(host).bottom, 1);
  }
  return snackbars;
}

// The host is fixed 24 px from the window's bottom right, above the page at
// z-index 60, and as wide as given.
async function expectFixed(
  canvasElement: HTMLElement,
  width: number,
): Promise<void> {
  const host = box(theHost(canvasElement));
  const page = document.documentElement;
  await expect(page.clientWidth - host.right, 'right edge').toBeCloseTo(
    EDGE,
    1,
  );
  await expect(page.clientHeight - host.bottom, 'bottom edge').toBeCloseTo(
    EDGE,
    1,
  );
  await expect(host.width, 'width').toBeCloseTo(width, 1);
  await expect(getComputedStyle(theHost(canvasElement)).zIndex, 'z-index').toBe(
    Z_INDEX,
  );
}

// No callback is called before a click.
async function expectNoCallback(
  onDismiss: (id: string) => void,
  items: SnackbarItem[],
): Promise<void> {
  await expect(onDismiss).not.toHaveBeenCalled();
  for (const item of items) {
    for (const callback of [item.onAction, item.onSecondary]) {
      if (callback !== undefined) {
        await expect(callback).not.toHaveBeenCalled();
      }
    }
  }
}

const meta = {
  title: 'Components/SnackbarHost',
  component: SnackbarHost,
  beforeEach: viewport(WINDOW),
  render: (args) => (
    <>
      <SnackbarHost {...args} />
      <References items={args.items} />
    </>
  ),
  args: {
    items: [imported()],
    onDismiss: fn(),
  },
} satisfies Meta<typeof SnackbarHost>;

export default meta;

type Story = StoryObj<typeof meta>;

// No items: the labelled host shows nothing.
export const Empty: Story = {
  args: { items: [] },
  play: async ({ canvasElement }) => {
    await expect(EXACTLY_THE_LISTED_PROPS).toBe(true);
    await expect(ONLY_INLINE_OPTIONAL).toBe(true);
    await expect(PROP_TYPES).toEqual([true, true, true]);
    await expect(EXACTLY_THE_LISTED_FIELDS).toBe(true);
    await expect(ONLY_ID_TONE_TITLE_REQUIRED).toBe(true);
    await expect(FIELD_TYPES.every(Boolean)).toBe(true);
    await expect(
      components.SnackbarHost === SnackbarHost,
      'exported by the barrel',
    ).toBe(true);

    const host = theHost(canvasElement);
    await expect(host.textContent, 'no text').toBe('');
    await expect(within(host).queryByRole('status'), 'no status').toBeNull();
    await expect(within(host).queryByRole('alert'), 'no alert').toBeNull();
    await expect(
      within(host).queryAllByRole('button').length,
      'no button',
    ).toBe(0);
  },
};

// One item: its Snackbar with a close button, alone in the host at the
// bottom right of the window.
export const OneItem: Story = {
  play: async ({ args, canvasElement }) => {
    await expectShown(canvasElement, args.items);
    await expectFixed(canvasElement, WIDTH);
    await expectNoCallback(args.onDismiss, args.items);
  },
};

// Three items: all three, in list order, the newest at the bottom, 10 px
// apart.
export const ThreeItems: Story = {
  args: { items: [failed(), imported(), update()] },
  play: async ({ args, canvasElement }) => {
    await expectShown(canvasElement, args.items);
    await expectFixed(canvasElement, WIDTH);
    await expectNoCallback(args.onDismiss, args.items);
  },
};

// Five items: only the newest three, in list order, the newest at the bottom;
// the two oldest are not shown.
export const MoreThanThree: Story = {
  args: {
    items: [failed(), imported(), backup(), reminder(), update()],
  },
  play: async ({ args, canvasElement }) => {
    const newest = args.items.slice(-SHOWN);
    await expect(newest.length, 'three newest').toBe(SHOWN);
    await expectShown(canvasElement, newest);
    await expectFixed(canvasElement, WIDTH);
    const host = theHost(canvasElement);
    for (const title of [ERROR_TITLE, IMPORT_TITLE]) {
      await expect(
        within(host).queryByText(title),
        `${title} hidden`,
      ).toBeNull();
    }
  },
};

// The action calls the item's onAction, then dismisses the item: without
// dismissOnAction it dismisses.
export const ActionDismisses: Story = {
  play: async ({ args, canvasElement }) => {
    const item = takeElementAt(args.items, 0);
    const snackbar = theSnackbar(theHost(canvasElement), IMPORT_TITLE);
    await userEvent.click(theButton(snackbar, IMPORT_ACTION));

    const onAction = theMock(item.onAction);
    await expect(onAction).toHaveBeenCalledTimes(1);
    await expect(args.onDismiss).toHaveBeenCalledTimes(1);
    await expect(args.onDismiss).toHaveBeenCalledWith(item.id);
    await expect(
      calledBefore(item.onAction, args.onDismiss),
      'onAction before onDismiss',
    ).toBe(true);
  },
};

// With dismissOnAction false, the action calls onAction and the item stays.
export const ActionKeeps: Story = {
  args: { items: [{ ...update(), dismissOnAction: false }] },
  play: async ({ args, canvasElement }) => {
    const item = takeElementAt(args.items, 0);
    const snackbar = theSnackbar(theHost(canvasElement), UPDATE_TITLE);
    await userEvent.click(theButton(snackbar, UPDATE_ACTION));

    await expect(theMock(item.onAction)).toHaveBeenCalledTimes(1);
    await expect(args.onDismiss).not.toHaveBeenCalled();
    await expect(theMock(item.onSecondary)).not.toHaveBeenCalled();
  },
};

// The secondary action calls the item's onSecondary, then dismisses the item;
// the action is not called.
export const SecondaryDismisses: Story = {
  args: { items: [reminder()] },
  play: async ({ args, canvasElement }) => {
    const item = takeElementAt(args.items, 0);
    const snackbar = theSnackbar(theHost(canvasElement), REMINDER_TITLE);
    await userEvent.click(theButton(snackbar, LATER));

    const onSecondary = theMock(item.onSecondary);
    await expect(onSecondary).toHaveBeenCalledTimes(1);
    await expect(args.onDismiss).toHaveBeenCalledTimes(1);
    await expect(args.onDismiss).toHaveBeenCalledWith(item.id);
    await expect(
      calledBefore(item.onSecondary, args.onDismiss),
      'onSecondary before onDismiss',
    ).toBe(true);
    await expect(theMock(item.onAction)).not.toHaveBeenCalled();
  },
};

// The close button of the middle snackbar dismisses that item alone and calls
// neither of its actions.
export const CloseDismisses: Story = {
  args: { items: [imported(), reminder(), update()] },
  play: async ({ args, canvasElement }) => {
    const item = takeElementAt(args.items, 1);
    const snackbar = theSnackbar(theHost(canvasElement), REMINDER_TITLE);
    await userEvent.click(theButton(snackbar, CLOSE));

    await expect(args.onDismiss).toHaveBeenCalledTimes(1);
    await expect(args.onDismiss).toHaveBeenCalledWith(item.id);
    for (const other of args.items) {
      for (const callback of [other.onAction, other.onSecondary]) {
        if (callback !== undefined) {
          await expect(callback).not.toHaveBeenCalled();
        }
      }
    }
  },
};

// A loading item: its Snackbar shows the Loader in place of the icon.
export const Loading: Story = {
  args: { items: [installing()] },
  play: async ({ args, canvasElement }) => {
    const [snackbar] = await expectShown(canvasElement, args.items);
    if (snackbar === undefined) {
      throw new Error('no snackbar');
    }
    await expect(
      within(snackbar).queryByRole('status', { name: LOADER_NAME }),
      'the Loader',
    ).not.toBeNull();
  },
};

// Inline, the host sits in the flow where it is rendered, below what comes
// before it, and its frame grows around it.
export const Inline: Story = {
  args: { inline: true, items: [imported(), update()] },
  render: (args) => (
    <>
      <Frame data-testid="frame">
        <Above data-testid="above" />
        <SnackbarHost {...args} />
      </Frame>
      <References items={args.items} />
    </>
  ),
  play: async ({ args, canvasElement }) => {
    await expectShown(canvasElement, args.items);
    const host = box(theHost(canvasElement));
    const frame = box(within(canvasElement).getByTestId('frame'));
    const above = box(within(canvasElement).getByTestId('above'));
    await expect(host.top, 'below the block above').toBeCloseTo(
      above.bottom,
      1,
    );
    await expect(host.left, 'at the frame’s left').toBeCloseTo(frame.left, 1);
    await expect(host.width, 'width').toBeCloseTo(WIDTH, 1);
    await expect(frame.bottom, 'the frame ends with the host').toBeCloseTo(
      host.bottom,
      1,
    );
  },
};

// In a window narrower than 400 + 48 px the host keeps 24 px from both sides:
// 100vw - 48px wide, and each snackbar with it.
export const NarrowWindow: Story = {
  beforeEach: viewport(NARROW_WINDOW),
  args: { items: [imported(), update()] },
  play: async ({ args, canvasElement }) => {
    const width = window.innerWidth - 2 * EDGE;
    await expect(width < WIDTH, 'narrower than the host').toBe(true);
    await expectShown(canvasElement, args.items);
    await expectFixed(canvasElement, width);
    await expect(box(theHost(canvasElement)).left, 'left edge').toBeCloseTo(
      EDGE,
      1,
    );
  },
};

// The host lets the pointer through where no snackbar is: a point in the gap
// between two snackbars reaches the page behind; a point on a snackbar reaches
// the snackbar.
export const PointerReachesThePage: Story = {
  args: { items: [failed(), imported(), update()] },
  render: (args) => (
    <>
      <Behind data-testid="behind" />
      <SnackbarHost {...args} />
      <References items={args.items} />
    </>
  ),
  play: async ({ args, canvasElement }) => {
    const behind = within(canvasElement).getByTestId('behind');
    const snackbars = await expectShown(canvasElement, args.items);
    const middle =
      (box(theHost(canvasElement)).left + box(theHost(canvasElement)).right) /
      2;

    for (let index = 1; index < snackbars.length; index += 1) {
      const above = box(takeElementAt(snackbars, index - 1));
      const below = box(takeElementAt(snackbars, index));
      const hit = document.elementFromPoint(
        middle,
        (above.bottom + below.top) / 2,
      );
      await expect(
        hit === behind,
        `gap ${String(index)} reaches the page`,
      ).toBe(true);
    }
    for (const snackbar of snackbars) {
      const rect = box(snackbar);
      const hit = document.elementFromPoint(
        middle,
        (rect.top + rect.bottom) / 2,
      );
      await expect(
        hit !== null && snackbar.contains(hit),
        'the snackbar takes the pointer',
      ).toBe(true);
    }
  },
};

// The host is labelled "Notifications", the one element so named, and holds
// the snackbars.
export const Label: Story = {
  play: async ({ canvasElement }) => {
    const named = within(canvasElement).getAllByLabelText(LABEL);
    await expect(named.length, 'one element named Notifications').toBe(1);
    const host = takeElementAt(named, 0);
    await expect(
      within(host).queryByText(IMPORT_TITLE),
      'the snackbar inside',
    ).not.toBeNull();
  },
};

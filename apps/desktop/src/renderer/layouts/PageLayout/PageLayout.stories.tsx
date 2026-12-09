import type { ComponentProps, ReactNode } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import styled from 'styled-components';
import { expect, fn, userEvent, within } from 'storybook/test';
import { PageHeader } from '../../components/PageHeader/PageHeader.tsx';
import { Button } from '../../primitives/Button/Button.tsx';
import type { IconName } from '../../primitives/Icon/Icon.tsx';
import { PageLayout } from './PageLayout.tsx';

// PageLayout.dc.html: a column, --space-6 between the header and each child.
// --space-6, written out from the token sheet apart from the Theme.
const SPACE_6 = 20.4;

// PageLayout.dc.html's preview frame.
const FRAME_WIDTH = 1160;

// PageLayout.dc.html's defaults; the rest is invented.
const TITLE = 'Dashboard';
const SUBTITLE = 'Today · 26 Oct 2026';
const ACTION_LABEL = 'Import CSV';
const ACTION_ICON: IconName = 'upload';
const FIRST_CHILD = 'Net worth this month';
const SECOND_CHILD = 'Goals on track';

// The ticket's props, and no others; children alone is required. Typecheck
// fails when a prop is missing, one is added, or one changes between required
// and optional.
type PageLayoutProps = ComponentProps<typeof PageLayout>;
type ListedProp = 'title' | 'subtitle' | 'primaryAction' | 'children';
type PageLayoutProp = keyof PageLayoutProps;
type MissingProp = Exclude<ListedProp, PageLayoutProp>;
type UnlistedProp = Exclude<PageLayoutProp, ListedProp>;
type OptionalProp = {
  [Key in PageLayoutProp]-?: object extends Pick<PageLayoutProps, Key>
    ? Key
    : never;
}[PageLayoutProp];
type ListedOptional = Exclude<ListedProp, 'children'>;
const NO_MISSING_PROP: [MissingProp] extends [never] ? true : false = true;
const NO_UNLISTED_PROP: [UnlistedProp] extends [never] ? true : false = true;
const ONLY_CHILDREN_REQUIRED: [OptionalProp] extends [ListedOptional]
  ? [ListedOptional] extends [OptionalProp]
    ? true
    : false
  : false = true;
// The primary action: a label, an optional icon and a handler that takes
// nothing.
type Exactly<Actual, Expected> = [Actual] extends [Expected]
  ? [Expected] extends [Actual]
    ? true
    : false
  : false;
type PrimaryAction = NonNullable<PageLayoutProps['primaryAction']>;
const ACTION_IS_LISTED: Exactly<
  PrimaryAction,
  { label: string; icon?: IconName; onClick: () => void }
> = true;

// The page around the layout, as wide as the prototype's preview.
const Frame = styled.div`
  width: ${FRAME_WIDTH}px;
`;

// Two invented blocks of page content.
const CHILDREN = (
  <>
    <div data-testid="first-child">{FIRST_CHILD}</div>
    <div data-testid="second-child">{SECOND_CHILD}</div>
  </>
);

// The header PageLayout.dc.html renders for these props, built from the
// existing PageHeader and a primary Button; never shown.
function referenceHeader(args: PageLayoutProps): ReactNode {
  const action = args.primaryAction;
  return (
    <PageHeader title={args.title ?? ''} subtitle={args.subtitle}>
      {action === undefined ? null : (
        <Button
          variant="primary"
          icon={action.icon}
          label={action.label}
          onClick={action.onClick}
        />
      )}
    </PageHeader>
  );
}

function renderLayout(args: PageLayoutProps) {
  return (
    <>
      <Frame data-testid="frame">
        <PageLayout {...args} />
      </Frame>
      <div hidden data-testid="reference-header">
        {referenceHeader(args)}
      </div>
    </>
  );
}

function theFrame(canvasElement: HTMLElement): HTMLElement {
  return within(canvasElement).getByTestId('frame');
}

// The layout's column: the one element it renders.
function theColumn(canvasElement: HTMLElement): Element {
  const column = theFrame(canvasElement).firstElementChild;
  if (column === null) {
    throw new Error('nothing rendered');
  }
  return column;
}

function theChild(canvasElement: HTMLElement, id: string): HTMLElement {
  return within(theFrame(canvasElement)).getByTestId(id);
}

function box(element: Element): DOMRect {
  return element.getBoundingClientRect();
}

// The header is the column's first element and the existing PageHeader with
// exactly what PageLayout.dc.html passes it.
async function expectHeader(canvasElement: HTMLElement): Promise<Element> {
  const header = theColumn(canvasElement).firstElementChild;
  const reference =
    within(canvasElement).getByTestId('reference-header').firstElementChild;
  await expect(
    header !== null &&
      reference !== null &&
      header.outerHTML === reference.outerHTML,
    'the PageHeader',
  ).toBe(true);
  if (header === null) {
    throw new Error('no header');
  }
  return header;
}

// No header, no heading and no button: the children start at the top of the
// column.
async function expectNoHeader(canvasElement: HTMLElement): Promise<void> {
  const frame = theFrame(canvasElement);
  await expect(
    within(frame).queryAllByRole('heading'),
    'no heading',
  ).toHaveLength(0);
  await expect(
    within(frame).queryAllByRole('button'),
    'no action',
  ).toHaveLength(0);
  await expect(within(frame).queryByText(SUBTITLE), 'no subtitle').toBeNull();
  await expect(
    theColumn(canvasElement).firstElementChild ===
      theChild(canvasElement, 'first-child'),
    'the children first',
  ).toBe(true);
  await expect(
    box(theChild(canvasElement, 'first-child')).top,
    'children top',
  ).toBeCloseTo(box(frame).top, 1);
}

// The children below the header, --space-6 apart, at the column's left.
async function expectChildrenBelow(
  canvasElement: HTMLElement,
  header: Element,
): Promise<void> {
  const first = theChild(canvasElement, 'first-child');
  const second = theChild(canvasElement, 'second-child');
  await expect(box(first).top - box(header).bottom, 'header gap').toBeCloseTo(
    SPACE_6,
    1,
  );
  await expect(box(second).top - box(first).bottom, 'children gap').toBeCloseTo(
    SPACE_6,
    1,
  );
  for (const child of [first, second]) {
    await expect(box(child).left, 'child left').toBeCloseTo(
      box(theFrame(canvasElement)).left,
      1,
    );
  }
}

// A click on the primary action reaches its handler once.
async function expectActionClick(
  canvasElement: HTMLElement,
  args: PageLayoutProps,
): Promise<void> {
  const onClick = args.primaryAction?.onClick;
  await expect(onClick).not.toHaveBeenCalled();
  await userEvent.click(
    within(theFrame(canvasElement)).getByRole('button', { name: ACTION_LABEL }),
  );
  await expect(onClick).toHaveBeenCalledTimes(1);
}

const meta = {
  title: 'Layouts/PageLayout',
  component: PageLayout,
  render: renderLayout,
  args: { children: CHILDREN },
} satisfies Meta<typeof PageLayout>;

export default meta;

type Story = StoryObj<typeof meta>;

// PageLayout.dc.html's defaults: the PageHeader with the title and the
// subtitle and no action, then the children.
export const TitleAndSubtitle: Story = {
  args: { title: TITLE, subtitle: SUBTITLE },
  play: async ({ canvasElement }) => {
    await expect(NO_MISSING_PROP).toBe(true);
    await expect(NO_UNLISTED_PROP).toBe(true);
    await expect(ONLY_CHILDREN_REQUIRED).toBe(true);
    await expect(ACTION_IS_LISTED).toBe(true);

    await expectHeader(canvasElement);
    await expect(
      within(theFrame(canvasElement)).getByRole('heading', {
        level: 1,
        name: TITLE,
      }),
    ).toBeVisible();
    await expect(
      within(theFrame(canvasElement)).getByText(SUBTITLE),
    ).toBeVisible();
    await expect(
      within(theFrame(canvasElement)).queryAllByRole('button'),
      'no action',
    ).toHaveLength(0);
  },
};

// The title alone: the PageHeader without a subtitle.
export const TitleOnly: Story = {
  args: { title: TITLE },
  play: async ({ canvasElement }) => {
    await expectHeader(canvasElement);
    await expect(
      within(theFrame(canvasElement)).getByRole('heading', {
        level: 1,
        name: TITLE,
      }),
    ).toBeVisible();
  },
};

// Without a title there is no header, even with a subtitle and an action:
// only the children.
export const NoTitle: Story = {
  args: {
    subtitle: SUBTITLE,
    primaryAction: { label: ACTION_LABEL, icon: ACTION_ICON, onClick: fn() },
  },
  play: async ({ canvasElement }) => {
    await expectNoHeader(canvasElement);
  },
};

// An empty title is absent: no header.
export const EmptyTitle: Story = {
  args: {
    title: '',
    subtitle: SUBTITLE,
    primaryAction: { label: ACTION_LABEL, icon: ACTION_ICON, onClick: fn() },
  },
  play: async ({ canvasElement }) => {
    await expectNoHeader(canvasElement);
  },
};

// An empty subtitle is absent: the header shows the title alone.
export const EmptySubtitle: Story = {
  args: { title: TITLE, subtitle: '' },
  play: async ({ canvasElement }) => {
    await expectHeader(canvasElement);
    const heading = within(theFrame(canvasElement)).getByRole('heading', {
      level: 1,
      name: TITLE,
    });
    await expect(heading.parentElement?.nextElementSibling, 'no subtitle').toBe(
      null,
    );
  },
};

// A primary action with an icon: a primary Button in the header, its icon
// before its label; a click reaches the handler.
export const PrimaryActionWithIcon: Story = {
  args: {
    title: TITLE,
    subtitle: SUBTITLE,
    primaryAction: { label: ACTION_LABEL, icon: ACTION_ICON, onClick: fn() },
  },
  play: async ({ args, canvasElement }) => {
    await expectHeader(canvasElement);
    await expect(
      within(theFrame(canvasElement))
        .getByRole('button', { name: ACTION_LABEL })
        .querySelector('svg'),
      'the icon',
    ).not.toBeNull();
    await expectActionClick(canvasElement, args);
  },
};

// A primary action without an icon: the label alone.
export const PrimaryActionWithoutIcon: Story = {
  args: {
    title: TITLE,
    subtitle: SUBTITLE,
    primaryAction: { label: ACTION_LABEL, onClick: fn() },
  },
  play: async ({ args, canvasElement }) => {
    await expectHeader(canvasElement);
    await expect(
      within(theFrame(canvasElement))
        .getByRole('button', { name: ACTION_LABEL })
        .querySelector('svg'),
      'no icon',
    ).toBeNull();
    await expectActionClick(canvasElement, args);
  },
};

// The children below the header, --space-6 apart, one below the other.
export const ChildrenBelowHeader: Story = {
  args: {
    title: TITLE,
    subtitle: SUBTITLE,
    primaryAction: { label: ACTION_LABEL, icon: ACTION_ICON, onClick: fn() },
  },
  play: async ({ canvasElement }) => {
    const header = await expectHeader(canvasElement);
    await expectChildrenBelow(canvasElement, header);
  },
};

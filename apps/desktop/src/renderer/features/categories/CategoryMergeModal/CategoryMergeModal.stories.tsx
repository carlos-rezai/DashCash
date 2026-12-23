import type { Category, CategoryMerge } from '@dashcash/contract';
import { useState, type ComponentProps, type ReactNode } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { styled } from 'styled-components';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { FormField } from '../../../components/FormField/FormField.tsx';
import { SnackbarHost } from '../../../components/SnackbarHost/SnackbarHost.tsx';
import {
  SnackbarsProvider,
  useSnackbars,
} from '../../../hooks/useSnackbars/useSnackbars.tsx';
import { Button } from '../../../primitives/Button/Button.tsx';
import { Select } from '../../../primitives/Select/Select.tsx';
import { cloneWithoutIds } from '../../../test-support/cloneWithoutIds/cloneWithoutIds.ts';
import type { FakeBridge } from '../../../test-support/fakeBridge/fakeBridge.ts';
import {
  installFakeCategories,
  SAMPLE_CATEGORIES,
} from '../../../test-support/fakeCategories/fakeCategories.ts';
import { findReference } from '../../../test-support/findReference/findReference.ts';
import { readComputedColour } from '../../../test-support/readComputedColour/readComputedColour.ts';
import { readTexts } from '../../../test-support/readTexts/readTexts.ts';
import { setViewport } from '../../../test-support/setViewport/setViewport.ts';
import {
  CategoriesProvider,
  useCategories,
} from '../useCategories/useCategories.tsx';
import { CategoryMergeModal } from './CategoryMergeModal.tsx';

// CategoryList.dc.html's preview frame.
const PREVIEW = { width: 560, height: 800 };

// The second Modal of CategoryList.dc.html, at the Modal's default width: 460
// px with a 1 px outline and --space-6 inside it (20.4 px at 0.85x density),
// --space-4 between its rows, and --space-2 between its two actions.
const WIDTH = 460;
const INSET = 1 + 20.4;
const ROW_GAP = 13.6;
const ACTIONS_GAP = 6.8;
// The text above the field: 14 px in --sb-text-muted, written out from
// dashcash-dark.css, apart from the Theme.
const TEXT_SIZE = '14px';
const TEXT_MUTED = 'color-mix(in srgb, #e9f1fa 62%, transparent)';
// How far inside the window's corner the backdrop is clicked.
const CORNER = 4;

// The copy of CategoryList.dc.html, verbatim.
const TITLE = 'Delete “Groceries”';
const SUBTITLE = 'Nothing becomes uncategorised silently.';
const TEXT =
  'Its 214 transactions and 2 rules move to the replacement category.';
const REPLACEMENT = 'Replacement category';
const PLACEHOLDER = 'Pick a replacement';
const CANCEL = 'Cancel';
const DELETE_AND_MERGE = 'Delete and merge';
const CLOSE = 'Close';

// The text for other counts, and for counts long enough to break it into two
// lines at the default width.
const SINGULAR_TEXT =
  'Its 1 transaction and 1 rule move to the replacement category.';
const ZERO_TEXT =
  'Its 0 transactions and 0 rules move to the replacement category.';
const LONG_TEXT =
  'Its 12.345 transactions and 1.000 rules move to the replacement category.';

// The deleted sample, another one from the middle of the list, and an id that
// names no category.
const GROCERIES = 'groceries';
const RENT = 'rent';
const RENT_TITLE = 'Delete “Rent”';
const RENT_TEXT =
  'Its 34 transactions and 0 rules move to the replacement category.';
const UNKNOWN_ID = 'invented-unknown';

// store.js's 17 categories in list order, as options, with the colours of
// --sb-cat-1 to --sb-cat-17: the variable ones, Cash the last of them, the
// fixed ones from Rent, the two of income from Salary.
const ALL_OPTIONS = [
  { value: 'groceries', label: 'Groceries', color: '#f08f87' },
  { value: 'dining', label: 'Dining out', color: '#5cc697' },
  { value: 'shopping', label: 'Shopping', color: '#ba9cef' },
  { value: 'leisure', label: 'Leisure', color: '#d8a44e' },
  { value: 'pets', label: 'Pets', color: '#36c1dd' },
  { value: 'transport', label: 'Transport', color: '#e88db5' },
  { value: 'hobbies', label: 'Hobbies', color: '#95bd6a' },
  { value: 'health', label: 'Health', color: '#8dabfa' },
  { value: 'gifts', label: 'Gifts', color: '#ed946c' },
  { value: 'cash', label: 'Cash', color: '#39c6b4' },
  { value: 'rent', label: 'Rent', color: '#d094dd' },
  { value: 'utilities', label: 'Utilities', color: '#c3ae4c' },
  { value: 'phone', label: 'Phone & internet', color: '#57baef' },
  { value: 'insurance', label: 'Insurance', color: '#ef8d99' },
  { value: 'subscriptions', label: 'Subscriptions', color: '#72c385' },
  { value: 'salary', label: 'Salary', color: '#aaa1f6' },
  { value: 'wohngeld', label: 'Wohngeld', color: '#e29d56' },
];

// The replacements picked: one of each kind, Cash the variable one.
const PICKED = ['cash', 'rent', 'salary'];
const CASH = 'cash';

// The opener the reopening Story renders beside the dialog.
const OPEN_THE_DIALOG = 'Open the dialog';

// The category the switching Stories change to, and the opener that does it.
const WOHNGELD = 'wohngeld';
const WOHNGELD_TITLE = 'Delete “Wohngeld”';
const DELETE_WOHNGELD = 'Delete Wohngeld instead';

// What the dialog for Groceries sends once Cash is picked.
const MERGE_INTO_CASH: CategoryMerge = { id: GROCERIES, replacementId: CASH };

// The Notifications region SnackbarHost renders, and the error a rejected
// merge shows there, with its key.
const REGION = 'Notifications';
const MERGE_ERROR = "Couldn't delete the category";
const MERGE_ERROR_KEY = 'categories-merge';

// Three other invented snackbars: one without a key, one under a key of its
// own, and an earlier error under the merge's key, and the button that shows
// them.
const OTHER_TITLE = 'Invented notice';
const OTHER_KEYED_TITLE = 'Invented warning';
const OTHER_KEY = 'invented-other';
const EARLIER_TITLE = 'Invented earlier error';
const SHOW_OTHERS = 'Show the other snackbars';

// How long a story gives the page to answer before it checks that nothing
// more happened.
const SETTLE_MS = 50;

// Holds what the modal renders, once the categories are ready.
const HOLDER = 'holder';

type CategoryMergeModalProps = ComponentProps<typeof CategoryMergeModal>;

function noop(): void {
  // A reference control is never changed.
}

// The Fake bridge of the running story.
let bridge: FakeBridge | undefined;

function channelsAsked(): string[] {
  return (bridge?.requests ?? []).map((request) => request.channel);
}

// The merges the Fake bridge received on categories:merge, in order.
function mergesSent(): unknown[] {
  return (bridge?.requests ?? [])
    .filter((request) => request.channel === 'categories:merge')
    .map((request) => request.request);
}

function pause(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

// The app's snackbar stack as AppSnackbars renders it: SnackbarHost with the
// store's items, its close buttons dismissing from the store.
function Notifications() {
  const { items, dismiss } = useSnackbars();
  return <SnackbarHost items={items} onDismiss={dismiss} />;
}

// A button that shows the three other snackbars.
function OtherSnackbars() {
  const { notify } = useSnackbars();
  return (
    <button
      type="button"
      onClick={() => {
        notify({ tone: 'info', title: OTHER_TITLE });
        notify({ key: OTHER_KEY, tone: 'warning', title: OTHER_KEYED_TITLE });
        notify({ key: MERGE_ERROR_KEY, tone: 'error', title: EARLIER_TITLE });
      }}
    >
      {SHOW_OTHERS}
    </button>
  );
}

// The samples, Groceries with these counts.
function withCounts(transactionCount: number, ruleCount: number): Category[] {
  return SAMPLE_CATEGORIES.map((category) =>
    category.id === GROCERIES
      ? { ...category, transactionCount, ruleCount }
      : category,
  );
}

// Every option but the deleted category's.
function optionsWithout(id: string) {
  return ALL_OPTIONS.filter(({ value }) => value !== id);
}

// The Replacement category field as CategoryList.dc.html draws it.
function ReplacementField({
  deleted,
  value,
}: {
  deleted: string;
  value: string;
}) {
  return (
    <FormField label={REPLACEMENT}>
      <Select
        value={value}
        options={optionsWithout(deleted)}
        placeholder={PLACEHOLDER}
        showSwatch
        onChange={noop}
      />
    </FormField>
  );
}

// What CategoryList.dc.html draws the dialog from, for the comparison; never
// shown.
function References() {
  const references: [string, ReactNode][] = [
    ['none-picked', <ReplacementField deleted={GROCERIES} value="" />],
    ...PICKED.map((id): [string, ReactNode] => [
      `picked-${id}`,
      <ReplacementField deleted={GROCERIES} value={id} />,
    ]),
    ['rent-none-picked', <ReplacementField deleted={RENT} value="" />],
    ['cancel', <Button variant="secondary" label={CANCEL} />],
    [
      'delete-disabled',
      <Button
        variant="danger"
        icon="merge"
        label={DELETE_AND_MERGE}
        disabled
      />,
    ],
    [
      'delete-enabled',
      <Button variant="danger" icon="merge" label={DELETE_AND_MERGE} />,
    ],
    [
      'merge-error',
      <SnackbarHost
        items={[{ id: 'merge-error', tone: 'error', title: MERGE_ERROR }]}
        onDismiss={noop}
      />,
    ],
  ];
  return (
    <>
      {references.map(([testId, element]) => (
        <div hidden key={testId} data-testid={testId}>
          {element}
        </div>
      ))}
    </>
  );
}

// The dialog's place in the canvas. While its resting colours are read, it
// holds the dialog out of the pointer's reach: Chromium on Linux can apply
// :hover without pointer movement.
const Holder = styled.div`
  &[data-resting] {
    pointer-events: none;
  }
`;

// Its content once the categories are read, as CategoryList, which will own
// the modal, renders nothing before.
function WhenReady({
  resting = false,
  children,
}: {
  resting?: boolean;
  children: ReactNode;
}) {
  const { status } = useCategories();
  return status === 'ready' ? (
    <Holder data-testid={HOLDER} data-resting={resting ? '' : undefined}>
      {children}
    </Holder>
  ) : null;
}

function renderInProvider(content: ReactNode, resting = false) {
  return (
    <SnackbarsProvider>
      <CategoriesProvider>
        <WhenReady resting={resting}>{content}</WhenReady>
        <References />
      </CategoriesProvider>
      <Notifications />
    </SnackbarsProvider>
  );
}

// A dialog that the opener beside it opens again once Cancel has closed it.
function Reopening() {
  const [open, setOpen] = useState(true);
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
        }}
      >
        {OPEN_THE_DIALOG}
      </button>
      <CategoryMergeModal
        open={open}
        categoryId={GROCERIES}
        onClose={() => {
          setOpen(false);
        }}
      />
    </>
  );
}

// A dialog for Groceries whose categoryId the opener beside it changes to
// Wohngeld while it stays open.
function Switching() {
  const [categoryId, setCategoryId] = useState(GROCERIES);
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setCategoryId(WOHNGELD);
        }}
      >
        {DELETE_WOHNGELD}
      </button>
      <CategoryMergeModal open categoryId={categoryId} onClose={noop} />
    </>
  );
}

// The open dialog, named by its title.
async function findDialog(
  canvasElement: HTMLElement,
  title = TITLE,
): Promise<HTMLElement> {
  return within(canvasElement).findByRole('dialog', { name: title });
}

// The Replacement category FormField: its label's frame.
function fieldOf(dialog: HTMLElement): HTMLElement {
  const frame = within(dialog).getByText(REPLACEMENT, {
    selector: 'label',
  }).parentElement;
  if (frame === null) {
    throw new Error(`no field ${REPLACEMENT}`);
  }
  return frame;
}

function selectOf(dialog: HTMLElement): HTMLSelectElement {
  return within(dialog).getByLabelText<HTMLSelectElement>(REPLACEMENT);
}

function buttonOf(dialog: HTMLElement, name: string): HTMLButtonElement {
  return within(dialog).getByRole<HTMLButtonElement>('button', { name });
}

// Every text of the dialog in order, for a deleted category's title and text.
function textsOf(title: string, text: string, deleted: string): string {
  return [
    title,
    SUBTITLE,
    text,
    REPLACEMENT,
    PLACEHOLDER,
    ...optionsWithout(deleted).map(({ label }) => label),
    CANCEL,
    DELETE_AND_MERGE,
  ].join('');
}

// A field without the ids that link its label with its control, which differ
// between two renders of the same field.
function withoutLinks(field: Element): Element {
  const copy = cloneWithoutIds(field);
  for (const label of copy.querySelectorAll('label')) {
    label.removeAttribute('for');
  }
  return copy;
}

async function expectField(
  canvasElement: HTMLElement,
  dialog: HTMLElement,
  testId: string,
): Promise<void> {
  await expect(
    withoutLinks(fieldOf(dialog)).isEqualNode(
      withoutLinks(findReference(canvasElement, testId)),
    ),
    `${testId} as CategoryList.dc.html draws it`,
  ).toBe(true);
}

async function expectButton(
  canvasElement: HTMLElement,
  dialog: HTMLElement,
  name: string,
  testId: string,
): Promise<void> {
  await expect(
    buttonOf(dialog, name).isEqualNode(findReference(canvasElement, testId)),
    `${testId} as CategoryList.dc.html draws it`,
  ).toBe(true);
}

// Picks Cash, as every story does that leaves the dialog again.
async function pickCash(dialog: HTMLElement): Promise<void> {
  await userEvent.selectOptions(selectOf(dialog), CASH);
  await expect(selectOf(dialog).value, 'Cash picked').toBe(CASH);
}

// Picks the replacement for Groceries, changes to Wohngeld, and expects its
// dialog with none picked.
async function expectNonePickedAfterSwitching(
  canvasElement: HTMLElement,
  replacement: string,
): Promise<void> {
  const dialog = await findDialog(canvasElement);
  await userEvent.selectOptions(selectOf(dialog), replacement);
  await expect(selectOf(dialog).value, 'picked').toBe(replacement);

  await userEvent.click(
    within(canvasElement).getByRole('button', { name: DELETE_WOHNGELD }),
  );
  const switched = await findDialog(canvasElement, WOHNGELD_TITLE);
  await expect(selectOf(switched).value, 'none picked').toBe('');
  await expect(buttonOf(switched, DELETE_AND_MERGE)).toBeDisabled();
}

// One call of onClose, and no request but the list, so no categories:merge.
async function expectClosedOnce(
  onClose: CategoryMergeModalProps['onClose'],
): Promise<void> {
  await expect(onClose, 'onClose').toHaveBeenCalledTimes(1);
  await expect(channelsAsked(), 'no request but the list').toEqual([
    'categories:list',
  ]);
}

// The Notifications region, and only one.
function theRegion(canvasElement: HTMLElement): HTMLElement {
  return within(canvasElement).getByRole('region', { name: REGION });
}

// Waits until the region shows these texts, from the top.
async function waitForSnackbars(
  canvasElement: HTMLElement,
  texts: string[],
): Promise<void> {
  await waitFor(async () => {
    await expect(readTexts(theRegion(canvasElement)), 'the snackbars').toEqual(
      texts,
    );
  });
}

function boxOf(element: Element): DOMRect {
  return element.getBoundingClientRect();
}

// The lines the element's text breaks into: a character left of the one before
// it starts the next line.
function linesOf(element: Element): string[] {
  const lines: string[] = [];
  let left = Number.POSITIVE_INFINITY;
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.textContent ?? '';
    for (let index = 0; index < text.length; index += 1) {
      const character = text.charAt(index);
      const range = document.createRange();
      range.setStart(node, index);
      range.setEnd(node, index + 1);
      const box = range.getBoundingClientRect();
      lines.push(
        box.left < left ? character : `${lines.pop() ?? ''}${character}`,
      );
      left = box.left;
    }
  }
  return lines.map((line) => line.trim());
}

// The lines the same text breaks into beside the element, at its width and in
// its font, under the given text-wrap.
function linesUnder(element: HTMLElement, textWrap: string): string[] {
  const probe = document.createElement('span');
  probe.textContent = element.textContent;
  probe.style.position = 'absolute';
  probe.style.width = `${String(boxOf(element).width)}px`;
  probe.style.fontSize = TEXT_SIZE;
  probe.style.setProperty('text-wrap', textWrap);
  element.parentElement?.append(probe);
  try {
    return linesOf(probe);
  } finally {
    probe.remove();
  }
}

const meta = {
  title: 'Features/CategoryMergeModal',
  component: CategoryMergeModal,
  parameters: { layout: 'fullscreen' },
  render: (args) => renderInProvider(<CategoryMergeModal {...args} />),
  args: { open: true, categoryId: GROCERIES, onClose: fn() },
  beforeEach: async () => {
    bridge = installFakeCategories(SAMPLE_CATEGORIES);
    await setViewport(PREVIEW.width, PREVIEW.height);
  },
} satisfies Meta<typeof CategoryMergeModal>;

export default meta;

type Story = StoryObj<typeof meta>;

// Closed, it renders nothing.
export const Closed: Story = {
  args: { open: false },
  play: async ({ canvasElement }) => {
    const holder = await within(canvasElement).findByTestId(HOLDER);
    await expect(holder.childNodes.length, 'nothing').toBe(0);
  },
};

// Groceries: the Modal titled "Delete “Groceries”" with its subtitle, the text
// with both counts, the field with none picked, Cancel, and Delete and merge
// disabled.
export const NonePicked: Story = {
  play: async ({ args, canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await expect(dialog.textContent, 'every text, in order').toBe(
      textsOf(TITLE, TEXT, GROCERIES),
    );
    await expect(within(dialog).getByText(SUBTITLE)).toBeVisible();
    await expect(within(dialog).getByText(TEXT)).toBeVisible();

    await expect(selectOf(dialog).value, 'none picked').toBe('');
    await expectField(canvasElement, dialog, 'none-picked');
    await expectButton(canvasElement, dialog, CANCEL, 'cancel');
    await expectButton(
      canvasElement,
      dialog,
      DELETE_AND_MERGE,
      'delete-disabled',
    );
    await expect(args.onClose).not.toHaveBeenCalled();
  },
};

// The options are every category but the deleted one, in list order: Cash and
// every kind among them. For Rent, Groceries is one of them and Rent is not.
export const Options: Story = {
  args: { categoryId: RENT },
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement, RENT_TITLE);
    await expect(
      [...selectOf(dialog).options].map(({ value, label }) => [value, label]),
    ).toEqual([
      ['', PLACEHOLDER],
      ...optionsWithout(RENT).map(({ value, label }) => [value, label]),
    ]);
    await expectField(canvasElement, dialog, 'rent-none-picked');
    await expect(dialog.textContent, 'every text, in order').toBe(
      textsOf(RENT_TITLE, RENT_TEXT, RENT),
    );
  },
};

// One transaction and one rule are written in the singular.
export const SingularCounts: Story = {
  beforeEach: () => {
    bridge = installFakeCategories(withCounts(1, 1));
  },
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await expect(within(dialog).getByText(SINGULAR_TEXT)).toBeVisible();
  },
};

// No transactions and no rules are written as 0, in the plural.
export const ZeroCounts: Story = {
  beforeEach: () => {
    bridge = installFakeCategories(withCounts(0, 0));
  },
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await expect(within(dialog).getByText(ZERO_TEXT)).toBeVisible();
  },
};

// Counts in the thousands are grouped, and make the text two lines long: it
// wraps pretty, so its last word does not stand alone. The lines are compared
// with those of the same text under the prototype's text-wrap, which differ
// from the default ones.
export const LongText: Story = {
  beforeEach: () => {
    bridge = installFakeCategories(withCounts(12345, 1000));
  },
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    const text = within(dialog).getByText(LONG_TEXT);
    await document.fonts.ready;
    const pretty = linesUnder(text, 'pretty');
    await expect(pretty, 'pretty breaks it elsewhere').not.toEqual(
      linesUnder(text, 'wrap'),
    );
    await expect(linesOf(text), 'the lines').toEqual(pretty);
  },
};

// The text is 14 px and muted, read with the pointer held off the dialog.
export const TextStyle: Story = {
  render: (args) => renderInProvider(<CategoryMergeModal {...args} />, true),
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    const text = within(dialog).getByText(TEXT);
    await expect(text.matches(':hover'), 'hovered').toBe(false);
    const style = getComputedStyle(text);
    await expect(style.color, 'colour').toBe(readComputedColour(TEXT_MUTED));
    await expect(style.fontSize, 'size').toBe(TEXT_SIZE);
  },
};

// The panel at the Modal's default width, its rows --space-4 apart: the text
// and the field over the full width, then the actions, --space-2 apart at the
// right.
export const Layout: Story = {
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    const panel = boxOf(dialog);
    await expect(panel.width, 'width').toBeCloseTo(WIDTH, 1);

    const text = boxOf(within(dialog).getByText(TEXT));
    const field = boxOf(fieldOf(dialog));
    await expect(text.left - panel.left, 'text: left').toBeCloseTo(INSET, 1);
    await expect(field.left - panel.left, 'field: left').toBeCloseTo(INSET, 1);
    await expect(panel.right - field.right, 'field: right').toBeCloseTo(
      INSET,
      1,
    );
    await expect(field.top - text.bottom, 'text to field').toBeCloseTo(
      ROW_GAP,
      1,
    );

    const cancel = boxOf(buttonOf(dialog, CANCEL));
    const merge = boxOf(buttonOf(dialog, DELETE_AND_MERGE));
    await expect(merge.top - field.bottom, 'field to actions').toBeCloseTo(
      ROW_GAP,
      1,
    );
    await expect(cancel.top, 'cancel beside delete').toBeCloseTo(merge.top, 1);
    await expect(merge.left - cancel.right, 'actions gap').toBeCloseTo(
      ACTIONS_GAP,
      1,
    );
    await expect(panel.right - merge.right, 'delete at the right').toBeCloseTo(
      INSET,
      1,
    );
    await expect(panel.bottom - merge.bottom, 'actions last').toBeCloseTo(
      INSET,
      1,
    );
  },
};

// A category of each kind can be picked; the select then shows its name with
// its colour as a swatch.
export const PickingAReplacement: Story = {
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    for (const id of PICKED) {
      await userEvent.selectOptions(selectOf(dialog), id);
      await expect(selectOf(dialog).value, 'the one picked').toBe(id);
      await expectField(canvasElement, dialog, `picked-${id}`);
    }
  },
};

// Delete and merge is disabled until a replacement is picked, and again once
// the placeholder is picked.
export const DeleteNeedsAReplacement: Story = {
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    const merge = buttonOf(dialog, DELETE_AND_MERGE);
    await expect(merge, 'none picked').toBeDisabled();

    await pickCash(dialog);
    await expect(merge, 'Cash picked').toBeEnabled();
    await expectButton(
      canvasElement,
      dialog,
      DELETE_AND_MERGE,
      'delete-enabled',
    );

    await userEvent.selectOptions(selectOf(dialog), PLACEHOLDER);
    await expect(selectOf(dialog).value, 'the placeholder picked').toBe('');
    await expect(merge, 'none picked again').toBeDisabled();
    await expectField(canvasElement, dialog, 'none-picked');
  },
};

// Cancel calls onClose and merges nothing.
export const Cancel: Story = {
  play: async ({ args, canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await pickCash(dialog);
    await userEvent.click(buttonOf(dialog, CANCEL));
    await expectClosedOnce(args.onClose);
  },
};

// The Modal's close button calls onClose and merges nothing.
export const CloseButton: Story = {
  play: async ({ args, canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await pickCash(dialog);
    await userEvent.click(buttonOf(dialog, CLOSE));
    await expectClosedOnce(args.onClose);
  },
};

// Esc calls onClose and merges nothing.
export const Escape: Story = {
  play: async ({ args, canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await pickCash(dialog);
    await userEvent.keyboard('{Escape}');
    await expectClosedOnce(args.onClose);
  },
};

// A click on the backdrop, outside the panel, calls onClose and merges
// nothing.
export const BackdropClick: Story = {
  play: async ({ args, canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await pickCash(dialog);
    const backdrop = document.elementFromPoint(CORNER, CORNER);
    if (backdrop === null) {
      throw new Error('nothing under the pointer');
    }
    await expect(backdrop.contains(dialog), 'behind the panel').toBe(true);
    await userEvent.click(backdrop);
    await expectClosedOnce(args.onClose);
  },
};

// A second opening starts with none picked.
export const ReopeningStartsAfresh: Story = {
  render: () => renderInProvider(<Reopening />),
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await pickCash(dialog);
    await userEvent.click(buttonOf(dialog, CANCEL));
    await expect(
      within(canvasElement).queryByRole('dialog'),
      'closed',
    ).toBeNull();

    await userEvent.click(
      within(canvasElement).getByRole('button', { name: OPEN_THE_DIALOG }),
    );
    const reopened = await findDialog(canvasElement);
    await expect(selectOf(reopened).value, 'none picked').toBe('');
    await expectField(canvasElement, reopened, 'none-picked');
    await expect(buttonOf(reopened, DELETE_AND_MERGE)).toBeDisabled();
  },
};

// Another categoryId starts with none picked: Cash, picked for Groceries, is
// not kept for Wohngeld.
export const SwitchingCategoryStartsAfresh: Story = {
  render: () => renderInProvider(<Switching />),
  play: async ({ canvasElement }) => {
    await expectNonePickedAfterSwitching(canvasElement, CASH);
  },
};

// The picked replacement becomes the deleted category: it is not kept as its
// own replacement.
export const SwitchingToThePickedCategoryStartsAfresh: Story = {
  render: () => renderInProvider(<Switching />),
  play: async ({ canvasElement }) => {
    await expectNonePickedAfterSwitching(canvasElement, WOHNGELD);
  },
};

// Delete and merge sends one categories:merge with the category's id and the
// picked replacement's. The re-read then removes the category, so the dialog
// is gone, and onClose is called all the same, once. No snackbar shows.
export const Merge: Story = {
  play: async ({ args, canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await pickCash(dialog);
    await userEvent.click(buttonOf(dialog, DELETE_AND_MERGE));

    await waitFor(async () => {
      await expect(args.onClose, 'onClose').toHaveBeenCalledTimes(1);
    });
    await pause(SETTLE_MS);
    await expect(args.onClose, 'onClose, only once').toHaveBeenCalledTimes(1);
    // Strict, so a field sent as undefined fails too.
    await expect(mergesSent(), 'one merge').toStrictEqual([MERGE_INTO_CASH]);
    await expect(channelsAsked(), 'the merge between two reads').toEqual([
      'categories:list',
      'categories:merge',
      'categories:list',
    ]);
    await expect(
      within(canvasElement).getByTestId(HOLDER).childNodes.length,
      'the dialog gone with its category',
    ).toBe(0);
    await expect(readTexts(theRegion(canvasElement)), 'no snackbar').toEqual(
      [],
    );
  },
};

// A rejected merge keeps the dialog open with its replacement and shows the
// error snackbar in the Notifications region: tone error, "Couldn't delete the
// category" and the close button only.
export const RejectedMerge: Story = {
  beforeEach: () => {
    bridge = installFakeCategories(SAMPLE_CATEGORIES, {
      failing: ['categories:merge'],
    });
  },
  play: async ({ args, canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await pickCash(dialog);
    await userEvent.click(buttonOf(dialog, DELETE_AND_MERGE));

    await waitForSnackbars(canvasElement, [MERGE_ERROR]);
    await expect(
      theRegion(canvasElement).isEqualNode(
        findReference(canvasElement, 'merge-error'),
      ),
      'the error snackbar, its title and a close button only',
    ).toBe(true);
    await expect(mergesSent(), 'one merge').toEqual([MERGE_INTO_CASH]);
    await expect(args.onClose, 'still open').not.toHaveBeenCalled();
    await expect(await findDialog(canvasElement), 'the same dialog').toBe(
      dialog,
    );
    await expect(selectOf(dialog).value, 'its replacement').toBe(CASH);
    await expectField(canvasElement, dialog, 'picked-cash');
    await expect(buttonOf(dialog, DELETE_AND_MERGE)).toBeEnabled();
  },
};

// A rejected merge, then a successful one: the error takes the place of an
// earlier one under its key, the success removes it, and the other snackbars
// shown beside it stay.
export const MergeAfterRejectedMerge: Story = {
  render: (args) =>
    renderInProvider(
      <>
        <OtherSnackbars />
        <CategoryMergeModal {...args} />
      </>,
    ),
  beforeEach: () => {
    bridge = installFakeCategories(SAMPLE_CATEGORIES, {
      failing: ['categories:merge'],
    });
  },
  play: async ({ args, canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await userEvent.click(
      within(canvasElement).getByRole('button', { name: SHOW_OTHERS }),
    );
    await waitForSnackbars(canvasElement, [
      OTHER_TITLE,
      OTHER_KEYED_TITLE,
      EARLIER_TITLE,
    ]);
    await pickCash(dialog);
    await userEvent.click(buttonOf(dialog, DELETE_AND_MERGE));
    await waitForSnackbars(canvasElement, [
      OTHER_TITLE,
      OTHER_KEYED_TITLE,
      MERGE_ERROR,
    ]);
    await expect(args.onClose, 'still open').not.toHaveBeenCalled();

    // The next merge succeeds.
    bridge = installFakeCategories(SAMPLE_CATEGORIES);
    await userEvent.click(buttonOf(dialog, DELETE_AND_MERGE));

    await waitFor(async () => {
      await expect(args.onClose, 'onClose').toHaveBeenCalledTimes(1);
    });
    await expect(mergesSent(), 'one successful merge').toEqual([
      MERGE_INTO_CASH,
    ]);
    await waitForSnackbars(canvasElement, [OTHER_TITLE, OTHER_KEYED_TITLE]);
  },
};

// While the merge is pending, a second press of Delete and merge sends no
// second request, and nothing on screen changes.
export const SecondPressWhilePending: Story = {
  beforeEach: () => {
    bridge = installFakeCategories(SAMPLE_CATEGORIES, {
      pending: ['categories:merge'],
    });
  },
  play: async ({ args, canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await pickCash(dialog);
    const before = dialog.cloneNode(true);

    await userEvent.click(buttonOf(dialog, DELETE_AND_MERGE));
    await waitFor(async () => {
      await expect(mergesSent(), 'the merge sent').toEqual([MERGE_INTO_CASH]);
    });
    await userEvent.click(buttonOf(dialog, DELETE_AND_MERGE));
    await pause(SETTLE_MS);

    await expect(mergesSent(), 'no second request').toEqual([MERGE_INTO_CASH]);
    await expect(dialog.isEqualNode(before), 'nothing on screen changed').toBe(
      true,
    );
    await expect(selectOf(dialog).value, 'its replacement').toBe(CASH);
    await expect(args.onClose, 'still open').not.toHaveBeenCalled();
    await expect(readTexts(theRegion(canvasElement)), 'no snackbar').toEqual(
      [],
    );
  },
};

// An id that names no category renders nothing.
export const UnknownCategory: Story = {
  args: { categoryId: UNKNOWN_ID },
  play: async ({ canvasElement }) => {
    const holder = await within(canvasElement).findByTestId(HOLDER);
    await expect(holder.childNodes.length, 'nothing').toBe(0);
  },
};

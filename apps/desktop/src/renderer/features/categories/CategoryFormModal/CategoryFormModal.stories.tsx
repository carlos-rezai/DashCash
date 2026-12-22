import type {
  Category,
  CategoryDraft,
  CategoryUpdate,
} from '@dashcash/contract';
import { useState, type ComponentProps, type ReactNode } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { FormField } from '../../../components/FormField/FormField.tsx';
import { SnackbarHost } from '../../../components/SnackbarHost/SnackbarHost.tsx';
import {
  SnackbarsProvider,
  useSnackbars,
} from '../../../hooks/useSnackbars/useSnackbars.tsx';
import { Button } from '../../../primitives/Button/Button.tsx';
import { Input } from '../../../primitives/Input/Input.tsx';
import { Segmented } from '../../../primitives/Segmented/Segmented.tsx';
import { cloneWithoutIds } from '../../../test-support/cloneWithoutIds/cloneWithoutIds.ts';
import type { FakeBridge } from '../../../test-support/fakeBridge/fakeBridge.ts';
import {
  ALL_COLOURS_TAKEN,
  installFakeCategories,
  SAMPLE_CATEGORIES,
} from '../../../test-support/fakeCategories/fakeCategories.ts';
import { findReference } from '../../../test-support/findReference/findReference.ts';
import { readTexts } from '../../../test-support/readTexts/readTexts.ts';
import { setViewport } from '../../../test-support/setViewport/setViewport.ts';
import { takeElementAt } from '../../../test-support/takeElementAt/takeElementAt.ts';
import { ColourPicker } from '../ColourPicker/ColourPicker.tsx';
import {
  CategoriesProvider,
  useCategories,
} from '../useCategories/useCategories.tsx';
import { CategoryFormModal } from './CategoryFormModal.tsx';

// CategoryList.dc.html's preview frame.
const PREVIEW = { width: 560, height: 800 };

// The first Modal of CategoryList.dc.html, at the Modal's default width: 460
// px with a 1 px outline and --space-6 inside it (20.4 px at 0.85x density),
// --space-4 between its rows, and --space-2 between its two actions.
const WIDTH = 460;
const INSET = 1 + 20.4;
const ROW_GAP = 13.6;
const ACTIONS_GAP = 6.8;
// Segmented.dc.html at its default size, inside a 1 px border.
const SEGMENTED_HEIGHT = 28;
const SEGMENTED_BORDER = 1;
// How far inside the window's corner the backdrop is clicked.
const CORNER = 4;

// The copy of CategoryList.dc.html, verbatim.
const TITLE = 'New category';
const NAME = 'Name';
const COLOUR = 'Colour';
const KIND = 'Kind';
const CROSSED_OUT_HINT =
  'Crossed-out colours are taken; deleting a category frees its colour.';
const SHARING_WITH_GIFTS = 'All 40 colours are in use. Sharing with Gifts.';
const SHARING_WITH_INSURANCE =
  'All 40 colours are in use. Sharing with Insurance.';
const CANCEL = 'Cancel';
const CREATE = 'Create';
const CLOSE = 'Close';
const RENAME_TITLE = 'Rename category';
const SAVE = 'Save';

// The three kinds in their order, written out from the prototype.
const KIND_OPTIONS = [
  { value: 'variable', label: 'Variable' },
  { value: 'fixed', label: 'Fixed' },
  { value: 'income', label: 'Income' },
];
const KIND_LABELS = ['Variable', 'Fixed', 'Income'];

// ColourPicker's names: the first Free colour beside the samples, preselected,
// and another free one.
const COLOUR_18_SELECTED = 'Colour 18 (selected)';
const COLOUR_18 = 'Colour 18';
const COLOUR_27_SELECTED = 'Colour 27 (selected)';
const COLOUR_27 = 'Colour 27';

// The renamed sample, Rent, neither the first category nor of the default
// kind, and its own colour as ColourPicker names it; and an id that names no
// category.
const RENT = 'rent';
const RENT_NAME = 'Rent';
const COLOUR_11_SELECTED = 'Colour 11 (selected)';
const COLOUR_11 = 'Colour 11';
const UNKNOWN_ID = 'invented-unknown';

// An invented category that shares Rent's colour.
const TWIN: Category = {
  id: 'invented-twin',
  name: 'Invented Twin',
  colour: 11,
  kind: 'variable',
  builtIn: false,
  transactionCount: 20,
  ruleCount: 0,
};
const SHARING_WITH_TWIN =
  'All 40 colours are in use. Sharing with Invented Twin.';

// Invented entries a user types.
const TYPED_NAME = 'Invented Books';
const BLANK_NAME = '   ';
const SPACED_NAME = '  Invented Books ';

// The Notifications region SnackbarHost renders, and the errors a rejected
// create and a rejected update show there, with their keys.
const REGION = 'Notifications';
const CREATE_ERROR = "Couldn't create the category";
const CREATE_ERROR_KEY = 'categories-create';
const UPDATE_ERROR = "Couldn't save the changes";
const UPDATE_ERROR_KEY = 'categories-update';

// Three other invented snackbars: one without a key, one under a key of its
// own, and an earlier error under the write's key, and the button that shows
// them.
const OTHER_TITLE = 'Invented notice';
const OTHER_KEYED_TITLE = 'Invented warning';
const OTHER_KEY = 'invented-other';
const EARLIER_TITLE = 'Invented earlier error';
const SHOW_OTHERS = 'Show the other snackbars';

// How long a story gives the page to answer before it checks that nothing
// more happened.
const SETTLE_MS = 50;

// The opener the reopening Story renders beside the form.
const OPEN_THE_FORM = 'Open the form';

// The two openers the switching Story renders beside the form.
const RENAME_PETS = 'Rename Pets instead';
const CREATE_INSTEAD = 'Create one instead';

// Holds what the modal renders, once the categories are ready.
const HOLDER = 'holder';

type CategoryFormModalProps = ComponentProps<typeof CategoryFormModal>;

function noop(): void {
  // A reference control is never changed.
}

// The Fake bridge of the running story.
let bridge: FakeBridge | undefined;

function channelsAsked(): string[] {
  return (bridge?.requests ?? []).map((request) => request.channel);
}

// What the Fake bridge received on the Channel, in order.
function sentOn(channel: string): unknown[] {
  return (bridge?.requests ?? [])
    .filter((request) => request.channel === channel)
    .map((request) => request.request);
}

function draftsSent(): unknown[] {
  return sentOn('categories:create');
}

function updatesSent(): unknown[] {
  return sentOn('categories:update');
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

// A button that shows the three other snackbars, the earlier error under the
// given key.
function OtherSnackbars({ earlierKey }: { earlierKey: string }) {
  const { notify } = useSnackbars();
  return (
    <button
      type="button"
      onClick={() => {
        notify({ tone: 'info', title: OTHER_TITLE });
        notify({ key: OTHER_KEY, tone: 'warning', title: OTHER_KEYED_TITLE });
        notify({ key: earlierKey, tone: 'error', title: EARLIER_TITLE });
      }}
    >
      {SHOW_OTHERS}
    </button>
  );
}

// What CategoryList.dc.html draws the form from, for the comparison; never
// shown.
function References() {
  const references: [string, ReactNode][] = [
    [
      'name',
      <FormField label={NAME}>
        <Input value="" onChange={noop} />
      </FormField>,
    ],
    [
      'colour',
      <FormField label={COLOUR} hint={CROSSED_OUT_HINT}>
        <ColourPicker
          value={18}
          categories={SAMPLE_CATEGORIES}
          onChange={noop}
        />
      </FormField>,
    ],
    [
      'colour-all-taken',
      <FormField label={COLOUR} hint={SHARING_WITH_GIFTS}>
        <ColourPicker
          value={9}
          categories={ALL_COLOURS_TAKEN}
          onChange={noop}
        />
      </FormField>,
    ],
    [
      'kinds',
      <Segmented value="variable" options={KIND_OPTIONS} onChange={noop} />,
    ],
    ['cancel', <Button variant="secondary" label={CANCEL} />],
    [
      'create-disabled',
      <Button variant="primary" icon="check" label={CREATE} disabled />,
    ],
    [
      'create-enabled',
      <Button variant="primary" icon="check" label={CREATE} />,
    ],
    [
      'rename-name',
      <FormField label={NAME}>
        <Input value={RENT_NAME} onChange={noop} />
      </FormField>,
    ],
    [
      'rename-colour',
      <FormField label={COLOUR} hint={CROSSED_OUT_HINT}>
        <ColourPicker
          value={11}
          categories={SAMPLE_CATEGORIES}
          exceptId={RENT}
          onChange={noop}
        />
      </FormField>,
    ],
    [
      'save-disabled',
      <Button variant="primary" icon="check" label={SAVE} disabled />,
    ],
    ['save-enabled', <Button variant="primary" icon="check" label={SAVE} />],
    [
      'create-error',
      <SnackbarHost
        items={[{ id: 'create-error', tone: 'error', title: CREATE_ERROR }]}
        onDismiss={noop}
      />,
    ],
    [
      'update-error',
      <SnackbarHost
        items={[{ id: 'update-error', tone: 'error', title: UPDATE_ERROR }]}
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

// Its content once the categories are read, as CategoryList, which will own
// the modal, renders nothing before.
function WhenReady({ children }: { children: ReactNode }) {
  const { status } = useCategories();
  return status === 'ready' ? <div data-testid={HOLDER}>{children}</div> : null;
}

function renderInProvider(content: ReactNode) {
  return (
    <SnackbarsProvider>
      <CategoriesProvider>
        <WhenReady>{content}</WhenReady>
        <References />
      </CategoriesProvider>
      <Notifications />
    </SnackbarsProvider>
  );
}

// A form that the opener beside it opens again once Cancel has closed it.
function Reopening({ categoryId }: { categoryId?: string }) {
  const [open, setOpen] = useState(true);
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
        }}
      >
        {OPEN_THE_FORM}
      </button>
      <CategoryFormModal
        open={open}
        categoryId={categoryId}
        onClose={() => {
          setOpen(false);
        }}
      />
    </>
  );
}

// A rename form for Rent whose categoryId the openers beside it change: to
// Pets, or to none.
function Switching() {
  const [categoryId, setCategoryId] = useState(RENT);
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setCategoryId('pets');
        }}
      >
        {RENAME_PETS}
      </button>
      <button
        type="button"
        onClick={() => {
          setCategoryId('');
        }}
      >
        {CREATE_INSTEAD}
      </button>
      <CategoryFormModal open categoryId={categoryId} onClose={noop} />
    </>
  );
}

// The open form, named by its title.
async function findDialog(
  canvasElement: HTMLElement,
  title = TITLE,
): Promise<HTMLElement> {
  return within(canvasElement).findByRole('dialog', { name: title });
}

// The FormField whose label reads the text: the label's frame.
function fieldOf(dialog: HTMLElement, label: string): HTMLElement {
  const frame = within(dialog).getByText(label, {
    selector: 'label',
  }).parentElement;
  if (frame === null) {
    throw new Error(`no field ${label}`);
  }
  return frame;
}

function nameInputOf(dialog: HTMLElement): HTMLInputElement {
  return within(dialog).getByLabelText<HTMLInputElement>(NAME);
}

function buttonOf(dialog: HTMLElement, name: string): HTMLButtonElement {
  return within(dialog).getByRole<HTMLButtonElement>('button', { name });
}

function groupOf(dialog: HTMLElement): HTMLElement {
  return within(fieldOf(dialog, KIND)).getByRole('radiogroup');
}

function radiosOf(dialog: HTMLElement): HTMLElement[] {
  return within(groupOf(dialog)).getAllByRole('radio');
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
  label: string,
  testId: string,
): Promise<void> {
  await expect(
    withoutLinks(fieldOf(dialog, label)).isEqualNode(
      withoutLinks(findReference(canvasElement, testId)),
    ),
    `the ${label} field as CategoryList.dc.html draws it`,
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

type RenameValues = { name: string; colours: string[] };
type Values = RenameValues & { kinds: string[] };

// The values both forms hold, as the user sees them: the name and the names of
// the pressed colours.
function readRenameValues(dialog: HTMLElement): RenameValues {
  return {
    name: nameInputOf(dialog).value,
    colours: within(fieldOf(dialog, COLOUR))
      .getAllByRole<HTMLButtonElement>('button')
      .filter((button) => button.getAttribute('aria-pressed') === 'true')
      .map((button) => button.title),
  };
}

// The create form's values: those, and the labels of the checked kinds.
function readValues(dialog: HTMLElement): Values {
  return {
    ...readRenameValues(dialog),
    kinds: radiosOf(dialog)
      .filter((radio) => radio.getAttribute('aria-checked') === 'true')
      .map((radio) => radio.textContent),
  };
}

const DEFAULTS: Values = {
  name: '',
  colours: [COLOUR_18_SELECTED],
  kinds: ['Variable'],
};

// Enters a name, another colour and another kind.
async function fillIn(dialog: HTMLElement): Promise<void> {
  await userEvent.type(nameInputOf(dialog), TYPED_NAME);
  await userEvent.click(buttonOf(dialog, COLOUR_27));
  await userEvent.click(takeElementAt(radiosOf(dialog), 2));
  await expect(readValues(dialog), 'the values entered').toEqual({
    name: TYPED_NAME,
    colours: [COLOUR_27_SELECTED],
    kinds: ['Income'],
  });
}

// Rent as it is stored, as the rename form shows it.
const RENT_VALUES: RenameValues = {
  name: RENT_NAME,
  colours: [COLOUR_11_SELECTED],
};

// What editRent enters, as the form shows it.
const EDITED_VALUES: RenameValues = {
  name: TYPED_NAME,
  colours: [COLOUR_27_SELECTED],
};

// What editRent enters, as the Channel gets it: no kind.
const EDITED_UPDATE: CategoryUpdate = {
  id: RENT,
  name: TYPED_NAME,
  colour: 27,
};

// Enters another name and another colour in the rename form.
async function editRent(dialog: HTMLElement): Promise<void> {
  await userEvent.clear(nameInputOf(dialog));
  await userEvent.type(nameInputOf(dialog), TYPED_NAME);
  await userEvent.click(buttonOf(dialog, COLOUR_27));
  await expect(readRenameValues(dialog), 'the values entered').toEqual(
    EDITED_VALUES,
  );
}

// One call of onClose, and no request but the list.
async function expectClosedOnce(
  onClose: CategoryFormModalProps['onClose'],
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

// What fillIn enters, as the Channel gets it.
const FILLED_DRAFT: CategoryDraft = {
  name: TYPED_NAME,
  colour: 27,
  kind: 'income',
};

// What fillIn enters, as the form shows it.
const FILLED_VALUES: Values = {
  name: TYPED_NAME,
  colours: [COLOUR_27_SELECTED],
  kinds: ['Income'],
};

function boxOf(element: Element): DOMRect {
  return element.getBoundingClientRect();
}

const meta = {
  title: 'Features/CategoryFormModal',
  component: CategoryFormModal,
  parameters: { layout: 'fullscreen' },
  render: (args) => renderInProvider(<CategoryFormModal {...args} />),
  args: { open: true, onClose: fn() },
  beforeEach: async () => {
    bridge = installFakeCategories(SAMPLE_CATEGORIES);
    await setViewport(PREVIEW.width, PREVIEW.height);
  },
} satisfies Meta<typeof CategoryFormModal>;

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

// A new category: the Modal titled "New category" without a subtitle; Name
// empty without a placeholder; Colour over the samples with the first Free
// colour, 18, and the crossed-out hint; Kind with its three labels in order,
// Variable checked; Cancel, and Create disabled.
export const Defaults: Story = {
  play: async ({ args, canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await expect(readTexts(dialog), 'every text, in order').toEqual([
      TITLE,
      NAME,
      COLOUR,
      CROSSED_OUT_HINT,
      KIND,
      ...KIND_LABELS,
      CANCEL,
      CREATE,
    ]);
    await expect(readValues(dialog)).toEqual(DEFAULTS);
    await expect(nameInputOf(dialog).placeholder, 'no placeholder').toBe('');

    await expectField(canvasElement, dialog, NAME, 'name');
    await expectField(canvasElement, dialog, COLOUR, 'colour');
    const drawnKinds = findReference(canvasElement, 'kinds').children;
    for (const [index, radio] of radiosOf(dialog).entries()) {
      await expect(
        radio.isEqualNode(takeElementAt([...drawnKinds], index)),
        `${radio.textContent} as Segmented.dc.html draws it`,
      ).toBe(true);
    }
    await expectButton(canvasElement, dialog, CANCEL, 'cancel');
    await expectButton(canvasElement, dialog, CREATE, 'create-disabled');
    await expect(args.onClose).not.toHaveBeenCalled();
  },
};

// The panel at the Modal's default width, its rows --space-4 apart: the three
// fields over the full width, then the actions, --space-2 apart at the right.
// The Kind control is as wide as its options, not as its field.
export const Layout: Story = {
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    const panel = boxOf(dialog);
    await expect(panel.width, 'width').toBeCloseTo(WIDTH, 1);

    const name = boxOf(fieldOf(dialog, NAME));
    const colour = boxOf(fieldOf(dialog, COLOUR));
    const kind = boxOf(fieldOf(dialog, KIND));
    for (const [label, field] of [
      [NAME, name],
      [COLOUR, colour],
      [KIND, kind],
    ] as const) {
      await expect(field.left - panel.left, `${label}: left`).toBeCloseTo(
        INSET,
        1,
      );
      await expect(panel.right - field.right, `${label}: right`).toBeCloseTo(
        INSET,
        1,
      );
    }
    await expect(colour.top - name.bottom, 'name to colour').toBeCloseTo(
      ROW_GAP,
      1,
    );
    await expect(kind.top - colour.bottom, 'colour to kind').toBeCloseTo(
      ROW_GAP,
      1,
    );

    const group = boxOf(groupOf(dialog));
    const lastKind = boxOf(takeElementAt(radiosOf(dialog), 2));
    await expect(group.height, 'the default size').toBeCloseTo(
      SEGMENTED_HEIGHT,
      1,
    );
    await expect(group.left, 'the kinds at the left').toBeCloseTo(kind.left, 1);
    await expect(
      group.right - lastKind.right,
      'only the border after the last kind',
    ).toBeCloseTo(SEGMENTED_BORDER, 1);

    const cancel = boxOf(buttonOf(dialog, CANCEL));
    const create = boxOf(buttonOf(dialog, CREATE));
    await expect(create.top - kind.bottom, 'kind to actions').toBeCloseTo(
      ROW_GAP,
      1,
    );
    await expect(cancel.top, 'cancel beside create').toBeCloseTo(create.top, 1);
    await expect(create.left - cancel.right, 'actions gap').toBeCloseTo(
      ACTIONS_GAP,
      1,
    );
    await expect(panel.right - create.right, 'create at the right').toBeCloseTo(
      INSET,
      1,
    );
    await expect(panel.bottom - create.bottom, 'actions last').toBeCloseTo(
      INSET,
      1,
    );
  },
};

// Each kind can be picked, and only the picked one is checked.
export const PickingEachKind: Story = {
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    for (const [index, label] of [
      [1, 'Fixed'],
      [2, 'Income'],
      [0, 'Variable'],
    ] as const) {
      await userEvent.click(takeElementAt(radiosOf(dialog), index));
      await expect(readValues(dialog), label).toEqual({
        ...DEFAULTS,
        kinds: [label],
      });
    }
  },
};

// Another free colour picked takes the place of the preselected one, which is
// free again; the hint stays.
export const PickingAnotherColour: Story = {
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await userEvent.click(buttonOf(dialog, COLOUR_27));
    await expect(readValues(dialog)).toEqual({
      ...DEFAULTS,
      colours: [COLOUR_27_SELECTED],
    });
    await expect(buttonOf(dialog, COLOUR_18), 'free again').toBeEnabled();
    await expect(
      within(fieldOf(dialog, COLOUR)).getByText(CROSSED_OUT_HINT),
    ).toBeVisible();
  },
};

// With all 40 colours taken, the colour of the category with the fewest
// transactions, Gifts, is preselected; the hint names the owner of the value,
// and follows the pick.
export const AllColoursTaken: Story = {
  beforeEach: () => {
    bridge = installFakeCategories(ALL_COLOURS_TAKEN);
  },
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await expect(readValues(dialog)).toEqual({
      ...DEFAULTS,
      colours: ['Used by Gifts'],
    });
    await expectField(canvasElement, dialog, COLOUR, 'colour-all-taken');
    const field = within(fieldOf(dialog, COLOUR));
    await expect(field.getByText(SHARING_WITH_GIFTS)).toBeVisible();

    await userEvent.click(buttonOf(dialog, 'Used by Insurance'));
    await expect(readValues(dialog)).toEqual({
      ...DEFAULTS,
      colours: ['Used by Insurance'],
    });
    await expect(field.getByText(SHARING_WITH_INSURANCE)).toBeVisible();
    await expect(field.queryByText(SHARING_WITH_GIFTS), 'one hint').toBeNull();
  },
};

// Create is disabled while the name is empty or only spaces, and enabled for a
// name.
export const CreateNeedsAName: Story = {
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    const name = nameInputOf(dialog);
    const create = buttonOf(dialog, CREATE);
    await expect(create, 'no name').toBeDisabled();

    await userEvent.type(name, BLANK_NAME);
    await expect(name.value, 'the spaces typed').toBe(BLANK_NAME);
    await expect(create, 'only spaces').toBeDisabled();

    await userEvent.clear(name);
    await userEvent.type(name, TYPED_NAME);
    await expect(create, 'a name').toBeEnabled();
    await expectButton(canvasElement, dialog, CREATE, 'create-enabled');

    await userEvent.clear(name);
    await expect(create, 'no name again').toBeDisabled();
  },
};

// Cancel calls onClose and creates nothing.
export const Cancel: Story = {
  play: async ({ args, canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await fillIn(dialog);
    await userEvent.click(buttonOf(dialog, CANCEL));
    await expectClosedOnce(args.onClose);
  },
};

// The Modal's close button calls onClose and creates nothing.
export const CloseButton: Story = {
  play: async ({ args, canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await fillIn(dialog);
    await userEvent.click(buttonOf(dialog, CLOSE));
    await expectClosedOnce(args.onClose);
  },
};

// Esc calls onClose and creates nothing.
export const Escape: Story = {
  play: async ({ args, canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await fillIn(dialog);
    await userEvent.keyboard('{Escape}');
    await expectClosedOnce(args.onClose);
  },
};

// A click on the backdrop, outside the panel, calls onClose and creates
// nothing.
export const BackdropClick: Story = {
  play: async ({ args, canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await fillIn(dialog);
    const backdrop = document.elementFromPoint(CORNER, CORNER);
    if (backdrop === null) {
      throw new Error('nothing under the pointer');
    }
    await expect(backdrop.contains(dialog), 'behind the panel').toBe(true);
    await userEvent.click(backdrop);
    await expectClosedOnce(args.onClose);
  },
};

// A second opening starts afresh: no name, the first Free colour, Variable.
export const ReopeningStartsAfresh: Story = {
  render: () => renderInProvider(<Reopening />),
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await fillIn(dialog);
    await userEvent.click(buttonOf(dialog, CANCEL));
    await expect(
      within(canvasElement).queryByRole('dialog'),
      'closed',
    ).toBeNull();

    await userEvent.click(
      within(canvasElement).getByRole('button', { name: OPEN_THE_FORM }),
    );
    const reopened = await findDialog(canvasElement);
    await expect(readValues(reopened)).toEqual(DEFAULTS);
    await expect(buttonOf(reopened, CREATE)).toBeDisabled();
  },
};

// Create sends one categories:create with the draft: the trimmed name, the
// picked colour and the picked kind; then it calls onClose once. No snackbar
// shows.
export const Save: Story = {
  play: async ({ args, canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await userEvent.type(nameInputOf(dialog), SPACED_NAME);
    await userEvent.click(buttonOf(dialog, COLOUR_27));
    await userEvent.click(takeElementAt(radiosOf(dialog), 2));
    await userEvent.click(buttonOf(dialog, CREATE));

    await waitFor(async () => {
      await expect(args.onClose, 'onClose').toHaveBeenCalledTimes(1);
    });
    await expect(draftsSent(), 'one create with the draft').toEqual([
      FILLED_DRAFT,
    ]);
    await expect(readTexts(theRegion(canvasElement)), 'no snackbar').toEqual(
      [],
    );
  },
};

// A rejected create keeps the form open as entered and shows the error
// snackbar in the Notifications region: tone error, "Couldn't create the
// category" and the close button only.
export const RejectedSave: Story = {
  beforeEach: () => {
    bridge = installFakeCategories(SAMPLE_CATEGORIES, {
      failing: ['categories:create'],
    });
  },
  play: async ({ args, canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await fillIn(dialog);
    await userEvent.click(buttonOf(dialog, CREATE));

    await waitForSnackbars(canvasElement, [CREATE_ERROR]);
    await expect(
      theRegion(canvasElement).isEqualNode(
        findReference(canvasElement, 'create-error'),
      ),
      'the error snackbar, its title and a close button only',
    ).toBe(true);
    await expect(draftsSent(), 'one create').toEqual([FILLED_DRAFT]);
    await expect(args.onClose, 'still open').not.toHaveBeenCalled();
    await expect(await findDialog(canvasElement), 'the same form').toBe(dialog);
    await expect(readValues(dialog), 'as entered').toEqual(FILLED_VALUES);
    await expect(buttonOf(dialog, CREATE)).toBeEnabled();
  },
};

// A rejected create, then a successful one: the error takes the place of an
// earlier one under its key, the success removes it, and the other snackbars
// shown beside it stay.
export const SaveAfterRejectedSave: Story = {
  render: (args) =>
    renderInProvider(
      <>
        <OtherSnackbars earlierKey={CREATE_ERROR_KEY} />
        <CategoryFormModal {...args} />
      </>,
    ),
  beforeEach: () => {
    bridge = installFakeCategories(SAMPLE_CATEGORIES, {
      failing: ['categories:create'],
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
    await fillIn(dialog);
    await userEvent.click(buttonOf(dialog, CREATE));
    await waitForSnackbars(canvasElement, [
      OTHER_TITLE,
      OTHER_KEYED_TITLE,
      CREATE_ERROR,
    ]);
    await expect(args.onClose, 'still open').not.toHaveBeenCalled();

    // The next create succeeds.
    bridge = installFakeCategories(SAMPLE_CATEGORIES);
    await userEvent.click(buttonOf(dialog, CREATE));

    await waitFor(async () => {
      await expect(args.onClose, 'onClose').toHaveBeenCalledTimes(1);
    });
    await expect(draftsSent(), 'one successful create').toEqual([FILLED_DRAFT]);
    await waitForSnackbars(canvasElement, [OTHER_TITLE, OTHER_KEYED_TITLE]);
  },
};

// While the create is pending, a second press of Create sends no second
// request, and nothing on screen changes.
export const SecondPressWhilePending: Story = {
  beforeEach: () => {
    bridge = installFakeCategories(SAMPLE_CATEGORIES, {
      pending: ['categories:create'],
    });
  },
  play: async ({ args, canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await fillIn(dialog);
    const before = dialog.cloneNode(true);

    await userEvent.click(buttonOf(dialog, CREATE));
    await waitFor(async () => {
      await expect(draftsSent(), 'the create sent').toEqual([FILLED_DRAFT]);
    });
    await userEvent.click(buttonOf(dialog, CREATE));
    await pause(SETTLE_MS);

    await expect(draftsSent(), 'no second request').toEqual([FILLED_DRAFT]);
    await expect(dialog.isEqualNode(before), 'nothing on screen changed').toBe(
      true,
    );
    await expect(readValues(dialog)).toEqual(FILLED_VALUES);
    await expect(args.onClose, 'still open').not.toHaveBeenCalled();
    await expect(readTexts(theRegion(canvasElement)), 'no snackbar').toEqual(
      [],
    );
  },
};

// An empty categoryId is no categoryId: the create form.
export const EmptyCategoryId: Story = {
  args: { categoryId: '' },
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await expect(readValues(dialog)).toEqual(DEFAULTS);
    await expect(buttonOf(dialog, CREATE)).toBeDisabled();
  },
};

// A stored category: the Modal titled "Rename category", Name and Colour
// filled with its own, no Kind; Cancel, and Save enabled.
export const Rename: Story = {
  args: { categoryId: RENT },
  play: async ({ args, canvasElement }) => {
    const dialog = await findDialog(canvasElement, RENAME_TITLE);
    await expect(readTexts(dialog), 'every text, in order').toEqual([
      RENAME_TITLE,
      NAME,
      COLOUR,
      CROSSED_OUT_HINT,
      CANCEL,
      SAVE,
    ]);
    await expect(readRenameValues(dialog)).toEqual(RENT_VALUES);
    await expectField(canvasElement, dialog, NAME, 'rename-name');
    await expectField(canvasElement, dialog, COLOUR, 'rename-colour');
    await expectButton(canvasElement, dialog, CANCEL, 'cancel');
    await expectButton(canvasElement, dialog, SAVE, 'save-enabled');
    await expect(args.onClose).not.toHaveBeenCalled();
  },
};

// The category's own colour stays free after another was picked, and can be
// picked again.
export const RenameOwnColourStaysFree: Story = {
  args: { categoryId: RENT },
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement, RENAME_TITLE);
    await userEvent.click(buttonOf(dialog, COLOUR_27));
    await expect(readRenameValues(dialog), 'another colour').toEqual({
      ...RENT_VALUES,
      colours: [COLOUR_27_SELECTED],
    });

    const own = buttonOf(dialog, COLOUR_11);
    await expect(own, 'its own colour').toBeEnabled();
    await userEvent.click(own);
    await expect(readRenameValues(dialog), 'its own again').toEqual(
      RENT_VALUES,
    );
  },
};

// With all 40 colours taken, the category's own is free: the crossed-out hint
// stays, and the others' colours cannot be picked.
export const RenameAllColoursTaken: Story = {
  args: { categoryId: RENT },
  beforeEach: () => {
    bridge = installFakeCategories(ALL_COLOURS_TAKEN);
  },
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement, RENAME_TITLE);
    await expect(readRenameValues(dialog)).toEqual(RENT_VALUES);
    await expect(
      within(fieldOf(dialog, COLOUR)).getByText(CROSSED_OUT_HINT),
    ).toBeVisible();
    await expect(
      buttonOf(dialog, 'Used by Gifts'),
      "another's colour",
    ).toBeDisabled();
  },
};

// With all 40 colours taken by other categories, the hint names the other
// owner of the shared colour, never the category itself.
export const RenameSharedColour: Story = {
  args: { categoryId: RENT },
  beforeEach: () => {
    bridge = installFakeCategories([...ALL_COLOURS_TAKEN, TWIN]);
  },
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement, RENAME_TITLE);
    await expect(
      within(fieldOf(dialog, COLOUR)).getByText(SHARING_WITH_TWIN),
    ).toBeVisible();
  },
};

// Save is disabled while the name is empty or only spaces, and enabled for a
// name.
export const SaveNeedsAName: Story = {
  args: { categoryId: RENT },
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement, RENAME_TITLE);
    const name = nameInputOf(dialog);
    const save = buttonOf(dialog, SAVE);
    await expect(save, 'the stored name').toBeEnabled();

    await userEvent.clear(name);
    await expect(save, 'no name').toBeDisabled();
    await expectButton(canvasElement, dialog, SAVE, 'save-disabled');

    await userEvent.type(name, BLANK_NAME);
    await expect(name.value, 'the spaces typed').toBe(BLANK_NAME);
    await expect(save, 'only spaces').toBeDisabled();

    await userEvent.type(name, TYPED_NAME);
    await expect(save, 'a name').toBeEnabled();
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

// A second opening starts from the category's stored values.
export const RenameReopeningStartsAfresh: Story = {
  render: () => renderInProvider(<Reopening categoryId={RENT} />),
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement, RENAME_TITLE);
    await editRent(dialog);
    await userEvent.click(buttonOf(dialog, CANCEL));
    await expect(
      within(canvasElement).queryByRole('dialog'),
      'closed',
    ).toBeNull();

    await userEvent.click(
      within(canvasElement).getByRole('button', { name: OPEN_THE_FORM }),
    );
    const reopened = await findDialog(canvasElement, RENAME_TITLE);
    await expect(readRenameValues(reopened)).toEqual(RENT_VALUES);
  },
};

// Another categoryId fills the form afresh: from Rent, edited, to Pets, then
// to the create form for none.
export const SwitchingCategoryStartsAfresh: Story = {
  render: () => renderInProvider(<Switching />),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await editRent(await findDialog(canvasElement, RENAME_TITLE));

    await userEvent.click(canvas.getByRole('button', { name: RENAME_PETS }));
    await expect(
      readRenameValues(await findDialog(canvasElement, RENAME_TITLE)),
      'Pets as stored',
    ).toEqual({ name: 'Pets', colours: ['Colour 5 (selected)'] });

    await userEvent.click(canvas.getByRole('button', { name: CREATE_INSTEAD }));
    await expect(
      readValues(await findDialog(canvasElement)),
      'the create defaults',
    ).toEqual(DEFAULTS);
  },
};

// Save sends one categories:update with the category's id, the trimmed name and
// the picked colour, without a kind, and never a create; then it calls onClose
// once. No snackbar shows.
export const RenameSave: Story = {
  args: { categoryId: RENT },
  play: async ({ args, canvasElement }) => {
    const dialog = await findDialog(canvasElement, RENAME_TITLE);
    await userEvent.clear(nameInputOf(dialog));
    await userEvent.type(nameInputOf(dialog), SPACED_NAME);
    await userEvent.click(buttonOf(dialog, COLOUR_27));
    await userEvent.click(buttonOf(dialog, SAVE));

    await waitFor(async () => {
      await expect(args.onClose, 'onClose').toHaveBeenCalledTimes(1);
    });
    // Strict, so a kind sent as undefined fails too.
    await expect(updatesSent(), 'one update').toStrictEqual([EDITED_UPDATE]);
    await expect(draftsSent(), 'no create').toEqual([]);
    await expect(channelsAsked(), 'the update between two reads').toEqual([
      'categories:list',
      'categories:update',
      'categories:list',
    ]);
    await expect(readTexts(theRegion(canvasElement)), 'no snackbar').toEqual(
      [],
    );
  },
};

// A rejected update keeps the form open as entered and shows the error
// snackbar in the Notifications region: tone error, "Couldn't save the
// changes" and the close button only.
export const RejectedRenameSave: Story = {
  args: { categoryId: RENT },
  beforeEach: () => {
    bridge = installFakeCategories(SAMPLE_CATEGORIES, {
      failing: ['categories:update'],
    });
  },
  play: async ({ args, canvasElement }) => {
    const dialog = await findDialog(canvasElement, RENAME_TITLE);
    await editRent(dialog);
    await userEvent.click(buttonOf(dialog, SAVE));

    await waitForSnackbars(canvasElement, [UPDATE_ERROR]);
    await expect(
      theRegion(canvasElement).isEqualNode(
        findReference(canvasElement, 'update-error'),
      ),
      'the error snackbar, its title and a close button only',
    ).toBe(true);
    await expect(updatesSent(), 'one update').toEqual([EDITED_UPDATE]);
    await expect(args.onClose, 'still open').not.toHaveBeenCalled();
    await expect(
      await findDialog(canvasElement, RENAME_TITLE),
      'the same form',
    ).toBe(dialog);
    await expect(readRenameValues(dialog), 'as entered').toEqual(EDITED_VALUES);
    await expect(buttonOf(dialog, SAVE)).toBeEnabled();
  },
};

// A rejected update, then a successful one: the error takes the place of an
// earlier one under its key, the success removes it, and the other snackbars
// shown beside it stay.
export const RenameSaveAfterRejectedSave: Story = {
  args: { categoryId: RENT },
  render: (args) =>
    renderInProvider(
      <>
        <OtherSnackbars earlierKey={UPDATE_ERROR_KEY} />
        <CategoryFormModal {...args} />
      </>,
    ),
  beforeEach: () => {
    bridge = installFakeCategories(SAMPLE_CATEGORIES, {
      failing: ['categories:update'],
    });
  },
  play: async ({ args, canvasElement }) => {
    const dialog = await findDialog(canvasElement, RENAME_TITLE);
    await userEvent.click(
      within(canvasElement).getByRole('button', { name: SHOW_OTHERS }),
    );
    await waitForSnackbars(canvasElement, [
      OTHER_TITLE,
      OTHER_KEYED_TITLE,
      EARLIER_TITLE,
    ]);
    await editRent(dialog);
    await userEvent.click(buttonOf(dialog, SAVE));
    await waitForSnackbars(canvasElement, [
      OTHER_TITLE,
      OTHER_KEYED_TITLE,
      UPDATE_ERROR,
    ]);
    await expect(args.onClose, 'still open').not.toHaveBeenCalled();

    // The next update succeeds.
    bridge = installFakeCategories(SAMPLE_CATEGORIES);
    await userEvent.click(buttonOf(dialog, SAVE));

    await waitFor(async () => {
      await expect(args.onClose, 'onClose').toHaveBeenCalledTimes(1);
    });
    await expect(updatesSent(), 'one successful update').toEqual([
      EDITED_UPDATE,
    ]);
    await waitForSnackbars(canvasElement, [OTHER_TITLE, OTHER_KEYED_TITLE]);
  },
};

// While the update is pending, a second press of Save sends no second request,
// and nothing on screen changes.
export const RenameSecondPressWhilePending: Story = {
  args: { categoryId: RENT },
  beforeEach: () => {
    bridge = installFakeCategories(SAMPLE_CATEGORIES, {
      pending: ['categories:update'],
    });
  },
  play: async ({ args, canvasElement }) => {
    const dialog = await findDialog(canvasElement, RENAME_TITLE);
    await editRent(dialog);
    const before = dialog.cloneNode(true);

    await userEvent.click(buttonOf(dialog, SAVE));
    await waitFor(async () => {
      await expect(updatesSent(), 'the update sent').toEqual([EDITED_UPDATE]);
    });
    await userEvent.click(buttonOf(dialog, SAVE));
    await pause(SETTLE_MS);

    await expect(updatesSent(), 'no second request').toEqual([EDITED_UPDATE]);
    await expect(dialog.isEqualNode(before), 'nothing on screen changed').toBe(
      true,
    );
    await expect(readRenameValues(dialog)).toEqual(EDITED_VALUES);
    await expect(args.onClose, 'still open').not.toHaveBeenCalled();
    await expect(readTexts(theRegion(canvasElement)), 'no snackbar').toEqual(
      [],
    );
  },
};

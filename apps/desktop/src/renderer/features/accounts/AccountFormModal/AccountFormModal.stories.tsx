import type { Account, AccountDraft } from '@dashcash/contract';
import { toCents } from '@dashcash/domain/money/cents/cents';
import { useState, type ComponentProps, type ReactNode } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { FormField } from '../../../components/FormField/FormField.tsx';
import { SnackbarHost } from '../../../components/SnackbarHost/SnackbarHost.tsx';
import {
  SnackbarsProvider,
  useSnackbars,
} from '../../../hooks/useSnackbars/useSnackbars.tsx';
import { TodayProvider } from '../../../hooks/useToday/useToday.ts';
import { Button } from '../../../primitives/Button/Button.tsx';
import { Input } from '../../../primitives/Input/Input.tsx';
import { Select } from '../../../primitives/Select/Select.tsx';
import {
  installFakeAccounts,
  SAMPLE_ACCOUNTS,
} from '../../../test-support/fakeAccounts/fakeAccounts.ts';
import type { FakeBridge } from '../../../test-support/fakeBridge/fakeBridge.ts';
import { setViewport } from '../../../test-support/setViewport/setViewport.ts';
import { stripIds } from '../../../test-support/stripIds/stripIds.ts';
import { AccountsProvider } from '../useAccounts/useAccounts.tsx';
import { AccountFormModal } from './AccountFormModal.tsx';

// AccountFormModal.dc.html's preview frame.
const PREVIEW = { width: 640, height: 520 };

// AccountFormModal.dc.html and the Modal (styles.css .dialog): the panel 500
// px wide with a 1 px outline and --space-6 inside it (20.4 px at 0.85x
// density), --space-4 between the rows of its content. The form's grid has
// --space-4 gaps; the actions row --space-2 gaps and --space-2 above it.
const WIDTH = 500;
const INSET = 1 + 20.4;
const CONTENT_GAP = 13.6;
const GRID_GAP = 13.6;
const ACTIONS_GAP = 6.8;
const ACTIONS_PADDING_TOP = 6.8;

// Today in every Story: 26 Oct 2026, local midnight.
const TODAY = new Date(2026, 9, 26);

// The copy of AccountFormModal.dc.html, verbatim.
const TITLE = 'New account';
const SUBTITLE = 'History is calculated backwards from the balance you enter.';
const NAME = 'Name';
const NAME_PLACEHOLDER = 'e.g. Sparkasse Giro';
const TYPE = 'Type';
const BALANCE_TODAY = 'Balance today';
const RESTSCHULD_TODAY = 'Restschuld today';
const BALANCE_HINT = 'The anchor for history and projection.';
const GOAL_GROW = 'Goal · grow by per month';
const GOAL_CAP = 'Goal · stay under per month';
const GOAL_REDUCE = 'Goal · reduce by per month';
const GOAL_HINT = 'Leave empty for no streak.';
const CAP_HINT = 'Met when card spending stays under this amount.';
const SETTLED_FROM = 'Settled from';
const SETTLED_HINT = 'Settled to 0 on the 28th as a transfer.';
const CANCEL = 'Cancel';
const CREATE = 'Create account';
const DELETE = 'Delete';
const EURO = '€';

// The five Account types in ACCOUNT_TYPES order, with their labels and
// Projection rules, written out from store.js TYPES.
const TYPE_OPTIONS = [
  { value: 'income', label: 'Income' },
  { value: 'spending', label: 'Spending' },
  { value: 'savings', label: 'Savings' },
  { value: 'card', label: 'Credit card' },
  { value: 'mortgage', label: 'Mortgage' },
];
const SPENDING_RULE = 'Recurring items + typical variable spending';
const CARD_RULE = 'Resets to 0 on settlement day';
const MORTGAGE_RULE = 'Recurring transfers + Sondertilgung';

// Invented entries a user types.
const TYPED_NAME = 'Invented Giro';
const TYPED_BALANCE = '1.529,60';
const TYPED_GOAL = '50';
const UNPARSEABLE_BALANCE = 'abc';
const BLANK_NAME = '   ';

// The opener the reopening Story renders beside the form.
const OPEN_THE_FORM = 'Open the form';

// Today as the draft carries it.
const TODAY_ISO = '2026-10-26';

// More invented entries: a name with spaces around it, the parsed balance and
// goal of TYPED_BALANCE and TYPED_GOAL, a credit card's, and a goal that does
// not parse.
const SPACED_NAME = '  Invented Giro  ';
const TYPED_BALANCE_CENTS = toCents(152_960);
const TYPED_GOAL_CENTS = toCents(5_000);
const CARD_NAME = 'Invented Card';
const CARD_BALANCE = '-86,40';
const CARD_BALANCE_CENTS = toCents(-8_640);
const CARD_GOAL = '150';
const CARD_GOAL_CENTS = toCents(15_000);
const UNPARSEABLE_GOAL = 'abc';

// The Notifications region SnackbarHost renders, each Snackbar's close button,
// and the error a rejected create shows there.
const REGION = 'Notifications';
const DISMISS = 'Dismiss';
const CREATE_ERROR = "Couldn't create the account";

// Two other invented snackbars, shown beside the error: one without a key, one
// under a key of its own.
const OTHER_TITLE = 'Invented notice';
const OTHER_KEYED_TITLE = 'Invented warning';
const OTHER_KEY = 'invented-other';
const SHOW_OTHERS = 'Show the other snackbars';

// How long a story gives the page to answer before it checks that nothing
// more happened.
const SETTLE_MS = 50;

function sampleAccount(id: string): Account {
  const account = SAMPLE_ACCOUNTS.find((sample) => sample.id === id);
  if (account === undefined) {
    throw new Error(`no sample account ${id}`);
  }
  return account;
}

// The sample accounts in another creation order: the spending account before
// the income one, among accounts of the other types.
const SETTLING_ACCOUNTS: Account[] = [
  sampleAccount('renault'),
  sampleAccount('sparkasse'),
  sampleAccount('card'),
  sampleAccount('darlehen'),
  sampleAccount('postbank'),
];
// The income and spending accounts among them, by name, in creation order.
const SETTLED_OPTIONS = [
  { value: 'sparkasse', label: 'Sparkasse Giro' },
  { value: 'postbank', label: 'Postbank Giro' },
];
// Accounts none of which is an income or a spending account.
const NOTHING_TO_SETTLE_FROM: Account[] = [
  sampleAccount('renault'),
  sampleAccount('darlehen'),
];

// SPEC section 3: the props open, accountId, onClose and onDeleted, and no
// others; accountId and onDeleted alone are optional. Typecheck fails when a
// prop is missing, one is added, or one changes between required and
// optional.
type AccountFormModalProps = ComponentProps<typeof AccountFormModal>;
type ListedProp = 'open' | 'accountId' | 'onClose' | 'onDeleted';
type AccountFormModalProp = keyof AccountFormModalProps;
type MissingProp = Exclude<ListedProp, AccountFormModalProp>;
type UnlistedProp = Exclude<AccountFormModalProp, ListedProp>;
type OptionalProp = {
  [Key in AccountFormModalProp]-?: object extends Pick<
    AccountFormModalProps,
    Key
  >
    ? Key
    : never;
}[AccountFormModalProp];
type Exactly<Actual, Expected> = [Actual] extends [Expected]
  ? [Expected] extends [Actual]
    ? true
    : false
  : false;
const NO_MISSING_PROP: [MissingProp] extends [never] ? true : false = true;
const NO_UNLISTED_PROP: [UnlistedProp] extends [never] ? true : false = true;
const ONLY_ACCOUNT_ID_AND_ON_DELETED_OPTIONAL: Exactly<
  OptionalProp,
  'accountId' | 'onDeleted'
> = true;
const OPEN_IS_A_BOOLEAN: Exactly<AccountFormModalProps['open'], boolean> = true;
const ACCOUNT_ID_IS_A_STRING: Exactly<
  NonNullable<AccountFormModalProps['accountId']>,
  string
> = true;
const ON_CLOSE_TAKES_NOTHING: Exactly<
  AccountFormModalProps['onClose'],
  () => void
> = true;
const ON_DELETED_TAKES_NOTHING: Exactly<
  NonNullable<AccountFormModalProps['onDeleted']>,
  () => void
> = true;

function noop(): void {
  // A reference control is never changed.
}

// The Fake bridge of the running story.
let bridge: FakeBridge | undefined;

function channelsAsked(): string[] {
  return (bridge?.requests ?? []).map((request) => request.channel);
}

// The drafts the Fake bridge received on accounts:create, in order.
function draftsSent(): unknown[] {
  return (bridge?.requests ?? [])
    .filter((request) => request.channel === 'accounts:create')
    .map((request) => request.request);
}

function pause(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

// The Notifications region, and only one.
function theRegion(canvasElement: HTMLElement): HTMLElement {
  return within(canvasElement).getByRole('region', { name: REGION });
}

// The titles of the snackbars the region shows, from the top; null for a
// snackbar with none of the known titles.
function shownTitles(canvasElement: HTMLElement): (string | null)[] {
  const known = [CREATE_ERROR, OTHER_TITLE, OTHER_KEYED_TITLE];
  return [
    ...theRegion(canvasElement).querySelectorAll<HTMLElement>(
      '[role="alert"], [role="status"]',
    ),
  ].map(
    (snackbar) =>
      known.find((title) => within(snackbar).queryByText(title) !== null) ??
      null,
  );
}

// The app's snackbar stack as AppSnackbars renders it: SnackbarHost with the
// store's items, its close buttons dismissing from the store.
function Notifications() {
  const { items, dismiss } = useSnackbars();
  return <SnackbarHost items={items} onDismiss={dismiss} />;
}

// A button that shows the two other snackbars.
function OtherSnackbars() {
  const { notify } = useSnackbars();
  return (
    <button
      type="button"
      onClick={() => {
        notify({ tone: 'info', title: OTHER_TITLE });
        notify({ key: OTHER_KEY, tone: 'warning', title: OTHER_KEYED_TITLE });
      }}
    >
      {SHOW_OTHERS}
    </button>
  );
}

// The open form, named by its title.
async function findDialog(canvasElement: HTMLElement): Promise<HTMLElement> {
  return within(canvasElement).findByRole('dialog', { name: TITLE });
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

function controlOf(dialog: HTMLElement, label: string): HTMLElement {
  return within(dialog).getByLabelText(label);
}

function inputOf(dialog: HTMLElement, label: string): HTMLInputElement {
  const control = controlOf(dialog, label);
  if (!(control instanceof HTMLInputElement)) {
    throw new Error(`${label} is no input`);
  }
  return control;
}

function selectOf(dialog: HTMLElement, label: string): HTMLSelectElement {
  const control = controlOf(dialog, label);
  if (!(control instanceof HTMLSelectElement)) {
    throw new Error(`${label} is no select`);
  }
  return control;
}

function theButton(dialog: HTMLElement, name: string): HTMLButtonElement {
  const button = within(dialog).getByRole('button', { name });
  if (!(button instanceof HTMLButtonElement)) {
    throw new Error(`${name} is no button`);
  }
  return button;
}

// The reference the story renders hidden beside the form.
function reference(canvasElement: HTMLElement, testId: string): Element {
  const element =
    within(canvasElement).getByTestId(testId).firstElementChild ?? null;
  if (element === null) {
    throw new Error(`no reference ${testId}`);
  }
  return element;
}

// An element's markup without what differs between two renders of the same
// field: the ids the FormField links its label with, and the value and
// selection a control holds, which each Story reads from the control.
const UNSTABLE_ATTRIBUTES = ['id', 'for', 'value', 'selected'];

function markupOf(element: Element): string {
  const copy = element.cloneNode(true);
  if (!(copy instanceof Element)) {
    throw new Error('no element');
  }
  for (const node of [copy, ...copy.querySelectorAll('*')]) {
    for (const name of UNSTABLE_ATTRIBUTES) {
      node.removeAttribute(name);
    }
  }
  return copy.outerHTML;
}

async function expectField(
  canvasElement: HTMLElement,
  dialog: HTMLElement,
  label: string,
  testId: string,
): Promise<void> {
  await expect(
    markupOf(fieldOf(dialog, label)),
    `the ${label} field as AccountFormModal.dc.html draws it`,
  ).toBe(markupOf(reference(canvasElement, testId)));
}

function optionsOf(
  select: HTMLSelectElement,
): { value: string; label: string }[] {
  return [...select.options].map((option) => ({
    value: option.value,
    label: option.text,
  }));
}

// The form's values, as the user sees them.
async function expectValues(
  dialog: HTMLElement,
  values: { name: string; type: string; balance: string; goal: string },
): Promise<void> {
  await expect(inputOf(dialog, NAME).value, 'name').toBe(values.name);
  await expect(selectOf(dialog, TYPE).value, 'type').toBe(values.type);
  await expect(inputOf(dialog, BALANCE_TODAY).value, 'balance').toBe(
    values.balance,
  );
  await expect(inputOf(dialog, GOAL_GROW).value, 'goal').toBe(values.goal);
}

// Waits until the provider has asked for the accounts.
async function waitForTheAccounts(): Promise<void> {
  await waitFor(async () => {
    await expect(channelsAsked(), 'the accounts asked for').toContain(
      'accounts:list',
    );
  });
}

function boxOf(element: Element): DOMRect {
  return element.getBoundingClientRect();
}

// What AccountFormModal.dc.html draws for each field and action, for the
// comparison; never shown.
function References() {
  const references: [string, ReactNode][] = [
    [
      'name',
      <FormField label={NAME}>
        <Input value="" placeholder={NAME_PLACEHOLDER} onChange={noop} />
      </FormField>,
    ],
    [
      'type-spending',
      <FormField label={TYPE} hint={SPENDING_RULE}>
        <Select value="spending" options={TYPE_OPTIONS} onChange={noop} />
      </FormField>,
    ],
    [
      'type-card',
      <FormField label={TYPE} hint={CARD_RULE}>
        <Select value="card" options={TYPE_OPTIONS} onChange={noop} />
      </FormField>,
    ],
    [
      'type-mortgage',
      <FormField label={TYPE} hint={MORTGAGE_RULE}>
        <Select value="mortgage" options={TYPE_OPTIONS} onChange={noop} />
      </FormField>,
    ],
    [
      'balance',
      <FormField label={BALANCE_TODAY} hint={BALANCE_HINT}>
        <Input value="" suffix={EURO} align="right" numeric onChange={noop} />
      </FormField>,
    ],
    [
      'restschuld',
      <FormField label={RESTSCHULD_TODAY} hint={BALANCE_HINT}>
        <Input value="" suffix={EURO} align="right" numeric onChange={noop} />
      </FormField>,
    ],
    [
      'goal-grow',
      <FormField label={GOAL_GROW} hint={GOAL_HINT}>
        <Input value="" suffix={EURO} align="right" numeric onChange={noop} />
      </FormField>,
    ],
    [
      'goal-cap',
      <FormField label={GOAL_CAP} hint={CAP_HINT}>
        <Input value="" suffix={EURO} align="right" numeric onChange={noop} />
      </FormField>,
    ],
    [
      'goal-reduce',
      <FormField label={GOAL_REDUCE} hint={GOAL_HINT}>
        <Input value="" suffix={EURO} align="right" numeric onChange={noop} />
      </FormField>,
    ],
    [
      'settled-two',
      <FormField label={SETTLED_FROM} hint={SETTLED_HINT}>
        <Select value="sparkasse" options={SETTLED_OPTIONS} onChange={noop} />
      </FormField>,
    ],
    [
      'settled-none',
      <FormField label={SETTLED_FROM} hint={SETTLED_HINT}>
        <Select value="" options={[]} onChange={noop} />
      </FormField>,
    ],
    ['cancel', <Button variant="secondary" label={CANCEL} />],
    [
      'create-disabled',
      <Button variant="primary" icon="check" label={CREATE} disabled />,
    ],
    [
      'create-error',
      <SnackbarHost
        items={[{ id: 'create-error', tone: 'error', title: CREATE_ERROR }]}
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

function renderWithProviders(content: ReactNode) {
  return (
    <TodayProvider today={TODAY}>
      <SnackbarsProvider>
        <AccountsProvider>
          {content}
          <References />
        </AccountsProvider>
        <Notifications />
      </SnackbarsProvider>
    </TodayProvider>
  );
}

// A form that the opener beside it opens again once Cancel has closed it.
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
        {OPEN_THE_FORM}
      </button>
      <AccountFormModal
        open={open}
        onClose={() => {
          setOpen(false);
        }}
      />
    </>
  );
}

const meta = {
  title: 'Features/AccountFormModal',
  component: AccountFormModal,
  parameters: { layout: 'fullscreen' },
  render: (args) => renderWithProviders(<AccountFormModal {...args} />),
  args: { open: true, onClose: fn() },
  beforeEach: async () => {
    bridge = installFakeAccounts(SAMPLE_ACCOUNTS);
    await setViewport(PREVIEW.width, PREVIEW.height);
  },
} satisfies Meta<typeof AccountFormModal>;

export default meta;

type Story = StoryObj<typeof meta>;

// A new account: the Modal of width 500 titled "New account" with its
// subtitle; Name empty with its placeholder; Type with the five labels in
// ACCOUNT_TYPES order, Spending chosen, its Projection rule as hint and no
// colour; Balance today and the grow goal, each empty, in euros, right
// aligned and numeric, with their hints; no Settled from; Cancel, and Create
// account disabled; no Delete.
export const CreateDefaults: Story = {
  play: async ({ args, canvasElement }) => {
    await expect(NO_MISSING_PROP).toBe(true);
    await expect(NO_UNLISTED_PROP).toBe(true);
    await expect(ONLY_ACCOUNT_ID_AND_ON_DELETED_OPTIONAL).toBe(true);
    await expect(OPEN_IS_A_BOOLEAN).toBe(true);
    await expect(ACCOUNT_ID_IS_A_STRING).toBe(true);
    await expect(ON_CLOSE_TAKES_NOTHING).toBe(true);
    await expect(ON_DELETED_TAKES_NOTHING).toBe(true);

    const dialog = await findDialog(canvasElement);
    await waitForTheAccounts();
    await expect(
      within(canvasElement).getAllByRole('dialog').length,
      'one dialog',
    ).toBe(1);
    await expect(within(dialog).getByText(SUBTITLE)).toBeVisible();
    await expect(boxOf(dialog).width, 'width').toBeCloseTo(WIDTH, 1);

    await expectField(canvasElement, dialog, NAME, 'name');
    await expectField(canvasElement, dialog, TYPE, 'type-spending');
    await expectField(canvasElement, dialog, BALANCE_TODAY, 'balance');
    await expectField(canvasElement, dialog, GOAL_GROW, 'goal-grow');
    await expectValues(dialog, {
      name: '',
      type: 'spending',
      balance: '',
      goal: '',
    });
    await expect(
      inputOf(dialog, NAME).placeholder,
      'the name placeholder',
    ).toBe(NAME_PLACEHOLDER);
    await expect(
      optionsOf(selectOf(dialog, TYPE)),
      'the five types in order',
    ).toEqual(TYPE_OPTIONS);
    await expect(
      within(dialog).getByText(SPENDING_RULE),
      'the Projection rule',
    ).toBeVisible();
    await expect(within(dialog).getByText(BALANCE_HINT)).toBeVisible();
    await expect(within(dialog).getByText(GOAL_HINT)).toBeVisible();

    await expect(
      within(dialog).queryByText(SETTLED_FROM),
      'no Settled from',
    ).toBeNull();
    await expect(
      within(dialog).queryByText(RESTSCHULD_TODAY),
      'no Restschuld',
    ).toBeNull();
    await expect(
      within(dialog).queryByRole('button', { name: DELETE }),
      'no Delete',
    ).toBeNull();

    await expect(
      theButton(dialog, CANCEL).outerHTML ===
        reference(canvasElement, 'cancel').outerHTML,
      'Cancel, secondary',
    ).toBe(true);
    await expect(
      theButton(dialog, CREATE).outerHTML ===
        reference(canvasElement, 'create-disabled').outerHTML,
      'Create account, primary with check, disabled',
    ).toBe(true);
    await expect(theButton(dialog, CREATE)).toBeDisabled();
    await expect(args.onClose).not.toHaveBeenCalled();
  },
};

// The two-column grid, --space-4 apart: Name across both columns; Type and
// the balance side by side, columns of equal width; the goal below Type. The
// actions row below the grid, --space-2 down: Cancel and Create account at
// the right, --space-2 apart.
export const Layout: Story = {
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await waitForTheAccounts();
    const panel = boxOf(dialog);
    const name = boxOf(fieldOf(dialog, NAME));
    const type = boxOf(fieldOf(dialog, TYPE));
    const balance = boxOf(fieldOf(dialog, BALANCE_TODAY));
    const goal = boxOf(fieldOf(dialog, GOAL_GROW));

    await expect(name.left - panel.left, 'name left').toBeCloseTo(INSET, 1);
    await expect(panel.right - name.right, 'name right').toBeCloseTo(INSET, 1);

    await expect(type.top - name.bottom, 'row gap below name').toBeCloseTo(
      GRID_GAP,
      1,
    );
    await expect(balance.top, 'balance beside type').toBeCloseTo(type.top, 1);
    await expect(type.left, 'type in the first column').toBeCloseTo(
      name.left,
      1,
    );
    await expect(balance.right, 'balance in the second column').toBeCloseTo(
      name.right,
      1,
    );
    await expect(balance.left - type.right, 'column gap').toBeCloseTo(
      GRID_GAP,
      1,
    );
    await expect(type.width, 'equal columns').toBeCloseTo(balance.width, 1);

    await expect(goal.left, 'goal in the first column').toBeCloseTo(
      type.left,
      1,
    );
    await expect(goal.width, 'goal one column wide').toBeCloseTo(type.width, 1);
    await expect(
      goal.top - Math.max(type.bottom, balance.bottom),
      'row gap below type',
    ).toBeCloseTo(GRID_GAP, 1);

    const cancel = boxOf(theButton(dialog, CANCEL));
    const create = boxOf(theButton(dialog, CREATE));
    await expect(panel.right - create.right, 'create at the right').toBeCloseTo(
      INSET,
      1,
    );
    await expect(create.left - cancel.right, 'actions gap').toBeCloseTo(
      ACTIONS_GAP,
      1,
    );
    await expect(cancel.top, 'cancel beside create').toBeCloseTo(create.top, 1);
    await expect(
      create.top - goal.bottom,
      'actions below the grid',
    ).toBeCloseTo(CONTENT_GAP + ACTIONS_PADDING_TOP, 1);
    await expect(panel.bottom - create.bottom, 'actions last').toBeCloseTo(
      INSET,
      1,
    );
  },
};

// A mortgage: "Restschuld today" and the reduce goal, with the mortgage's
// Projection rule; no Settled from.
export const Mortgage: Story = {
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await waitForTheAccounts();
    await userEvent.selectOptions(selectOf(dialog, TYPE), 'Mortgage');

    await expect(selectOf(dialog, TYPE).value, 'type').toBe('mortgage');
    await expectField(canvasElement, dialog, TYPE, 'type-mortgage');
    await expectField(canvasElement, dialog, RESTSCHULD_TODAY, 'restschuld');
    await expectField(canvasElement, dialog, GOAL_REDUCE, 'goal-reduce');
    await expect(
      within(dialog).queryByText(BALANCE_TODAY),
      'no Balance today',
    ).toBeNull();
    await expect(within(dialog).queryByText(GOAL_GROW), 'no grow').toBeNull();
    await expect(
      within(dialog).queryByText(SETTLED_FROM),
      'no Settled from',
    ).toBeNull();
  },
};

// A credit card: the cap goal and its hint, and Settled from listing the
// income and spending accounts by name in creation order, the first chosen,
// beside the goal in the second column.
export const CreditCard: Story = {
  beforeEach: () => {
    bridge = installFakeAccounts(SETTLING_ACCOUNTS);
  },
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await waitForTheAccounts();
    await userEvent.selectOptions(selectOf(dialog, TYPE), 'Credit card');

    await expect(selectOf(dialog, TYPE).value, 'type').toBe('card');
    await expectField(canvasElement, dialog, TYPE, 'type-card');
    await expectField(canvasElement, dialog, BALANCE_TODAY, 'balance');
    await expectField(canvasElement, dialog, GOAL_CAP, 'goal-cap');
    await expect(within(dialog).getByText(CAP_HINT)).toBeVisible();
    await expect(
      within(dialog).queryByText(GOAL_HINT),
      'no streak hint',
    ).toBeNull();

    await waitFor(async () => {
      await expect(
        selectOf(dialog, SETTLED_FROM).value,
        'the first to settle from',
      ).toBe('sparkasse');
    });
    await expect(
      optionsOf(selectOf(dialog, SETTLED_FROM)),
      'income and spending accounts in creation order',
    ).toEqual(SETTLED_OPTIONS);
    await expectField(canvasElement, dialog, SETTLED_FROM, 'settled-two');
    await expect(within(dialog).getByText(SETTLED_HINT)).toBeVisible();

    await userEvent.selectOptions(
      selectOf(dialog, SETTLED_FROM),
      'Postbank Giro',
    );
    await expect(
      selectOf(dialog, SETTLED_FROM).value,
      'the account chosen to settle from',
    ).toBe('postbank');

    const balance = boxOf(fieldOf(dialog, BALANCE_TODAY));
    const goal = boxOf(fieldOf(dialog, GOAL_CAP));
    const settled = boxOf(fieldOf(dialog, SETTLED_FROM));
    await expect(settled.top, 'beside the goal').toBeCloseTo(goal.top, 1);
    await expect(settled.left, 'in the second column').toBeCloseTo(
      balance.left,
      1,
    );
    await expect(settled.width, 'one column wide').toBeCloseTo(
      balance.width,
      1,
    );
  },
};

// A credit card with no income or spending account: Settled from is an empty
// Select.
export const CreditCardWithNothingToSettleFrom: Story = {
  beforeEach: () => {
    bridge = installFakeAccounts(NOTHING_TO_SETTLE_FROM);
  },
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await waitForTheAccounts();
    await userEvent.selectOptions(selectOf(dialog, TYPE), 'Credit card');

    const settled = selectOf(dialog, SETTLED_FROM);
    await expect(optionsOf(settled), 'no option').toEqual([]);
    await expect(settled.value, 'nothing chosen').toBe('');
    await expectField(canvasElement, dialog, SETTLED_FROM, 'settled-none');
  },
};

// An empty accountId is no accountId: the create form.
export const EmptyAccountId: Story = {
  args: { accountId: '' },
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await waitForTheAccounts();
    await expect(within(dialog).getByText(SUBTITLE)).toBeVisible();
    await expectValues(dialog, {
      name: '',
      type: 'spending',
      balance: '',
      goal: '',
    });
    await expect(theButton(dialog, CREATE)).toBeDisabled();
    await expect(
      within(dialog).queryByRole('button', { name: DELETE }),
      'no Delete',
    ).toBeNull();
  },
};

// A present accountId is not the create form: until the edit form is built,
// the Modal shows neither the fields nor Cancel nor Create account.
export const AccountIdPresent: Story = {
  args: { accountId: 'sparkasse' },
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await waitForTheAccounts();
    await expect(
      within(dialog).queryByText(NAME, { selector: 'label' }),
      'no Name field',
    ).toBeNull();
    await expect(
      within(dialog).queryByRole('button', { name: CREATE }),
      'no Create account',
    ).toBeNull();
    await expect(
      within(dialog).queryByRole('button', { name: CANCEL }),
      'no Cancel',
    ).toBeNull();
  },
};

// Create account stays disabled while the trimmed name is empty or the
// balance does not parse, and is enabled once both are valid; no error text
// appears.
export const CreateDisabledUntilValid: Story = {
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await waitForTheAccounts();
    const name = inputOf(dialog, NAME);
    const balance = inputOf(dialog, BALANCE_TODAY);
    const create = theButton(dialog, CREATE);

    await userEvent.type(balance, TYPED_BALANCE);
    await expect(create, 'no name').toBeDisabled();

    await userEvent.type(name, BLANK_NAME);
    await expect(create, 'a blank name').toBeDisabled();

    await userEvent.clear(name);
    await userEvent.type(name, TYPED_NAME);
    await expect(create, 'both valid').toBeEnabled();

    await userEvent.clear(balance);
    await userEvent.type(balance, UNPARSEABLE_BALANCE);
    await expect(create, 'an unparseable balance').toBeDisabled();
    await expect(
      within(dialog).getByText(BALANCE_HINT),
      'the hint, no error',
    ).toBeVisible();
    await expect(within(dialog).queryByRole('alert'), 'no alert').toBeNull();

    await userEvent.clear(balance);
    await expect(create, 'an empty balance').toBeDisabled();

    await userEvent.type(balance, TYPED_BALANCE);
    await expect(create, 'valid again').toBeEnabled();
  },
};

// Cancel calls onClose and sends no request.
export const Cancel: Story = {
  play: async ({ args, canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await waitForTheAccounts();
    await userEvent.type(inputOf(dialog, NAME), TYPED_NAME);
    await userEvent.type(inputOf(dialog, BALANCE_TODAY), TYPED_BALANCE);

    await userEvent.click(theButton(dialog, CANCEL));
    await expect(args.onClose).toHaveBeenCalledTimes(1);
    await expect(channelsAsked(), 'no request but the list').toEqual([
      'accounts:list',
    ]);
  },
};

// Opening the form again resets it: no name, Spending, no balance, no goal.
export const ReopeningResets: Story = {
  render: () => renderWithProviders(<Reopening />),
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await waitForTheAccounts();
    await userEvent.type(inputOf(dialog, NAME), TYPED_NAME);
    await userEvent.type(inputOf(dialog, BALANCE_TODAY), TYPED_BALANCE);
    await userEvent.type(inputOf(dialog, GOAL_GROW), TYPED_GOAL);
    await userEvent.selectOptions(selectOf(dialog, TYPE), 'Savings');
    await expectValues(dialog, {
      name: TYPED_NAME,
      type: 'savings',
      balance: TYPED_BALANCE,
      goal: TYPED_GOAL,
    });

    await userEvent.click(theButton(dialog, CANCEL));
    await expect(
      within(canvasElement).queryByRole('dialog'),
      'closed',
    ).toBeNull();

    await userEvent.click(
      within(canvasElement).getByRole('button', { name: OPEN_THE_FORM }),
    );
    const reopened = await findDialog(canvasElement);
    await expectValues(reopened, {
      name: '',
      type: 'spending',
      balance: '',
      goal: '',
    });
    await expect(theButton(reopened, CREATE)).toBeDisabled();
  },
};

// Types the name, the balance and, under its label, the goal.
async function enter(
  dialog: HTMLElement,
  entries: { name: string; balance: string; goal: string; goalLabel: string },
): Promise<void> {
  await userEvent.type(inputOf(dialog, NAME), entries.name);
  await userEvent.type(inputOf(dialog, BALANCE_TODAY), entries.balance);
  await userEvent.type(inputOf(dialog, entries.goalLabel), entries.goal);
}

// Enters a valid spending account and presses Create account.
async function enterAndCreate(dialog: HTMLElement): Promise<void> {
  await enter(dialog, {
    name: TYPED_NAME,
    balance: TYPED_BALANCE,
    goal: TYPED_GOAL,
    goalLabel: GOAL_GROW,
  });
  await userEvent.click(theButton(dialog, CREATE));
}

// Waits until the Fake bridge has received this many creates.
async function waitForDrafts(count: number): Promise<void> {
  await waitFor(async () => {
    await expect(draftsSent(), 'the creates sent').toHaveLength(count);
  });
}

// Create account sends one accounts:create with the draft: the trimmed name,
// the type, the parsed balance and goal, no Settlement account for a type
// other than a credit card, and Today as YYYY-MM-DD; then it calls onClose.
// No snackbar shows.
export const Save: Story = {
  play: async ({ args, canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await waitForTheAccounts();
    await enter(dialog, {
      name: SPACED_NAME,
      balance: TYPED_BALANCE,
      goal: TYPED_GOAL,
      goalLabel: GOAL_GROW,
    });
    await userEvent.click(theButton(dialog, CREATE));

    await waitFor(async () => {
      await expect(args.onClose).toHaveBeenCalledTimes(1);
    });
    const draft: AccountDraft = {
      name: TYPED_NAME,
      type: 'spending',
      balanceToday: TYPED_BALANCE_CENTS,
      goal: TYPED_GOAL_CENTS,
      settledFrom: null,
      today: TODAY_ISO,
    };
    await expect(draftsSent(), 'one create with the draft').toEqual([draft]);
    await expect(shownTitles(canvasElement), 'no snackbar').toEqual([]);
  },
};

// A goal that does not parse is saved as 0.
export const SaveUnparseableGoal: Story = {
  play: async ({ args, canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await waitForTheAccounts();
    await enter(dialog, {
      name: TYPED_NAME,
      balance: TYPED_BALANCE,
      goal: UNPARSEABLE_GOAL,
      goalLabel: GOAL_GROW,
    });
    await userEvent.click(theButton(dialog, CREATE));

    await waitFor(async () => {
      await expect(args.onClose).toHaveBeenCalledTimes(1);
    });
    const draft: AccountDraft = {
      name: TYPED_NAME,
      type: 'spending',
      balanceToday: TYPED_BALANCE_CENTS,
      goal: toCents(0),
      settledFrom: null,
      today: TODAY_ISO,
    };
    await expect(draftsSent(), 'the goal saved as 0').toEqual([draft]);
  },
};

// The credit card a user enters in the stories that save one.
async function enterCard(dialog: HTMLElement): Promise<void> {
  await userEvent.selectOptions(selectOf(dialog, TYPE), 'Credit card');
  await enter(dialog, {
    name: CARD_NAME,
    balance: CARD_BALANCE,
    goal: CARD_GOAL,
    goalLabel: GOAL_CAP,
  });
}

function cardDraft(settledFrom: string | null): AccountDraft {
  return {
    name: CARD_NAME,
    type: 'card',
    balanceToday: CARD_BALANCE_CENTS,
    goal: CARD_GOAL_CENTS,
    settledFrom,
    today: TODAY_ISO,
  };
}

// A credit card is saved with the account chosen under Settled from.
export const SaveCreditCard: Story = {
  beforeEach: () => {
    bridge = installFakeAccounts(SETTLING_ACCOUNTS);
  },
  play: async ({ args, canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await waitForTheAccounts();
    await enterCard(dialog);
    await userEvent.selectOptions(
      selectOf(dialog, SETTLED_FROM),
      'Postbank Giro',
    );
    await userEvent.click(theButton(dialog, CREATE));

    await waitFor(async () => {
      await expect(args.onClose).toHaveBeenCalledTimes(1);
    });
    await expect(draftsSent(), 'the chosen account').toEqual([
      cardDraft('postbank'),
    ]);
  },
};

// A credit card saved without choosing is saved with the account Settled from
// shows: the first income or spending account.
export const SaveCreditCardDefault: Story = {
  beforeEach: () => {
    bridge = installFakeAccounts(SETTLING_ACCOUNTS);
  },
  play: async ({ args, canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await waitForTheAccounts();
    await enterCard(dialog);
    await waitFor(async () => {
      await expect(selectOf(dialog, SETTLED_FROM).value).toBe('sparkasse');
    });
    await userEvent.click(theButton(dialog, CREATE));

    await waitFor(async () => {
      await expect(args.onClose).toHaveBeenCalledTimes(1);
    });
    await expect(draftsSent(), 'the account shown').toEqual([
      cardDraft('sparkasse'),
    ]);
  },
};

// A credit card with no income or spending account to settle from is saved
// with none.
export const SaveCreditCardNothingToSettleFrom: Story = {
  beforeEach: () => {
    bridge = installFakeAccounts(NOTHING_TO_SETTLE_FROM);
  },
  play: async ({ args, canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await waitForTheAccounts();
    await enterCard(dialog);
    await userEvent.click(theButton(dialog, CREATE));

    await waitFor(async () => {
      await expect(args.onClose).toHaveBeenCalledTimes(1);
    });
    await expect(draftsSent(), 'no Settlement account').toEqual([
      cardDraft(null),
    ]);
  },
};

// An account of another type is saved without a Settlement account, even
// after one was chosen while the type was a credit card.
export const SaveOtherTypeAfterCard: Story = {
  beforeEach: () => {
    bridge = installFakeAccounts(SETTLING_ACCOUNTS);
  },
  play: async ({ args, canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await waitForTheAccounts();
    await enterCard(dialog);
    await userEvent.selectOptions(
      selectOf(dialog, SETTLED_FROM),
      'Postbank Giro',
    );
    await userEvent.selectOptions(selectOf(dialog, TYPE), 'Savings');
    await userEvent.click(theButton(dialog, CREATE));

    await waitFor(async () => {
      await expect(args.onClose).toHaveBeenCalledTimes(1);
    });
    await expect(draftsSent(), 'savings, with no Settlement account').toEqual([
      { ...cardDraft(null), type: 'savings' },
    ]);
  },
};

// A rejected create keeps the modal open with the form as entered and shows
// the error snackbar in the Notifications region: tone error, "Couldn't
// create the account", no message, no action, the close button only. It
// stays until dismissed; a second rejection replaces it.
export const RejectedSave: Story = {
  beforeEach: () => {
    bridge = installFakeAccounts(SAMPLE_ACCOUNTS, {
      failing: ['accounts:create'],
    });
  },
  play: async ({ args, canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await waitForTheAccounts();
    await expect(shownTitles(canvasElement), 'no snackbar yet').toEqual([]);
    await userEvent.selectOptions(selectOf(dialog, TYPE), 'Savings');
    await enterAndCreate(dialog);

    await waitFor(async () => {
      await expect(shownTitles(canvasElement)).toEqual([CREATE_ERROR]);
    });
    await expect(
      stripIds(theRegion(canvasElement).outerHTML) ===
        stripIds(reference(canvasElement, 'create-error').outerHTML),
      'the error snackbar, its title and a close button only',
    ).toBe(true);
    await expect(draftsSent(), 'one create').toHaveLength(1);
    await expect(args.onClose).not.toHaveBeenCalled();
    await expect(await findDialog(canvasElement), 'still open').toBe(dialog);
    await expectValues(dialog, {
      name: TYPED_NAME,
      type: 'savings',
      balance: TYPED_BALANCE,
      goal: TYPED_GOAL,
    });
    await expect(theButton(dialog, CREATE)).toBeEnabled();

    await pause(SETTLE_MS);
    await expect(shownTitles(canvasElement), 'still shown').toEqual([
      CREATE_ERROR,
    ]);

    await userEvent.click(theButton(dialog, CREATE));
    await waitForDrafts(2);
    await pause(SETTLE_MS);
    await expect(shownTitles(canvasElement), 'replaced, not added').toEqual([
      CREATE_ERROR,
    ]);

    await userEvent.click(
      within(theRegion(canvasElement)).getByRole('button', { name: DISMISS }),
    );
    await expect(shownTitles(canvasElement), 'dismissed').toEqual([]);
    await expect(args.onClose).not.toHaveBeenCalled();
  },
};

// A rejected create, then a successful one: the success removes "Couldn't
// create the account", and the other snackbars shown beside it stay.
export const SaveAfterRejectedSave: Story = {
  render: (args) =>
    renderWithProviders(
      <>
        <OtherSnackbars />
        <AccountFormModal {...args} />
      </>,
    ),
  beforeEach: () => {
    bridge = installFakeAccounts(SAMPLE_ACCOUNTS, {
      failing: ['accounts:create'],
    });
  },
  play: async ({ args, canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await waitForTheAccounts();
    await userEvent.click(
      within(canvasElement).getByRole('button', { name: SHOW_OTHERS }),
    );
    await enterAndCreate(dialog);
    await waitFor(async () => {
      await expect(shownTitles(canvasElement)).toEqual([
        OTHER_TITLE,
        OTHER_KEYED_TITLE,
        CREATE_ERROR,
      ]);
    });

    // The next create succeeds.
    bridge = installFakeAccounts(SAMPLE_ACCOUNTS);
    await userEvent.click(theButton(dialog, CREATE));

    await waitFor(async () => {
      await expect(args.onClose).toHaveBeenCalledTimes(1);
    });
    await expect(draftsSent(), 'one successful create').toHaveLength(1);
    await expect(
      shownTitles(canvasElement),
      'the error gone, the others kept',
    ).toEqual([OTHER_TITLE, OTHER_KEYED_TITLE]);
  },
};

// While the create is pending, a second press of Create account sends no
// second request, and nothing on screen changes.
export const SecondPressWhilePending: Story = {
  beforeEach: () => {
    bridge = installFakeAccounts(SAMPLE_ACCOUNTS, {
      pending: ['accounts:create'],
    });
  },
  play: async ({ args, canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await waitForTheAccounts();
    await enter(dialog, {
      name: TYPED_NAME,
      balance: TYPED_BALANCE,
      goal: TYPED_GOAL,
      goalLabel: GOAL_GROW,
    });
    const before = markupOf(dialog);

    await userEvent.click(theButton(dialog, CREATE));
    await waitForDrafts(1);
    await userEvent.click(theButton(dialog, CREATE));
    await pause(SETTLE_MS);

    await expect(draftsSent(), 'no second request').toHaveLength(1);
    await expect(markupOf(dialog), 'nothing on screen changed').toBe(before);
    await expectValues(dialog, {
      name: TYPED_NAME,
      type: 'spending',
      balance: TYPED_BALANCE,
      goal: TYPED_GOAL,
    });
    await expect(args.onClose).not.toHaveBeenCalled();
    await expect(shownTitles(canvasElement), 'no snackbar').toEqual([]);
  },
};

import type { Account, AccountDraft, AccountUpdate } from '@dashcash/contract';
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
import { Icon } from '../../../primitives/Icon/Icon.tsx';
import { Input } from '../../../primitives/Input/Input.tsx';
import { Select } from '../../../primitives/Select/Select.tsx';
import {
  installFakeAccounts,
  SAMPLE_ACCOUNTS,
} from '../../../test-support/fakeAccounts/fakeAccounts.ts';
import { expectFocusRing } from '../../../test-support/expectFocusRing/expectFocusRing.ts';
import type { FakeBridge } from '../../../test-support/fakeBridge/fakeBridge.ts';
import { findReference } from '../../../test-support/findReference/findReference.ts';
import { readComputedColour } from '../../../test-support/readComputedColour/readComputedColour.ts';
import { setViewport } from '../../../test-support/setViewport/setViewport.ts';
import { AccountsProvider, useAccounts } from '../useAccounts/useAccounts.tsx';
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

// The edit form's copy of AccountFormModal.dc.html: its title, its primary,
// and the balance hint with Today (26 Oct 2026) as formatDay writes it.
const EDIT_TITLE = 'Edit account';
const SAVE_CHANGES = 'Save changes';
const CORRECTION_HINT =
  'A change adds a correction dated 26 Oct 2026; older months stay as they are.';

// The edit subtitle, "<label> · <projection rule>" of a type.
const SPENDING_SUBTITLE =
  'Spending · Recurring items + typical variable spending';
const CARD_SUBTITLE = 'Credit card · Resets to 0 on settlement day';
const MORTGAGE_SUBTITLE = 'Mortgage · Recurring transfers + Sondertilgung';
const SAVINGS_SUBTITLE = 'Savings · Recurring items only';

// Another Today, for the hint that follows it: 3 Feb 2027, local midnight.
const OTHER_TODAY = new Date(2027, 1, 3);
const OTHER_CORRECTION_HINT =
  'A change adds a correction dated 3 Feb 2027; older months stay as they are.';

// The edited sample accounts' fields as the form shows them, with
// formatCentsForInput.
const SPARKASSE_VALUES = {
  name: 'Sparkasse Giro',
  type: 'spending',
  balance: '1.529,60',
  goal: '50,00',
};
const CARD_VALUES = {
  name: 'Visa Card',
  type: 'card',
  balance: '-86,40',
  goal: '150,00',
};
const CARD_LABELS = { balanceLabel: BALANCE_TODAY, goalLabel: GOAL_CAP };

// An id that names no account.
const UNKNOWN_ID = 'gone';

// The openers the switching Story renders beside the form.
const EDIT_THE_CARD = 'Edit the card instead';
const CREATE_INSTEAD = 'Create an account instead';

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

// The error a rejected save of an edit shows, and the opener that shows the
// notice and a rejected create's error, under its own key, beside it.
const UPDATE_ERROR = "Couldn't save the changes";
const CREATE_ERROR_KEY = 'accounts-create';
const SHOW_CREATE_ERROR = 'Show a notice and a create error';
const UPDATE_ERROR_KEY = 'accounts-update';
const SHOW_SAVE_ERRORS = 'Show a create error and an update error';

// The error a rejected delete shows (D3).
const DELETE_ERROR = "Couldn't delete the account";

// Invented edits of Sparkasse Giro's balance and goal, and their parsed
// values.
const EDITED_BALANCE = '2.000,50';
const EDITED_BALANCE_CENTS = toCents(200_050);
const EDITED_GOAL = '75';
const EDITED_GOAL_CENTS = toCents(7_500);

// The delete confirmation's copy of AccountFormModal.dc.html, and the Modal's
// close button.
const DELETE_TITLE = 'Delete account';
const KEEP_ACCOUNT = 'Keep account';
const DELETE_ACCOUNT = 'Delete account';
const CLOSE = 'Close';

function confirmationText(name: string): string {
  return `Delete ${name}? Its imported history and recurring items are removed. This cannot be undone.`;
}

// AccountFormModal.dc.html, the danger box: a 1 px solid border in the danger
// colour over the danger tint, --space-4 inside it, the alert icon 18 px in
// the danger colour and 10 px left of the text; the text wrapping pretty, the
// name bold. Its actions follow at the Modal's --space-4, with no padding
// above them. The prototype's 14 px and text colour on the text are what the
// Modal's content already gives it, so no story can fail without them.
const BOX_BORDER = 1;
const BOX_PADDING = 13.6;
const BOX_GAP = 10;
const ALERT_SIZE = 18;
const BOLD = '700';
const DANGER = '#ed8c80';
const DANGER_TINT = 'color-mix(in srgb, #e8877b 14%, transparent)';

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

// SETTLING_ACCOUNTS with the credit card's Settlement account replaced.
function withCardSettledFrom(settledFrom: string | null): Account[] {
  return SETTLING_ACCOUNTS.map((account) =>
    account.id === 'card' ? { ...account, settledFrom } : account,
  );
}

// The sample accounts with Sparkasse Giro's Goal at 0, no goal.
const NO_GOAL_ACCOUNTS: Account[] = SAMPLE_ACCOUNTS.map((account) =>
  account.id === 'sparkasse' ? { ...account, goal: toCents(0) } : account,
);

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
  const known = [
    CREATE_ERROR,
    UPDATE_ERROR,
    DELETE_ERROR,
    OTHER_TITLE,
    OTHER_KEYED_TITLE,
  ];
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

// A button that shows two other snackbars beside a save's error: one without
// a key, and a rejected create's error under its key, as the create form
// shows it. With the save's error they are three, as many as SnackbarHost
// shows at once.
function NoticeAndCreateError() {
  const { notify } = useSnackbars();
  return (
    <button
      type="button"
      onClick={() => {
        notify({ tone: 'info', title: OTHER_TITLE });
        notify({ key: CREATE_ERROR_KEY, tone: 'error', title: CREATE_ERROR });
      }}
    >
      {SHOW_CREATE_ERROR}
    </button>
  );
}

// A button that shows a rejected create's error and a rejected save's error,
// each under its key, as the forms show them. With a delete's error they are
// three, as many as SnackbarHost shows at once.
function CreateAndUpdateErrors() {
  const { notify } = useSnackbars();
  return (
    <button
      type="button"
      onClick={() => {
        notify({ key: CREATE_ERROR_KEY, tone: 'error', title: CREATE_ERROR });
        notify({ key: UPDATE_ERROR_KEY, tone: 'error', title: UPDATE_ERROR });
      }}
    >
      {SHOW_SAVE_ERRORS}
    </button>
  );
}

// The open form, named by its title.
async function findDialog(
  canvasElement: HTMLElement,
  title: string = TITLE,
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

// An element's markup without what differs between two renders of the same
// field: the ids the FormField links its label with, and the value and
// selection a control holds, which each Story reads from the control.
const UNSTABLE_ATTRIBUTES = ['id', 'for', 'value', 'selected'];

function cleanedCopyOf(element: Element): Element {
  const copy = element.cloneNode(true);
  if (!(copy instanceof Element)) {
    throw new Error('no element');
  }
  for (const node of [copy, ...copy.querySelectorAll('*')]) {
    for (const name of UNSTABLE_ATTRIBUTES) {
      node.removeAttribute(name);
    }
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
    cleanedCopyOf(fieldOf(dialog, label)).isEqualNode(
      cleanedCopyOf(findReference(canvasElement, testId)),
    ),
    `the ${label} field as AccountFormModal.dc.html draws it`,
  ).toBe(true);
}

function optionsOf(
  select: HTMLSelectElement,
): { value: string; label: string }[] {
  return [...select.options].map((option) => ({
    value: option.value,
    label: option.text,
  }));
}

// The form's values, as the user sees them, the balance and the goal under
// their labels.
async function expectValues(
  dialog: HTMLElement,
  values: { name: string; type: string; balance: string; goal: string },
  labels: { balanceLabel: string; goalLabel: string } = {
    balanceLabel: BALANCE_TODAY,
    goalLabel: GOAL_GROW,
  },
): Promise<void> {
  await expect(inputOf(dialog, NAME).value, 'name').toBe(values.name);
  await expect(selectOf(dialog, TYPE).value, 'type').toBe(values.type);
  await expect(inputOf(dialog, labels.balanceLabel).value, 'balance').toBe(
    values.balance,
  );
  await expect(inputOf(dialog, labels.goalLabel).value, 'goal').toBe(
    values.goal,
  );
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
    [
      'balance-edit',
      <FormField label={BALANCE_TODAY} hint={CORRECTION_HINT}>
        <Input value="" suffix={EURO} align="right" numeric onChange={noop} />
      </FormField>,
    ],
    [
      'restschuld-edit',
      <FormField label={RESTSCHULD_TODAY} hint={CORRECTION_HINT}>
        <Input value="" suffix={EURO} align="right" numeric onChange={noop} />
      </FormField>,
    ],
    ['cancel', <Button variant="secondary" label={CANCEL} />],
    ['delete', <Button variant="danger" icon="trash" label={DELETE} />],
    ['keep-account', <Button variant="secondary" label={KEEP_ACCOUNT} />],
    [
      'delete-account',
      <Button variant="danger" icon="trash" label={DELETE_ACCOUNT} />,
    ],
    ['alert', <Icon glyph="alert" size={ALERT_SIZE} />],
    [
      'create-disabled',
      <Button variant="primary" icon="check" label={CREATE} disabled />,
    ],
    [
      'save-enabled',
      <Button variant="primary" icon="check" label={SAVE_CHANGES} />,
    ],
    [
      'save-disabled',
      <Button variant="primary" icon="check" label={SAVE_CHANGES} disabled />,
    ],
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
    [
      'delete-error',
      <SnackbarHost
        items={[{ id: 'delete-error', tone: 'error', title: DELETE_ERROR }]}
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

function renderWithProviders(content: ReactNode, today: Date = TODAY) {
  return (
    <TodayProvider today={today}>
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

// Its content once the accounts are read, as AccountList, which owns the
// modal, renders nothing before.
function WhenReady({ children }: { children: ReactNode }) {
  const { status } = useAccounts();
  return status === 'ready' ? <>{children}</> : null;
}

// The modal once the accounts are read, with the Story's args.
function renderWhenReady(args: AccountFormModalProps) {
  return renderWithProviders(
    <WhenReady>
      <AccountFormModal {...args} />
    </WhenReady>,
  );
}

// A form that the opener beside it opens again once Cancel has closed it.
function Reopening({ accountId }: { accountId?: string }) {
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
        accountId={accountId}
        onClose={() => {
          setOpen(false);
        }}
      />
    </>
  );
}

// An edit form for Sparkasse Giro whose accountId the openers beside it
// change: to the credit card, then to none.
function Switching() {
  const [accountId, setAccountId] = useState('sparkasse');
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setAccountId('card');
        }}
      >
        {EDIT_THE_CARD}
      </button>
      <button
        type="button"
        onClick={() => {
          setAccountId('');
        }}
      >
        {CREATE_INSTEAD}
      </button>
      <AccountFormModal open accountId={accountId} onClose={noop} />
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
      theButton(dialog, CANCEL).isEqualNode(
        findReference(canvasElement, 'cancel'),
      ),
      'Cancel, secondary',
    ).toBe(true);
    await expect(
      theButton(dialog, CREATE).isEqualNode(
        findReference(canvasElement, 'create-disabled'),
      ),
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

// A positive account: the Modal of width 500 titled "Edit account", its
// subtitle the label and Projection rule of its type; the form filled with
// its name, type, Balance today and Goal as formatCentsForInput writes them;
// the balance hint naming the correction dated Today; Cancel, and Save
// changes enabled in place of Create account. This replaces ticket 13's
// AccountIdPresent, which showed no form for a present accountId.
export const EditPositiveAccount: Story = {
  args: { accountId: 'sparkasse' },
  render: renderWhenReady,
  play: async ({ args, canvasElement }) => {
    const dialog = await findDialog(canvasElement, EDIT_TITLE);
    await expect(
      within(canvasElement).getAllByRole('dialog').length,
      'one dialog',
    ).toBe(1);
    await expect(
      within(dialog).getByText(SPENDING_SUBTITLE),
      'the subtitle of the type',
    ).toBeVisible();
    await expect(
      within(dialog).queryByText(SUBTITLE),
      'no create subtitle',
    ).toBeNull();
    await expect(boxOf(dialog).width, 'width').toBeCloseTo(WIDTH, 1);

    await expectValues(dialog, SPARKASSE_VALUES);
    await expectField(canvasElement, dialog, NAME, 'name');
    await expectField(canvasElement, dialog, TYPE, 'type-spending');
    await expectField(canvasElement, dialog, BALANCE_TODAY, 'balance-edit');
    await expectField(canvasElement, dialog, GOAL_GROW, 'goal-grow');
    await expect(
      within(dialog).getByText(CORRECTION_HINT),
      'the correction hint',
    ).toBeVisible();
    await expect(
      within(dialog).queryByText(BALANCE_HINT),
      'no anchor hint',
    ).toBeNull();
    await expect(
      within(dialog).queryByText(SETTLED_FROM),
      'no Settled from',
    ).toBeNull();

    await expect(
      theButton(dialog, CANCEL).isEqualNode(
        findReference(canvasElement, 'cancel'),
      ),
      'Cancel, secondary',
    ).toBe(true);
    await expect(
      theButton(dialog, SAVE_CHANGES).isEqualNode(
        findReference(canvasElement, 'save-enabled'),
      ),
      'Save changes, primary with check, enabled',
    ).toBe(true);
    await expect(
      within(dialog).queryByRole('button', { name: CREATE }),
      'no Create account',
    ).toBeNull();
    await expect(args.onClose).not.toHaveBeenCalled();
  },
};

// A credit card: its negative balance, its cap goal, and its own Settlement
// account under Settled from, not the first of the options.
export const EditCreditCard: Story = {
  args: { accountId: 'card' },
  render: renderWhenReady,
  beforeEach: () => {
    bridge = installFakeAccounts(SETTLING_ACCOUNTS);
  },
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement, EDIT_TITLE);
    await expect(
      within(dialog).getByText(CARD_SUBTITLE),
      'the subtitle of a credit card',
    ).toBeVisible();
    await expectValues(dialog, CARD_VALUES, CARD_LABELS);
    await expectField(canvasElement, dialog, TYPE, 'type-card');
    await expectField(canvasElement, dialog, BALANCE_TODAY, 'balance-edit');
    await expectField(canvasElement, dialog, GOAL_CAP, 'goal-cap');
    await expectField(canvasElement, dialog, SETTLED_FROM, 'settled-two');
    await expect(
      optionsOf(selectOf(dialog, SETTLED_FROM)),
      'income and spending accounts in creation order',
    ).toEqual(SETTLED_OPTIONS);
    await expect(
      selectOf(dialog, SETTLED_FROM).value,
      'its Settlement account',
    ).toBe('postbank');
  },
};

// A credit card whose Settlement account is no longer among the income and
// spending accounts shows the first of them under Settled from.
export const EditCreditCardSettlementGone: Story = {
  args: { accountId: 'card' },
  render: renderWhenReady,
  beforeEach: () => {
    bridge = installFakeAccounts(withCardSettledFrom('renault'));
  },
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement, EDIT_TITLE);
    await expectValues(dialog, CARD_VALUES, CARD_LABELS);
    await expect(
      selectOf(dialog, SETTLED_FROM).value,
      'the first to settle from',
    ).toBe('sparkasse');
  },
};

// A credit card with no Settlement account shows the first income or
// spending account under Settled from.
export const EditCreditCardSettlementMissing: Story = {
  args: { accountId: 'card' },
  render: renderWhenReady,
  beforeEach: () => {
    bridge = installFakeAccounts(withCardSettledFrom(null));
  },
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement, EDIT_TITLE);
    await expectValues(dialog, CARD_VALUES, CARD_LABELS);
    await expect(
      selectOf(dialog, SETTLED_FROM).value,
      'the first to settle from',
    ).toBe('sparkasse');
  },
};

// A Goal of 0 shows as 0,00.
export const EditNoGoal: Story = {
  args: { accountId: 'sparkasse' },
  render: renderWhenReady,
  beforeEach: () => {
    bridge = installFakeAccounts(NO_GOAL_ACCOUNTS);
  },
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement, EDIT_TITLE);
    await expectValues(dialog, { ...SPARKASSE_VALUES, goal: '0,00' });
  },
};

// The subtitle follows the type chosen in the form, and the balance keeps the
// correction hint under its mortgage label.
export const EditLiveSubtitle: Story = {
  args: { accountId: 'sparkasse' },
  render: renderWhenReady,
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement, EDIT_TITLE);
    await expect(within(dialog).getByText(SPENDING_SUBTITLE)).toBeVisible();

    await userEvent.selectOptions(selectOf(dialog, TYPE), 'Mortgage');
    await expect(
      within(dialog).getByText(MORTGAGE_SUBTITLE),
      'the mortgage subtitle',
    ).toBeVisible();
    await expect(
      within(dialog).queryByText(SPENDING_SUBTITLE),
      'the spending subtitle gone',
    ).toBeNull();
    await expectField(
      canvasElement,
      dialog,
      RESTSCHULD_TODAY,
      'restschuld-edit',
    );
    await expectField(canvasElement, dialog, GOAL_REDUCE, 'goal-reduce');

    await userEvent.selectOptions(selectOf(dialog, TYPE), 'Savings');
    await expect(
      within(dialog).getByText(SAVINGS_SUBTITLE),
      'the savings subtitle',
    ).toBeVisible();
    await expect(
      within(dialog).queryByText(MORTGAGE_SUBTITLE),
      'the mortgage subtitle gone',
    ).toBeNull();
  },
};

// The correction hint names Today as formatDay writes it, whatever day it is.
export const EditCorrectionHintFollowsToday: Story = {
  args: { accountId: 'sparkasse' },
  render: (args) =>
    renderWithProviders(
      <WhenReady>
        <AccountFormModal {...args} />
      </WhenReady>,
      OTHER_TODAY,
    ),
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement, EDIT_TITLE);
    await expect(
      within(dialog).getByText(OTHER_CORRECTION_HINT),
      'the correction dated Today',
    ).toBeVisible();
    await expect(
      within(dialog).queryByText(CORRECTION_HINT),
      'not 26 Oct 2026',
    ).toBeNull();
  },
};

// Save changes is disabled while the trimmed name is empty or the balance
// does not parse, as Create account is, and enabled once both are valid.
export const EditSaveDisabledUntilValid: Story = {
  args: { accountId: 'sparkasse' },
  render: renderWhenReady,
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement, EDIT_TITLE);
    const name = inputOf(dialog, NAME);
    const balance = inputOf(dialog, BALANCE_TODAY);
    const save = theButton(dialog, SAVE_CHANGES);
    await expect(save, 'filled').toBeEnabled();

    await userEvent.clear(name);
    await expect(save, 'no name').toBeDisabled();
    await expect(
      save.isEqualNode(findReference(canvasElement, 'save-disabled')),
      'Save changes, primary with check, disabled',
    ).toBe(true);

    await userEvent.type(name, BLANK_NAME);
    await expect(save, 'a blank name').toBeDisabled();

    await userEvent.clear(name);
    await userEvent.type(name, TYPED_NAME);
    await expect(save, 'both valid').toBeEnabled();

    await userEvent.clear(balance);
    await expect(save, 'an empty balance').toBeDisabled();

    await userEvent.type(balance, UNPARSEABLE_BALANCE);
    await expect(save, 'an unparseable balance').toBeDisabled();
    await expect(within(dialog).queryByRole('alert'), 'no alert').toBeNull();

    await userEvent.clear(balance);
    await userEvent.type(balance, TYPED_BALANCE);
    await expect(save, 'valid again').toBeEnabled();
  },
};

// An accountId that names no account fills the create defaults, as store.js
// does, in the edit Modal.
export const EditUnknownAccount: Story = {
  args: { accountId: UNKNOWN_ID },
  render: renderWhenReady,
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement, EDIT_TITLE);
    await expectValues(dialog, {
      name: '',
      type: 'spending',
      balance: '',
      goal: '',
    });
    await expect(theButton(dialog, SAVE_CHANGES)).toBeDisabled();
  },
};

// A change of accountId refills the form: from Sparkasse Giro, edited, to the
// credit card, then to the create defaults for no accountId.
export const EditSwitchingAccountRefills: Story = {
  render: () =>
    renderWithProviders(
      <WhenReady>
        <Switching />
      </WhenReady>,
    ),
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement, EDIT_TITLE);
    await expectValues(dialog, SPARKASSE_VALUES);
    await userEvent.clear(inputOf(dialog, NAME));
    await userEvent.type(inputOf(dialog, NAME), TYPED_NAME);
    await userEvent.clear(inputOf(dialog, GOAL_GROW));
    await userEvent.type(inputOf(dialog, GOAL_GROW), TYPED_GOAL);

    await userEvent.click(
      within(canvasElement).getByRole('button', { name: EDIT_THE_CARD }),
    );
    const card = await findDialog(canvasElement, EDIT_TITLE);
    await expectValues(card, CARD_VALUES, CARD_LABELS);
    await expect(
      selectOf(card, SETTLED_FROM).value,
      'its Settlement account',
    ).toBe('postbank');
    await expect(within(card).getByText(CARD_SUBTITLE)).toBeVisible();

    await userEvent.clear(inputOf(card, NAME));
    await userEvent.type(inputOf(card, NAME), TYPED_NAME);
    await userEvent.click(
      within(canvasElement).getByRole('button', { name: CREATE_INSTEAD }),
    );
    const created = await findDialog(canvasElement);
    await expectValues(created, {
      name: '',
      type: 'spending',
      balance: '',
      goal: '',
    });
    await expect(theButton(created, CREATE)).toBeDisabled();
  },
};

// Opening the edit form again refills it with the account's values.
export const EditReopeningRefills: Story = {
  render: () =>
    renderWithProviders(
      <WhenReady>
        <Reopening accountId="sparkasse" />
      </WhenReady>,
    ),
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement, EDIT_TITLE);
    await userEvent.clear(inputOf(dialog, NAME));
    await userEvent.type(inputOf(dialog, NAME), TYPED_NAME);
    await userEvent.clear(inputOf(dialog, BALANCE_TODAY));
    await userEvent.type(inputOf(dialog, BALANCE_TODAY), TYPED_BALANCE);
    await userEvent.selectOptions(selectOf(dialog, TYPE), 'Savings');

    await userEvent.click(theButton(dialog, CANCEL));
    await expect(
      within(canvasElement).queryByRole('dialog'),
      'closed',
    ).toBeNull();

    await userEvent.click(
      within(canvasElement).getByRole('button', { name: OPEN_THE_FORM }),
    );
    const reopened = await findDialog(canvasElement, EDIT_TITLE);
    await expectValues(reopened, SPARKASSE_VALUES);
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
      theRegion(canvasElement).isEqualNode(
        findReference(canvasElement, 'create-error'),
      ),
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
    const before = cleanedCopyOf(dialog);

    await userEvent.click(theButton(dialog, CREATE));
    await waitForDrafts(1);
    await userEvent.click(theButton(dialog, CREATE));
    await pause(SETTLE_MS);

    await expect(draftsSent(), 'no second request').toHaveLength(1);
    await expect(
      cleanedCopyOf(dialog).isEqualNode(before),
      'nothing on screen changed',
    ).toBe(true);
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

// The updates the Fake bridge received on accounts:update, in order.
function updatesSent(): unknown[] {
  return (bridge?.requests ?? [])
    .filter((request) => request.channel === 'accounts:update')
    .map((request) => request.request);
}

// Waits until the Fake bridge has received this many updates.
async function waitForUpdates(count: number): Promise<void> {
  await waitFor(async () => {
    await expect(updatesSent(), 'the updates sent').toHaveLength(count);
  });
}

// Replaces Sparkasse Giro's name, with spaces around it, its balance and its
// goal.
async function editSparkasse(dialog: HTMLElement): Promise<void> {
  await userEvent.clear(inputOf(dialog, NAME));
  await userEvent.type(inputOf(dialog, NAME), SPACED_NAME);
  await userEvent.clear(inputOf(dialog, BALANCE_TODAY));
  await userEvent.type(inputOf(dialog, BALANCE_TODAY), EDITED_BALANCE);
  await userEvent.clear(inputOf(dialog, GOAL_GROW));
  await userEvent.type(inputOf(dialog, GOAL_GROW), EDITED_GOAL);
}

// The update editSparkasse makes: Sparkasse Giro's id, the trimmed name, the
// parsed balance and goal, no Settlement account, and Today as YYYY-MM-DD.
const SPARKASSE_UPDATE: AccountUpdate = {
  id: 'sparkasse',
  name: TYPED_NAME,
  type: 'spending',
  balanceToday: EDITED_BALANCE_CENTS,
  goal: EDITED_GOAL_CENTS,
  settledFrom: null,
  today: TODAY_ISO,
};

// Save changes sends one accounts:update with the update: the account's id,
// the trimmed name, the type, the parsed balance and goal, no Settlement
// account for a type other than a credit card, and Today as YYYY-MM-DD; then
// it calls onClose. No accounts:create is sent and no snackbar shows. This
// replaces ticket 19's EditSaveSendsNothing, which pinned that Save changes
// sent nothing until this ticket.
export const EditSave: Story = {
  args: { accountId: 'sparkasse' },
  render: renderWhenReady,
  play: async ({ args, canvasElement }) => {
    const dialog = await findDialog(canvasElement, EDIT_TITLE);
    await editSparkasse(dialog);
    await userEvent.click(theButton(dialog, SAVE_CHANGES));

    await waitFor(async () => {
      await expect(args.onClose).toHaveBeenCalledTimes(1);
    });
    await expect(updatesSent(), 'one update with the edits').toEqual([
      SPARKASSE_UPDATE,
    ]);
    await expect(draftsSent(), 'no accounts:create').toEqual([]);
    await expect(shownTitles(canvasElement), 'no snackbar').toEqual([]);
  },
};

// A goal left empty is saved as 0.
export const EditSaveEmptyGoal: Story = {
  args: { accountId: 'sparkasse' },
  render: renderWhenReady,
  play: async ({ args, canvasElement }) => {
    const dialog = await findDialog(canvasElement, EDIT_TITLE);
    await editSparkasse(dialog);
    await userEvent.clear(inputOf(dialog, GOAL_GROW));
    await userEvent.click(theButton(dialog, SAVE_CHANGES));

    await waitFor(async () => {
      await expect(args.onClose).toHaveBeenCalledTimes(1);
    });
    await expect(updatesSent(), 'the goal saved as 0').toEqual([
      { ...SPARKASSE_UPDATE, goal: toCents(0) },
    ]);
  },
};

// A credit card saved unchanged is saved with its values as the form shows
// them and its own Settlement account.
export const EditSaveCreditCard: Story = {
  args: { accountId: 'card' },
  render: renderWhenReady,
  beforeEach: () => {
    bridge = installFakeAccounts(SETTLING_ACCOUNTS);
  },
  play: async ({ args, canvasElement }) => {
    const dialog = await findDialog(canvasElement, EDIT_TITLE);
    await expectValues(dialog, CARD_VALUES, CARD_LABELS);
    await userEvent.click(theButton(dialog, SAVE_CHANGES));

    await waitFor(async () => {
      await expect(args.onClose).toHaveBeenCalledTimes(1);
    });
    const update: AccountUpdate = {
      id: 'card',
      name: CARD_VALUES.name,
      type: 'card',
      balanceToday: CARD_BALANCE_CENTS,
      goal: CARD_GOAL_CENTS,
      settledFrom: 'postbank',
      today: TODAY_ISO,
    };
    await expect(updatesSent(), 'its own Settlement account').toEqual([update]);
  },
};

// A rejected save keeps the modal open with the form as entered and shows the
// error snackbar in the Notifications region: tone error, "Couldn't save the
// changes", no message, no action, the close button only. It stays until
// dismissed; a second rejection replaces it.
export const EditRejectedSave: Story = {
  args: { accountId: 'sparkasse' },
  render: renderWhenReady,
  beforeEach: () => {
    bridge = installFakeAccounts(SAMPLE_ACCOUNTS, {
      failing: ['accounts:update'],
    });
  },
  play: async ({ args, canvasElement }) => {
    const dialog = await findDialog(canvasElement, EDIT_TITLE);
    await expect(shownTitles(canvasElement), 'no snackbar yet').toEqual([]);
    await userEvent.selectOptions(selectOf(dialog, TYPE), 'Savings');
    await editSparkasse(dialog);
    await userEvent.click(theButton(dialog, SAVE_CHANGES));

    await waitFor(async () => {
      await expect(shownTitles(canvasElement)).toEqual([UPDATE_ERROR]);
    });
    await expect(
      theRegion(canvasElement).isEqualNode(
        findReference(canvasElement, 'update-error'),
      ),
      'the error snackbar, its title and a close button only',
    ).toBe(true);
    await expect(updatesSent(), 'one update').toHaveLength(1);
    await expect(args.onClose).not.toHaveBeenCalled();
    await expect(
      await findDialog(canvasElement, EDIT_TITLE),
      'still open',
    ).toBe(dialog);
    await expectValues(dialog, {
      name: SPACED_NAME,
      type: 'savings',
      balance: EDITED_BALANCE,
      goal: EDITED_GOAL,
    });
    await expect(theButton(dialog, SAVE_CHANGES)).toBeEnabled();

    await pause(SETTLE_MS);
    await expect(shownTitles(canvasElement), 'still shown').toEqual([
      UPDATE_ERROR,
    ]);

    await userEvent.click(theButton(dialog, SAVE_CHANGES));
    await waitForUpdates(2);
    await pause(SETTLE_MS);
    await expect(shownTitles(canvasElement), 'replaced, not added').toEqual([
      UPDATE_ERROR,
    ]);

    await userEvent.click(
      within(theRegion(canvasElement)).getByRole('button', { name: DISMISS }),
    );
    await expect(shownTitles(canvasElement), 'dismissed').toEqual([]);
    await expect(args.onClose).not.toHaveBeenCalled();
  },
};

// A rejected save, then a successful one: the success removes "Couldn't save
// the changes", and the other snackbars shown beside it stay: one without a
// key, and a rejected create's error under its own key.
export const EditSaveAfterRejectedSave: Story = {
  args: { accountId: 'sparkasse' },
  render: (args) =>
    renderWithProviders(
      <>
        <NoticeAndCreateError />
        <WhenReady>
          <AccountFormModal {...args} />
        </WhenReady>
      </>,
    ),
  beforeEach: () => {
    bridge = installFakeAccounts(SAMPLE_ACCOUNTS, {
      failing: ['accounts:update'],
    });
  },
  play: async ({ args, canvasElement }) => {
    const dialog = await findDialog(canvasElement, EDIT_TITLE);
    await userEvent.click(
      within(canvasElement).getByRole('button', { name: SHOW_CREATE_ERROR }),
    );
    await editSparkasse(dialog);
    await userEvent.click(theButton(dialog, SAVE_CHANGES));
    await waitFor(async () => {
      await expect(shownTitles(canvasElement)).toEqual([
        OTHER_TITLE,
        CREATE_ERROR,
        UPDATE_ERROR,
      ]);
    });

    // The next save succeeds.
    bridge = installFakeAccounts(SAMPLE_ACCOUNTS);
    await userEvent.click(theButton(dialog, SAVE_CHANGES));

    await waitFor(async () => {
      await expect(args.onClose).toHaveBeenCalledTimes(1);
    });
    await expect(updatesSent(), 'one successful update').toEqual([
      SPARKASSE_UPDATE,
    ]);
    await expect(
      shownTitles(canvasElement),
      'the error gone, the others kept',
    ).toEqual([OTHER_TITLE, CREATE_ERROR]);
  },
};

// While the save is pending, a second press of Save changes sends no second
// request, and nothing on screen changes.
export const EditSecondPressWhilePending: Story = {
  args: { accountId: 'sparkasse' },
  render: renderWhenReady,
  beforeEach: () => {
    bridge = installFakeAccounts(SAMPLE_ACCOUNTS, {
      pending: ['accounts:update'],
    });
  },
  play: async ({ args, canvasElement }) => {
    const dialog = await findDialog(canvasElement, EDIT_TITLE);
    await editSparkasse(dialog);
    const before = dialog.cloneNode(true);

    await userEvent.click(theButton(dialog, SAVE_CHANGES));
    await waitForUpdates(1);
    await userEvent.click(theButton(dialog, SAVE_CHANGES));
    await pause(SETTLE_MS);

    await expect(updatesSent(), 'no second request').toHaveLength(1);
    await expect(dialog.isEqualNode(before), 'nothing on screen changed').toBe(
      true,
    );
    await expectValues(dialog, {
      name: SPACED_NAME,
      type: 'spending',
      balance: EDITED_BALANCE,
      goal: EDITED_GOAL,
    });
    await expect(args.onClose).not.toHaveBeenCalled();
    await expect(shownTitles(canvasElement), 'no snackbar').toEqual([]);
  },
};

// The danger box of the confirmation, found by the name in bold: the box, its
// text, its icon and the bold name.
function dangerBoxOf(
  dialog: HTMLElement,
  name: string,
): {
  box: HTMLElement;
  text: HTMLElement;
  icon: SVGElement;
  bold: HTMLElement;
} {
  const bold = within(dialog).getByText(name, { selector: 'strong' });
  const text = bold.parentElement;
  const box = text?.parentElement ?? null;
  const icon = box?.querySelector('svg') ?? null;
  if (text === null || box === null || icon === null) {
    throw new Error(`no danger box for ${name}`);
  }
  return { box, text, icon, bold };
}

// The confirmation's form is gone: no field, no Cancel, no Save changes, no
// Delete.
async function expectNoForm(dialog: HTMLElement): Promise<void> {
  await expect(within(dialog).queryByRole('textbox'), 'no field').toBeNull();
  await expect(within(dialog).queryByRole('combobox'), 'no select').toBeNull();
  for (const name of [CANCEL, SAVE_CHANGES, DELETE]) {
    await expect(
      within(dialog).queryByRole('button', { name }),
      `no ${name}`,
    ).toBeNull();
  }
}

// The edit form's actions as AccountFormModal.dc.html lays them out: the
// danger Delete with its trash icon at the left; Cancel and Save changes at
// the right, --space-2 apart; one row, --space-2 below the grid and last in
// the panel. The create form's actions stay as Layout pins them, with no
// Delete (CreateDefaults, EmptyAccountId).
export const EditActions: Story = {
  args: { accountId: 'sparkasse' },
  render: renderWhenReady,
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement, EDIT_TITLE);
    const remove = theButton(dialog, DELETE);
    await expect(
      remove.isEqualNode(findReference(canvasElement, 'delete')),
      'Delete, danger with trash',
    ).toBe(true);

    const panel = boxOf(dialog);
    const goal = boxOf(fieldOf(dialog, GOAL_GROW));
    const del = boxOf(remove);
    const cancel = boxOf(theButton(dialog, CANCEL));
    const save = boxOf(theButton(dialog, SAVE_CHANGES));
    await expect(del.left - panel.left, 'Delete at the left').toBeCloseTo(
      INSET,
      1,
    );
    await expect(panel.right - save.right, 'save at the right').toBeCloseTo(
      INSET,
      1,
    );
    await expect(save.left - cancel.right, 'actions gap').toBeCloseTo(
      ACTIONS_GAP,
      1,
    );
    await expect(del.top, 'Delete beside save').toBeCloseTo(save.top, 1);
    await expect(cancel.top, 'cancel beside save').toBeCloseTo(save.top, 1);
    await expect(save.top - goal.bottom, 'actions below the grid').toBeCloseTo(
      CONTENT_GAP + ACTIONS_PADDING_TOP,
      1,
    );
    await expect(panel.bottom - save.bottom, 'actions last').toBeCloseTo(
      INSET,
      1,
    );
  },
};

// Delete replaces the form with the confirmation titled "Delete account",
// the subtitle of the type kept: the danger box "Delete <name>? Its imported
// history and recurring items are removed. This cannot be undone." with the
// name as typed, in bold; Keep account (secondary) and Delete account
// (danger, trash) at the right, --space-2 apart, --space-4 below the box. The
// resting colours are read with the pointer held off the frame.
export const DeleteConfirmation: Story = {
  args: { accountId: 'sparkasse' },
  render: (args) =>
    renderWithProviders(
      <div data-testid="frame">
        <WhenReady>
          <AccountFormModal {...args} />
        </WhenReady>
      </div>,
    ),
  play: async ({ args, canvasElement }) => {
    const form = await findDialog(canvasElement, EDIT_TITLE);
    await userEvent.clear(inputOf(form, NAME));
    await userEvent.type(inputOf(form, NAME), TYPED_NAME);
    await userEvent.click(theButton(form, DELETE));

    const frame = within(canvasElement).getByTestId('frame');
    frame.style.pointerEvents = 'none';
    const dialog = await findDialog(canvasElement, DELETE_TITLE);
    await expect(
      within(canvasElement).getAllByRole('dialog').length,
      'one dialog',
    ).toBe(1);
    await expect(
      within(dialog).getByText(SPENDING_SUBTITLE),
      'the subtitle of the type',
    ).toBeVisible();
    await expectNoForm(dialog);

    const { box, text, icon, bold } = dangerBoxOf(dialog, TYPED_NAME);
    await expect(box.textContent, 'the warning').toBe(
      confirmationText(TYPED_NAME),
    );
    await expect(getComputedStyle(bold).fontWeight, 'the name bold').toBe(BOLD);

    await waitFor(async () => {
      await expect(box.matches(':hover'), 'hovered').toBe(false);
    });
    const look = getComputedStyle(box);
    for (const side of ['top', 'right', 'bottom', 'left']) {
      await expect(
        look.getPropertyValue(`border-${side}-width`),
        `${side} border width`,
      ).toBe(`${String(BOX_BORDER)}px`);
      await expect(
        look.getPropertyValue(`border-${side}-style`),
        `${side} border style`,
      ).toBe('solid');
      await expect(
        look.getPropertyValue(`border-${side}-color`),
        `${side} border colour`,
      ).toBe(readComputedColour(DANGER));
    }
    await expect(look.backgroundColor, 'the danger tint').toBe(
      readComputedColour(DANGER_TINT),
    );
    await expect(getComputedStyle(icon).color, 'icon colour').toBe(
      readComputedColour(DANGER),
    );
    frame.style.pointerEvents = '';

    await expect(
      icon.isEqualNode(findReference(canvasElement, 'alert')),
      'the alert icon, 18 px',
    ).toBe(true);
    await expect(
      getComputedStyle(text).getPropertyValue('text-wrap-style'),
      'text wrap',
    ).toBe('pretty');

    const panel = boxOf(dialog);
    await expect(panel.width, 'width').toBeCloseTo(WIDTH, 1);
    const outer = boxOf(box);
    const glyph = boxOf(icon);
    const words = boxOf(text);
    const inside = BOX_BORDER + BOX_PADDING;
    await expect(outer.left - panel.left, 'box left').toBeCloseTo(INSET, 1);
    await expect(panel.right - outer.right, 'box right').toBeCloseTo(INSET, 1);
    await expect(glyph.left - outer.left, 'icon left').toBeCloseTo(inside, 1);
    await expect(glyph.top - outer.top, 'icon top').toBeCloseTo(inside, 1);
    await expect(glyph.width, 'icon width').toBeCloseTo(ALERT_SIZE, 1);
    await expect(words.left - glyph.right, 'icon gap').toBeCloseTo(BOX_GAP, 1);
    await expect(words.top - outer.top, 'text top').toBeCloseTo(inside, 1);
    await expect(outer.right - words.right, 'text right').toBeCloseTo(
      inside,
      1,
    );
    await expect(outer.bottom - words.bottom, 'text bottom').toBeCloseTo(
      inside,
      1,
    );

    const keep = theButton(dialog, KEEP_ACCOUNT);
    const remove = theButton(dialog, DELETE_ACCOUNT);
    await expect(
      keep.isEqualNode(findReference(canvasElement, 'keep-account')),
      'Keep account, secondary',
    ).toBe(true);
    await expect(
      remove.isEqualNode(findReference(canvasElement, 'delete-account')),
      'Delete account, danger with trash',
    ).toBe(true);
    const keepBox = boxOf(keep);
    const removeBox = boxOf(remove);
    await expect(
      panel.right - removeBox.right,
      'Delete account at the right',
    ).toBeCloseTo(INSET, 1);
    await expect(removeBox.left - keepBox.right, 'actions gap').toBeCloseTo(
      ACTIONS_GAP,
      1,
    );
    await expect(keepBox.top, 'keep beside delete').toBeCloseTo(
      removeBox.top,
      1,
    );
    await expect(
      keepBox.top - outer.bottom,
      'actions below the box',
    ).toBeCloseTo(CONTENT_GAP, 1);
    await expect(panel.bottom - removeBox.bottom, 'actions last').toBeCloseTo(
      INSET,
      1,
    );

    await expect(args.onClose).not.toHaveBeenCalled();
    await expect(channelsAsked(), 'no request but the list').toEqual([
      'accounts:list',
    ]);
  },
};

// Keep account brings back the form as it was, edits included: the edited
// name, type, balance and goal, the subtitle of the edited type, and Delete
// again. The confirmation names the name as typed and keeps that subtitle.
export const KeepAccountRestoresTheForm: Story = {
  args: { accountId: 'sparkasse' },
  render: renderWhenReady,
  play: async ({ args, canvasElement }) => {
    const form = await findDialog(canvasElement, EDIT_TITLE);
    await userEvent.selectOptions(selectOf(form, TYPE), 'Savings');
    await editSparkasse(form);
    await userEvent.click(theButton(form, DELETE));

    const dialog = await findDialog(canvasElement, DELETE_TITLE);
    await expect(
      within(dialog).getByText(SAVINGS_SUBTITLE),
      'the subtitle of the edited type',
    ).toBeVisible();
    await expect(
      within(dialog).getByText(TYPED_NAME, { selector: 'strong' }),
      'the name as typed',
    ).toBeVisible();
    await userEvent.click(theButton(dialog, KEEP_ACCOUNT));

    const restored = await findDialog(canvasElement, EDIT_TITLE);
    await expect(
      within(canvasElement).queryByRole('dialog', { name: DELETE_TITLE }),
      'no confirmation',
    ).toBeNull();
    await expectValues(restored, {
      name: SPACED_NAME,
      type: 'savings',
      balance: EDITED_BALANCE,
      goal: EDITED_GOAL,
    });
    await expect(
      within(restored).getByText(SAVINGS_SUBTITLE),
      'the subtitle of the edited type',
    ).toBeVisible();
    await expect(theButton(restored, DELETE)).toBeEnabled();
    await expect(theButton(restored, SAVE_CHANGES)).toBeEnabled();
    await expect(args.onClose).not.toHaveBeenCalled();
    await expect(channelsAsked(), 'no request but the list').toEqual([
      'accounts:list',
    ]);
  },
};

// Opening the form again leaves the confirmation: the edit form, filled with
// the account's values.
export const ReopeningLeavesTheConfirmation: Story = {
  render: () =>
    renderWithProviders(
      <WhenReady>
        <Reopening accountId="sparkasse" />
      </WhenReady>,
    ),
  play: async ({ canvasElement }) => {
    const form = await findDialog(canvasElement, EDIT_TITLE);
    await userEvent.clear(inputOf(form, NAME));
    await userEvent.type(inputOf(form, NAME), TYPED_NAME);
    await userEvent.click(theButton(form, DELETE));
    const dialog = await findDialog(canvasElement, DELETE_TITLE);

    await userEvent.click(theButton(dialog, CLOSE));
    await expect(
      within(canvasElement).queryByRole('dialog'),
      'closed',
    ).toBeNull();

    await userEvent.click(
      within(canvasElement).getByRole('button', { name: OPEN_THE_FORM }),
    );
    const reopened = await findDialog(canvasElement, EDIT_TITLE);
    await expect(
      within(canvasElement).queryByRole('dialog', { name: DELETE_TITLE }),
      'no confirmation',
    ).toBeNull();
    await expectValues(reopened, SPARKASSE_VALUES);
    await expect(theButton(reopened, DELETE)).toBeEnabled();
  },
};

// A change of accountId leaves the confirmation: from Sparkasse Giro's to the
// credit card's edit form, and from the credit card's to the create form.
export const SwitchingLeavesTheConfirmation: Story = {
  render: () =>
    renderWithProviders(
      <WhenReady>
        <Switching />
      </WhenReady>,
    ),
  play: async ({ canvasElement }) => {
    const form = await findDialog(canvasElement, EDIT_TITLE);
    await userEvent.click(theButton(form, DELETE));
    await findDialog(canvasElement, DELETE_TITLE);

    await userEvent.click(
      within(canvasElement).getByRole('button', { name: EDIT_THE_CARD }),
    );
    const card = await findDialog(canvasElement, EDIT_TITLE);
    await expect(
      within(canvasElement).queryByRole('dialog', { name: DELETE_TITLE }),
      'no confirmation for the card',
    ).toBeNull();
    await expectValues(card, CARD_VALUES, CARD_LABELS);

    await userEvent.click(theButton(card, DELETE));
    const confirmation = await findDialog(canvasElement, DELETE_TITLE);
    await expect(
      within(confirmation).getByText(CARD_VALUES.name, { selector: 'strong' }),
      'the card named',
    ).toBeVisible();

    await userEvent.click(
      within(canvasElement).getByRole('button', { name: CREATE_INSTEAD }),
    );
    const created = await findDialog(canvasElement);
    await expect(
      within(canvasElement).queryByRole('dialog', { name: DELETE_TITLE }),
      'no confirmation for a new account',
    ).toBeNull();
    await expectValues(created, {
      name: '',
      type: 'spending',
      balance: '',
      goal: '',
    });
    await expect(
      within(created).queryByRole('button', { name: DELETE }),
      'no Delete',
    ).toBeNull();
  },
};

// The requests the Fake bridge received on accounts:delete, in order.
function deletesSent(): unknown[] {
  return (bridge?.requests ?? [])
    .filter((request) => request.channel === 'accounts:delete')
    .map((request) => request.request);
}

// Waits until the Fake bridge has received this many deletes.
async function waitForDeletes(count: number): Promise<void> {
  await waitFor(async () => {
    await expect(deletesSent(), 'the deletes sent').toHaveLength(count);
  });
}

// The modal's callbacks in the order it called them, as DeleteAccount records
// them.
let callbacks: string[] = [];

// Presses Delete on the edit form and returns the confirmation.
async function openTheConfirmation(
  canvasElement: HTMLElement,
): Promise<HTMLElement> {
  const form = await findDialog(canvasElement, EDIT_TITLE);
  await userEvent.click(theButton(form, DELETE));
  return findDialog(canvasElement, DELETE_TITLE);
}

// Delete account sends one accounts:delete with the account's id, then calls
// onDeleted, then onClose. No other write is sent and no snackbar shows. This
// replaces ticket 23's DeleteAccountSendsNothing, which pinned that Delete
// account sent nothing until this ticket.
export const DeleteAccount: Story = {
  args: { accountId: 'sparkasse', onDeleted: fn() },
  render: (args) => {
    const { onDeleted, onClose } = args;
    return renderWhenReady({
      ...args,
      onDeleted: () => {
        callbacks.push('onDeleted');
        onDeleted?.();
      },
      onClose: () => {
        callbacks.push('onClose');
        onClose();
      },
    });
  },
  beforeEach: () => {
    callbacks = [];
  },
  play: async ({ args, canvasElement }) => {
    const dialog = await openTheConfirmation(canvasElement);
    await userEvent.click(theButton(dialog, DELETE_ACCOUNT));

    await waitFor(async () => {
      await expect(args.onClose).toHaveBeenCalledTimes(1);
    });
    await expect(deletesSent(), 'one delete with the id').toEqual([
      { id: 'sparkasse' },
    ]);
    await expect(args.onDeleted).toHaveBeenCalledTimes(1);
    await expect(callbacks, 'onDeleted, then onClose').toEqual([
      'onDeleted',
      'onClose',
    ]);
    await expect(updatesSent(), 'no accounts:update').toEqual([]);
    await expect(draftsSent(), 'no accounts:create').toEqual([]);
    await expect(shownTitles(canvasElement), 'no snackbar').toEqual([]);
  },
};

// Without onDeleted, Delete account deletes and calls onClose alone.
export const DeleteAccountWithoutOnDeleted: Story = {
  args: { accountId: 'sparkasse' },
  render: renderWhenReady,
  play: async ({ args, canvasElement }) => {
    const dialog = await openTheConfirmation(canvasElement);
    await userEvent.click(theButton(dialog, DELETE_ACCOUNT));

    await waitFor(async () => {
      await expect(args.onClose).toHaveBeenCalledTimes(1);
    });
    await expect(deletesSent(), 'one delete with the id').toEqual([
      { id: 'sparkasse' },
    ]);
  },
};

// A rejected delete keeps the confirmation as it was and shows the error
// snackbar in the Notifications region: tone error, "Couldn't delete the
// account", no message, no action, the close button only. It stays until
// dismissed; a second rejection replaces it. Neither onDeleted nor onClose is
// called.
export const RejectedDelete: Story = {
  args: { accountId: 'sparkasse', onDeleted: fn() },
  render: renderWhenReady,
  beforeEach: () => {
    bridge = installFakeAccounts(SAMPLE_ACCOUNTS, {
      failing: ['accounts:delete'],
    });
  },
  play: async ({ args, canvasElement }) => {
    const dialog = await openTheConfirmation(canvasElement);
    await expect(shownTitles(canvasElement), 'no snackbar yet').toEqual([]);
    const before = dialog.cloneNode(true);
    await userEvent.click(theButton(dialog, DELETE_ACCOUNT));

    await waitFor(async () => {
      await expect(shownTitles(canvasElement)).toEqual([DELETE_ERROR]);
    });
    await expect(
      theRegion(canvasElement).isEqualNode(
        findReference(canvasElement, 'delete-error'),
      ),
      'the error snackbar, its title and a close button only',
    ).toBe(true);
    await expect(deletesSent(), 'one delete').toHaveLength(1);
    await expect(args.onDeleted).not.toHaveBeenCalled();
    await expect(args.onClose).not.toHaveBeenCalled();
    await expect(
      await findDialog(canvasElement, DELETE_TITLE),
      'still the confirmation',
    ).toBe(dialog);
    await expect(dialog.isEqualNode(before), 'the confirmation as it was').toBe(
      true,
    );
    await expect(theButton(dialog, DELETE_ACCOUNT)).toBeEnabled();

    await pause(SETTLE_MS);
    await expect(shownTitles(canvasElement), 'still shown').toEqual([
      DELETE_ERROR,
    ]);

    await userEvent.click(theButton(dialog, DELETE_ACCOUNT));
    await waitForDeletes(2);
    await pause(SETTLE_MS);
    await expect(shownTitles(canvasElement), 'replaced, not added').toEqual([
      DELETE_ERROR,
    ]);

    await userEvent.click(
      within(theRegion(canvasElement)).getByRole('button', { name: DISMISS }),
    );
    await expect(shownTitles(canvasElement), 'dismissed').toEqual([]);
    await expect(args.onDeleted).not.toHaveBeenCalled();
    await expect(args.onClose).not.toHaveBeenCalled();
  },
};

// A rejected delete, then a successful one: the success removes "Couldn't
// delete the account", and the other snackbars shown beside it stay: a
// rejected create's error and a rejected save's error, each under its own key
// (D4).
export const DeleteAfterRejectedDelete: Story = {
  args: { accountId: 'sparkasse', onDeleted: fn() },
  render: (args) =>
    renderWithProviders(
      <>
        <CreateAndUpdateErrors />
        <WhenReady>
          <AccountFormModal {...args} />
        </WhenReady>
      </>,
    ),
  beforeEach: () => {
    bridge = installFakeAccounts(SAMPLE_ACCOUNTS, {
      failing: ['accounts:delete'],
    });
  },
  play: async ({ args, canvasElement }) => {
    const dialog = await openTheConfirmation(canvasElement);
    await userEvent.click(
      within(canvasElement).getByRole('button', { name: SHOW_SAVE_ERRORS }),
    );
    await userEvent.click(theButton(dialog, DELETE_ACCOUNT));
    await waitFor(async () => {
      await expect(shownTitles(canvasElement)).toEqual([
        CREATE_ERROR,
        UPDATE_ERROR,
        DELETE_ERROR,
      ]);
    });

    // The next delete succeeds.
    bridge = installFakeAccounts(SAMPLE_ACCOUNTS);
    await userEvent.click(theButton(dialog, DELETE_ACCOUNT));

    await waitFor(async () => {
      await expect(args.onClose).toHaveBeenCalledTimes(1);
    });
    await expect(deletesSent(), 'one successful delete').toEqual([
      { id: 'sparkasse' },
    ]);
    await expect(args.onDeleted).toHaveBeenCalledTimes(1);
    await expect(
      shownTitles(canvasElement),
      'the error gone, the others kept',
    ).toEqual([CREATE_ERROR, UPDATE_ERROR]);
  },
};

// While the delete is pending, a second press of Delete account sends no
// second request, and nothing on screen changes.
export const DeleteSecondPressWhilePending: Story = {
  args: { accountId: 'sparkasse', onDeleted: fn() },
  render: renderWhenReady,
  beforeEach: () => {
    bridge = installFakeAccounts(SAMPLE_ACCOUNTS, {
      pending: ['accounts:delete'],
    });
  },
  play: async ({ args, canvasElement }) => {
    const dialog = await openTheConfirmation(canvasElement);
    const before = dialog.cloneNode(true);

    await userEvent.click(theButton(dialog, DELETE_ACCOUNT));
    await waitForDeletes(1);
    await userEvent.click(theButton(dialog, DELETE_ACCOUNT));
    await pause(SETTLE_MS);

    await expect(deletesSent(), 'no second request').toHaveLength(1);
    await expect(dialog.isEqualNode(before), 'nothing on screen changed').toBe(
      true,
    );
    await expect(args.onDeleted).not.toHaveBeenCalled();
    await expect(args.onClose).not.toHaveBeenCalled();
    await expect(shownTitles(canvasElement), 'no snackbar').toEqual([]);
  },
};

// While a save is pending, Delete account sends no accounts:delete: save and
// delete share one lock. The confirmation stays open, and neither onDeleted
// nor onClose is called.
export const DeleteWhileSavePending: Story = {
  args: { accountId: 'sparkasse', onDeleted: fn() },
  render: renderWhenReady,
  beforeEach: () => {
    bridge = installFakeAccounts(SAMPLE_ACCOUNTS, {
      pending: ['accounts:update'],
    });
  },
  play: async ({ args, canvasElement }) => {
    const form = await findDialog(canvasElement, EDIT_TITLE);
    await userEvent.click(theButton(form, SAVE_CHANGES));
    await waitForUpdates(1);

    const dialog = await openTheConfirmation(canvasElement);
    await userEvent.click(theButton(dialog, DELETE_ACCOUNT));
    await pause(SETTLE_MS);

    await expect(deletesSent(), 'no accounts:delete').toEqual([]);
    await expect(
      await findDialog(canvasElement, DELETE_TITLE),
      'still the confirmation',
    ).toBe(dialog);
    await expect(args.onDeleted).not.toHaveBeenCalled();
    await expect(args.onClose).not.toHaveBeenCalled();
  },
};

// More Tabs than the edit form needs to reach any of its controls.
const TAB_LIMIT = 10;

// Tabs until the button has the focus, as a keyboard user reaches it.
async function tabTo(button: HTMLElement): Promise<void> {
  for (let tabs = 0; tabs < TAB_LIMIT; tabs += 1) {
    if (document.activeElement === button) {
      break;
    }
    await userEvent.tab();
  }
  await expectFocusRing(button);
}

// Delete, pressed by keyboard, moves the focus to Keep account, with the focus
// ring, not to nowhere; Delete account is one Tab further.
export const DeleteFocusesKeepAccount: Story = {
  args: { accountId: 'sparkasse' },
  render: renderWhenReady,
  play: async ({ canvasElement }) => {
    const form = await findDialog(canvasElement, EDIT_TITLE);
    await tabTo(theButton(form, DELETE));
    await userEvent.keyboard('{Enter}');

    const dialog = await findDialog(canvasElement, DELETE_TITLE);
    await expectFocusRing(theButton(dialog, KEEP_ACCOUNT));
    await userEvent.tab();
    await expectFocusRing(theButton(dialog, DELETE_ACCOUNT));
  },
};

// Keep account, pressed by keyboard, brings the focus back to Delete, with the
// focus ring; opening the form does not focus Delete.
export const KeepAccountFocusesDelete: Story = {
  args: { accountId: 'sparkasse' },
  render: renderWhenReady,
  play: async ({ canvasElement }) => {
    const form = await findDialog(canvasElement, EDIT_TITLE);
    await expect(
      document.activeElement === theButton(form, DELETE),
      'Delete focused on opening',
    ).toBe(false);
    await tabTo(theButton(form, DELETE));
    await userEvent.keyboard('{Enter}');
    await findDialog(canvasElement, DELETE_TITLE);
    await userEvent.keyboard('{Enter}');

    const restored = await findDialog(canvasElement, EDIT_TITLE);
    await expectFocusRing(theButton(restored, DELETE));
  },
};

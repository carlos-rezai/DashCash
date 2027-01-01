import type { Account, AccountDraft, AccountUpdate } from '@dashcash/contract';
import { toCents } from '@dashcash/domain/money/cents/cents';
import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { installFakeAccounts } from '../../../test-support/fakeAccounts/fakeAccounts.ts';
import {
  installFakeBridge,
  type FakeBridge,
} from '../../../test-support/fakeBridge/fakeBridge.ts';
import { AccountsProvider, useAccounts } from './useAccounts.tsx';

// The proof of the accounts provider: a small consumer inside the provider
// shows the status and the accounts' names, over the fake accounts helper.
// The provider reads accounts:list once at mount: loading until that read
// settles, then ready with the list, or failed when it rejects. A small
// writer beside the consumer calls createAccount and shows its outcome; a
// small updater does the same with updateAccount, a small deleter with
// deleteAccount, and a small re-reader with reReadAccounts.

// Invented accounts, in an order no sort would give.
const ACCOUNTS: Account[] = [
  {
    id: 'a103',
    name: 'Invented Savings',
    type: 'savings',
    balanceToday: toCents(120_000),
    goal: toCents(10_000),
    settledFrom: null,
    lastImport: null,
  },
  {
    id: 'a101',
    name: 'Invented Giro',
    type: 'income',
    balanceToday: toCents(-4_250),
    goal: toCents(0),
    settledFrom: null,
    lastImport: null,
  },
  {
    id: 'a102',
    name: 'Invented Card',
    type: 'card',
    balanceToday: toCents(-990),
    goal: toCents(5_000),
    settledFrom: 'a101',
    lastImport: null,
  },
];

// The names of ACCOUNTS, written out again, in their order.
const EXPECTED_NAMES = ['Invented Savings', 'Invented Giro', 'Invented Card'];

const LIST_NAME = 'Accounts';

// How long a story gives the page to answer before it checks that nothing
// more happened.
const SETTLE_MS = 50;

// The Fake bridge the story installed before the provider mounted.
let bridge: FakeBridge;

function pause(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

// A small consumer: the status, then the accounts' names in a list.
function AccountsReader() {
  const { status, accounts } = useAccounts();
  return (
    <div>
      <p>{`Status: ${status}`}</p>
      <ul aria-label={LIST_NAME}>
        {accounts.map((account) => (
          <li key={account.id}>{account.name}</li>
        ))}
      </ul>
    </div>
  );
}

// The names the consumer lists, in order.
function listedNames(canvasElement: HTMLElement): (string | null)[] {
  const list = within(canvasElement).getByRole('list', { name: LIST_NAME });
  return within(list)
    .queryAllByRole('listitem')
    .map((item) => item.textContent);
}

// An invented spending account the writer creates, at Today 26 Oct 2026.
const DRAFT: AccountDraft = {
  name: 'Invented Spending',
  type: 'spending',
  balanceToday: toCents(152_960),
  goal: toCents(5_000),
  settledFrom: null,
  today: '2026-10-26',
};

const CREATE = 'Create the account';

// A small writer: a button that creates DRAFT through the provider, and the
// outcome of that write's promise.
function AccountsWriter() {
  const { createAccount } = useAccounts();
  const [outcome, setOutcome] = useState('none');
  return (
    <div>
      <button
        type="button"
        onClick={() => {
          setOutcome('pending');
          createAccount(DRAFT).then(
            () => {
              setOutcome('resolved');
            },
            () => {
              setOutcome('rejected');
            },
          );
        }}
      >
        {CREATE}
      </button>
      <p>{`Write: ${outcome}`}</p>
    </div>
  );
}

function renderWithWriter() {
  return (
    <AccountsProvider>
      <AccountsReader />
      <AccountsWriter />
    </AccountsProvider>
  );
}

// An invented update of the credit card a102, at Today 26 Oct 2026: renamed,
// with a new balance and goal.
const UPDATE: AccountUpdate = {
  id: 'a102',
  name: 'Invented Visa',
  type: 'card',
  balanceToday: toCents(-1_500),
  goal: toCents(7_500),
  settledFrom: 'a101',
  today: '2026-10-26',
};

// EXPECTED_NAMES with a102 renamed as UPDATE renames it, in its place.
const UPDATED_NAMES = ['Invented Savings', 'Invented Giro', 'Invented Visa'];

const UPDATE_BUTTON = 'Update the account';

// A small updater: a button that sends UPDATE through the provider, and the
// outcome of that write's promise.
function AccountsUpdater() {
  const { updateAccount } = useAccounts();
  const [outcome, setOutcome] = useState('none');
  return (
    <div>
      <button
        type="button"
        onClick={() => {
          setOutcome('pending');
          updateAccount(UPDATE).then(
            () => {
              setOutcome('resolved');
            },
            () => {
              setOutcome('rejected');
            },
          );
        }}
      >
        {UPDATE_BUTTON}
      </button>
      <p>{`Write: ${outcome}`}</p>
    </div>
  );
}

function renderWithUpdater() {
  return (
    <AccountsProvider>
      <AccountsReader />
      <AccountsUpdater />
    </AccountsProvider>
  );
}

// Waits until the first read has made the provider ready, then updates.
async function updateOnceReady(canvasElement: HTMLElement): Promise<void> {
  const canvas = within(canvasElement);
  await expect(await canvas.findByText('Status: ready')).toBeVisible();
  await userEvent.click(canvas.getByRole('button', { name: UPDATE_BUTTON }));
}

// The invented giro a101, which the deleter deletes.
const DELETED_ID = 'a101';

// EXPECTED_NAMES without a101, the others in their order.
const NAMES_AFTER_DELETE = ['Invented Savings', 'Invented Card'];

const DELETE_BUTTON = 'Delete the account';

// A small deleter: a button that deletes DELETED_ID through the provider, and
// the outcome of that write's promise.
function AccountsDeleter() {
  const { deleteAccount } = useAccounts();
  const [outcome, setOutcome] = useState('none');
  return (
    <div>
      <button
        type="button"
        onClick={() => {
          setOutcome('pending');
          deleteAccount(DELETED_ID).then(
            () => {
              setOutcome('resolved');
            },
            () => {
              setOutcome('rejected');
            },
          );
        }}
      >
        {DELETE_BUTTON}
      </button>
      <p>{`Write: ${outcome}`}</p>
    </div>
  );
}

function renderWithDeleter() {
  return (
    <AccountsProvider>
      <AccountsReader />
      <AccountsDeleter />
    </AccountsProvider>
  );
}

// Waits until the first read has made the provider ready, then deletes.
async function deleteOnceReady(canvasElement: HTMLElement): Promise<void> {
  const canvas = within(canvasElement);
  await expect(await canvas.findByText('Status: ready')).toBeVisible();
  await userEvent.click(canvas.getByRole('button', { name: DELETE_BUTTON }));
}

const RE_READ_BUTTON = 'Read the accounts again';

// A small re-reader: a button that calls reReadAccounts, and the outcome of
// that call's promise.
function AccountsReReader() {
  const { reReadAccounts } = useAccounts();
  const [outcome, setOutcome] = useState('none');
  return (
    <div>
      <button
        type="button"
        onClick={() => {
          setOutcome('pending');
          reReadAccounts().then(
            () => {
              setOutcome('resolved');
            },
            () => {
              setOutcome('rejected');
            },
          );
        }}
      >
        {RE_READ_BUTTON}
      </button>
      <p>{`Re-read: ${outcome}`}</p>
    </div>
  );
}

function renderWithReReader() {
  return (
    <AccountsProvider>
      <AccountsReader />
      <AccountsReReader />
    </AccountsProvider>
  );
}

// Waits until the first read has made the provider ready, then reads again.
async function reReadOnceReady(canvasElement: HTMLElement): Promise<void> {
  const canvas = within(canvasElement);
  await expect(await canvas.findByText('Status: ready')).toBeVisible();
  await userEvent.click(canvas.getByRole('button', { name: RE_READ_BUTTON }));
}

// ACCOUNTS as they are read again: a102 renamed, so that the names are
// UPDATED_NAMES.
const CHANGED_ACCOUNTS: Account[] = ACCOUNTS.map((account) =>
  account.id === UPDATE.id ? { ...account, name: UPDATE.name } : account,
);

// Answers the re-read that ReReadWaitsForTheRead holds back.
let answerReRead: (accounts: Account[]) => void;

// The provider's three writes and its re-read, by name.
const FUNCTION_NAMES = [
  'createAccount',
  'updateAccount',
  'deleteAccount',
  'reReadAccounts',
] as const;

const KEEP = 'Keep the functions';

const FUNCTIONS_NAME = 'Functions';

// What the keeper lists while each of the four is still the function it kept.
const ALL_THE_SAME = [
  'createAccount: the same',
  'updateAccount: the same',
  'deleteAccount: the same',
  'reReadAccounts: the same',
];

// Keeps the provider's state at the press of its button, then says with every
// render whether each of the four is still the function it kept. It
// renders together with the consumer, so what it says is as new as the status
// and the list on screen.
function FunctionsKeeper() {
  const state = useAccounts();
  const [kept, setKept] = useState<ReturnType<typeof useAccounts> | null>(null);
  return (
    <div>
      <button
        type="button"
        onClick={() => {
          setKept(state);
        }}
      >
        {KEEP}
      </button>
      <ul aria-label={FUNCTIONS_NAME}>
        {kept !== null &&
          FUNCTION_NAMES.map((name) => (
            <li key={name}>
              {`${name}: ${state[name] === kept[name] ? 'the same' : 'another'}`}
            </li>
          ))}
      </ul>
    </div>
  );
}

// What the keeper lists, one line for each of the four functions.
function functionLines(canvasElement: HTMLElement): (string | null)[] {
  const list = within(canvasElement).getByRole('list', {
    name: FUNCTIONS_NAME,
  });
  return within(list)
    .queryAllByRole('listitem')
    .map((item) => item.textContent);
}

// A Fake bridge whose first accounts:list answers ACCOUNTS and whose every
// later one, a re-read, answers as given; accounts:create, accounts:update and
// accounts:delete succeed.
function installWithReRead(
  reRead: () => Account[] | Promise<Account[]>,
): FakeBridge {
  let reads = 0;
  return installFakeBridge({
    'accounts:list': () => {
      reads += 1;
      return reads === 1
        ? ACCOUNTS.map((account) => ({ ...account }))
        : reRead();
    },
    'accounts:create': () => undefined,
    'accounts:update': () => undefined,
    'accounts:delete': () => undefined,
  });
}

// Waits until the first read has made the provider ready, then creates.
async function createOnceReady(canvasElement: HTMLElement): Promise<void> {
  const canvas = within(canvasElement);
  await expect(await canvas.findByText('Status: ready')).toBeVisible();
  await userEvent.click(canvas.getByRole('button', { name: CREATE }));
}

const meta = {
  title: 'Features/useAccounts',
  render: () => (
    <AccountsProvider>
      <AccountsReader />
    </AccountsProvider>
  ),
  beforeEach: () => {
    bridge = installFakeAccounts(ACCOUNTS);
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

// While accounts:list is pending the provider stays loading, with no
// accounts.
export const Loading: Story = {
  beforeEach: () => {
    bridge = installFakeAccounts(ACCOUNTS, { pending: ['accounts:list'] });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText('Status: loading')).toBeVisible();

    await pause(SETTLE_MS);

    await expect(canvas.getByText('Status: loading')).toBeVisible();
    await expect(listedNames(canvasElement)).toEqual([]);
  },
};

// Once accounts:list answers, the provider is ready with the accounts in the
// order the Bridge gave them.
export const Ready: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText('Status: ready')).toBeVisible();

    await expect(listedNames(canvasElement)).toEqual(EXPECTED_NAMES);
  },
};

// A rejecting accounts:list leaves the provider failed, with no accounts.
export const Failed: Story = {
  beforeEach: () => {
    bridge = installFakeAccounts(ACCOUNTS, { failing: ['accounts:list'] });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText('Status: failed')).toBeVisible();

    await expect(listedNames(canvasElement)).toEqual([]);
  },
};

// The provider reads accounts:list once at mount, with no request value, and
// not again once it is ready.
export const OneReadAtMount: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText('Status: ready')).toBeVisible();

    await pause(SETTLE_MS);

    await expect(bridge.requests).toEqual([
      { channel: 'accounts:list', request: undefined },
    ]);
  },
};

// createAccount sends the draft on accounts:create, then re-reads
// accounts:list; it resolves with the provider ready and the created account
// listed last.
export const CreateReReads: Story = {
  render: renderWithWriter,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await createOnceReady(canvasElement);

    await expect(await canvas.findByText('Write: resolved')).toBeVisible();
    await expect(bridge.requests).toEqual([
      { channel: 'accounts:list', request: undefined },
      { channel: 'accounts:create', request: DRAFT },
      { channel: 'accounts:list', request: undefined },
    ]);
    await expect(canvas.getByText('Status: ready')).toBeVisible();
    await expect(listedNames(canvasElement)).toEqual([
      ...EXPECTED_NAMES,
      DRAFT.name,
    ]);
  },
};

// createAccount resolves only once the re-read has settled: while the re-read
// is pending, so is the write.
export const CreateWaitsForTheReRead: Story = {
  render: renderWithWriter,
  beforeEach: () => {
    bridge = installWithReRead(() => new Promise<never>(() => undefined));
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await createOnceReady(canvasElement);

    await expect(await canvas.findByText('Write: pending')).toBeVisible();
    await pause(SETTLE_MS);

    await expect(
      bridge.requests.map((request) => request.channel),
      'the re-read asked for',
    ).toEqual(['accounts:list', 'accounts:create', 'accounts:list']);
    await expect(canvas.getByText('Write: pending')).toBeVisible();
  },
};

// A rejected accounts:create makes createAccount reject; the provider stays
// ready with the accounts it had.
export const RejectedCreateRejects: Story = {
  render: renderWithWriter,
  beforeEach: () => {
    bridge = installFakeAccounts(ACCOUNTS, { failing: ['accounts:create'] });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await createOnceReady(canvasElement);

    await expect(await canvas.findByText('Write: rejected')).toBeVisible();
    await expect(bridge.requests, 'the write sent').toContainEqual({
      channel: 'accounts:create',
      request: DRAFT,
    });
    await expect(canvas.getByText('Status: ready')).toBeVisible();
    await expect(listedNames(canvasElement)).toEqual(EXPECTED_NAMES);
  },
};

// A re-read that rejects after a successful accounts:create sets the provider
// failed, with no accounts, as a failed first read does; createAccount still
// resolves.
export const FailedReReadSetsFailed: Story = {
  render: renderWithWriter,
  beforeEach: () => {
    bridge = installWithReRead(() => {
      throw new Error('the re-read fails');
    });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await createOnceReady(canvasElement);

    await expect(await canvas.findByText('Write: resolved')).toBeVisible();
    await expect(await canvas.findByText('Status: failed')).toBeVisible();
    await expect(listedNames(canvasElement)).toEqual([]);
    await expect(
      bridge.requests.map((request) => request.channel),
      'the write, then the re-read',
    ).toEqual(['accounts:list', 'accounts:create', 'accounts:list']);
  },
};

// updateAccount sends the update on accounts:update, then re-reads
// accounts:list; it resolves with the provider ready and the updated account
// listed in its place.
export const UpdateReReads: Story = {
  render: renderWithUpdater,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await updateOnceReady(canvasElement);

    await expect(await canvas.findByText('Write: resolved')).toBeVisible();
    await expect(bridge.requests).toEqual([
      { channel: 'accounts:list', request: undefined },
      { channel: 'accounts:update', request: UPDATE },
      { channel: 'accounts:list', request: undefined },
    ]);
    await expect(canvas.getByText('Status: ready')).toBeVisible();
    await expect(listedNames(canvasElement)).toEqual(UPDATED_NAMES);
  },
};

// updateAccount resolves only once the re-read has settled: while the re-read
// is pending, so is the write.
export const UpdateWaitsForTheReRead: Story = {
  render: renderWithUpdater,
  beforeEach: () => {
    bridge = installWithReRead(() => new Promise<never>(() => undefined));
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await updateOnceReady(canvasElement);

    await expect(await canvas.findByText('Write: pending')).toBeVisible();
    await pause(SETTLE_MS);

    await expect(
      bridge.requests.map((request) => request.channel),
      'the re-read asked for',
    ).toEqual(['accounts:list', 'accounts:update', 'accounts:list']);
    await expect(canvas.getByText('Write: pending')).toBeVisible();
  },
};

// A re-read that rejects after a successful accounts:update sets the provider
// failed, with no accounts, as a failed first read does; updateAccount still
// resolves.
export const FailedReReadAfterUpdateSetsFailed: Story = {
  render: renderWithUpdater,
  beforeEach: () => {
    bridge = installWithReRead(() => {
      throw new Error('the re-read fails');
    });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await updateOnceReady(canvasElement);

    await expect(await canvas.findByText('Write: resolved')).toBeVisible();
    await expect(await canvas.findByText('Status: failed')).toBeVisible();
    await expect(listedNames(canvasElement)).toEqual([]);
    await expect(
      bridge.requests.map((request) => request.channel),
      'the write, then the re-read',
    ).toEqual(['accounts:list', 'accounts:update', 'accounts:list']);
  },
};

// A rejected accounts:update makes updateAccount reject; the provider stays
// ready with the accounts it had.
export const RejectedUpdateRejects: Story = {
  render: renderWithUpdater,
  beforeEach: () => {
    bridge = installFakeAccounts(ACCOUNTS, { failing: ['accounts:update'] });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await updateOnceReady(canvasElement);

    await expect(await canvas.findByText('Write: rejected')).toBeVisible();
    await expect(bridge.requests, 'the write sent').toContainEqual({
      channel: 'accounts:update',
      request: UPDATE,
    });
    await expect(canvas.getByText('Status: ready')).toBeVisible();
    await expect(listedNames(canvasElement)).toEqual(EXPECTED_NAMES);
  },
};

// deleteAccount sends the id on accounts:delete, then re-reads accounts:list;
// it resolves with the provider ready and the deleted account gone, the
// others in their order.
export const DeleteReReads: Story = {
  render: renderWithDeleter,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await deleteOnceReady(canvasElement);

    await expect(await canvas.findByText('Write: resolved')).toBeVisible();
    await expect(bridge.requests).toEqual([
      { channel: 'accounts:list', request: undefined },
      { channel: 'accounts:delete', request: { id: DELETED_ID } },
      { channel: 'accounts:list', request: undefined },
    ]);
    await expect(canvas.getByText('Status: ready')).toBeVisible();
    await expect(listedNames(canvasElement)).toEqual(NAMES_AFTER_DELETE);
  },
};

// deleteAccount resolves only once the re-read has settled: while the re-read
// is pending, so is the write.
export const DeleteWaitsForTheReRead: Story = {
  render: renderWithDeleter,
  beforeEach: () => {
    bridge = installWithReRead(() => new Promise<never>(() => undefined));
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await deleteOnceReady(canvasElement);

    await expect(await canvas.findByText('Write: pending')).toBeVisible();
    await pause(SETTLE_MS);

    await expect(
      bridge.requests.map((request) => request.channel),
      'the re-read asked for',
    ).toEqual(['accounts:list', 'accounts:delete', 'accounts:list']);
    await expect(canvas.getByText('Write: pending')).toBeVisible();
  },
};

// A re-read that rejects after a successful accounts:delete sets the provider
// failed, with no accounts, as a failed first read does; deleteAccount still
// resolves.
export const FailedReReadAfterDeleteSetsFailed: Story = {
  render: renderWithDeleter,
  beforeEach: () => {
    bridge = installWithReRead(() => {
      throw new Error('the re-read fails');
    });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await deleteOnceReady(canvasElement);

    await expect(await canvas.findByText('Write: resolved')).toBeVisible();
    await expect(await canvas.findByText('Status: failed')).toBeVisible();
    await expect(listedNames(canvasElement)).toEqual([]);
    await expect(
      bridge.requests.map((request) => request.channel),
      'the write, then the re-read',
    ).toEqual(['accounts:list', 'accounts:delete', 'accounts:list']);
  },
};

// A rejected accounts:delete makes deleteAccount reject; the provider stays
// ready with the accounts it had.
export const RejectedDeleteRejects: Story = {
  render: renderWithDeleter,
  beforeEach: () => {
    bridge = installFakeAccounts(ACCOUNTS, { failing: ['accounts:delete'] });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await deleteOnceReady(canvasElement);

    await expect(await canvas.findByText('Write: rejected')).toBeVisible();
    await expect(bridge.requests, 'the write sent').toContainEqual({
      channel: 'accounts:delete',
      request: { id: DELETED_ID },
    });
    await expect(canvas.getByText('Status: ready')).toBeVisible();
    await expect(listedNames(canvasElement)).toEqual(EXPECTED_NAMES);
  },
};

// reReadAccounts reads accounts:list a second time, with no write; it resolves
// with the provider ready and the changed account listed in its place.
export const ReReadShowsTheChange: Story = {
  render: renderWithReReader,
  beforeEach: () => {
    bridge = installWithReRead(() => CHANGED_ACCOUNTS);
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await reReadOnceReady(canvasElement);

    await expect(await canvas.findByText('Re-read: resolved')).toBeVisible();
    await expect(bridge.requests).toEqual([
      { channel: 'accounts:list', request: undefined },
      { channel: 'accounts:list', request: undefined },
    ]);
    await expect(canvas.getByText('Status: ready')).toBeVisible();
    await expect(listedNames(canvasElement)).toEqual(UPDATED_NAMES);
  },
};

// reReadAccounts resolves only once the read has settled: until then it is
// pending, and the provider stays ready with the old list.
export const ReReadWaitsForTheRead: Story = {
  render: renderWithReReader,
  beforeEach: () => {
    const held = new Promise<Account[]>((resolve) => {
      answerReRead = resolve;
    });
    bridge = installWithReRead(() => held);
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await reReadOnceReady(canvasElement);
    await pause(SETTLE_MS);

    await expect(
      bridge.requests.map((request) => request.channel),
      'the re-read asked for',
    ).toEqual(['accounts:list', 'accounts:list']);
    await expect(canvas.getByText('Re-read: pending')).toBeVisible();
    await expect(canvas.getByText('Status: ready')).toBeVisible();
    await expect(listedNames(canvasElement), 'the old list').toEqual(
      EXPECTED_NAMES,
    );

    answerReRead(CHANGED_ACCOUNTS);

    await expect(await canvas.findByText('Re-read: resolved')).toBeVisible();
    await expect(listedNames(canvasElement), 'the new list').toEqual(
      UPDATED_NAMES,
    );
  },
};

// A re-read that rejects sets the provider failed, with no accounts, as a
// failed first read does; reReadAccounts still resolves.
export const FailedReReadResolves: Story = {
  render: renderWithReReader,
  beforeEach: () => {
    bridge = installWithReRead(() => {
      throw new Error('the re-read fails');
    });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await reReadOnceReady(canvasElement);

    await expect(await canvas.findByText('Re-read: resolved')).toBeVisible();
    await expect(await canvas.findByText('Status: failed')).toBeVisible();
    await expect(listedNames(canvasElement)).toEqual([]);
  },
};

// createAccount, updateAccount, deleteAccount and reReadAccounts are the same
// functions before and after a write that changed the list.
export const FunctionsKeptWhenTheListChanges: Story = {
  render: () => (
    <AccountsProvider>
      <AccountsReader />
      <AccountsUpdater />
      <FunctionsKeeper />
    </AccountsProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText('Status: ready')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: KEEP }));
    await updateOnceReady(canvasElement);

    await expect(await canvas.findByText('Write: resolved')).toBeVisible();
    await expect(listedNames(canvasElement), 'the list changed').toEqual(
      UPDATED_NAMES,
    );
    await expect(functionLines(canvasElement)).toEqual(ALL_THE_SAME);
  },
};

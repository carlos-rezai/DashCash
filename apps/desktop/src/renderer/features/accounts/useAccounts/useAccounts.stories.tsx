import type { Account } from '@dashcash/contract';
import { toCents } from '@dashcash/domain/money/cents/cents';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { installFakeAccounts } from '../../../test-support/fakeAccounts/fakeAccounts.ts';
import type { FakeBridge } from '../../../test-support/fakeBridge/fakeBridge.ts';
import { AccountsProvider, useAccounts } from './useAccounts.tsx';

// The proof of the accounts provider: a small consumer inside the provider
// shows the status and the accounts' names, over the fake accounts helper.
// The provider reads accounts:list once at mount: loading until that read
// settles, then ready with the list, or failed when it rejects.

// Invented accounts, in an order no sort would give.
const ACCOUNTS: Account[] = [
  {
    id: 'a103',
    name: 'Invented Savings',
    type: 'savings',
    balanceToday: toCents(120_000),
    goal: toCents(10_000),
    settledFrom: null,
  },
  {
    id: 'a101',
    name: 'Invented Giro',
    type: 'income',
    balanceToday: toCents(-4_250),
    goal: toCents(0),
    settledFrom: null,
  },
  {
    id: 'a102',
    name: 'Invented Card',
    type: 'card',
    balanceToday: toCents(-990),
    goal: toCents(5_000),
    settledFrom: 'a101',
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

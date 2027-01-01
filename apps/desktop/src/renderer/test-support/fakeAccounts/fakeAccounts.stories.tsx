import type {
  Account,
  AccountDraft,
  AppInfo,
  DashCashBridge,
} from '@dashcash/contract';
import { toCents } from '@dashcash/domain/money/cents/cents';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { installFakeAccounts, SAMPLE_ACCOUNTS } from './fakeAccounts.ts';

// The proof of the fake accounts helper: it renders nothing, and its Play
// functions install it and send requests through window.dashcash, as the
// Renderer does.

// Invented accounts, in an order no sort would give.
const ACCOUNTS: Account[] = [
  {
    id: 'story-b',
    name: 'Invented Savings',
    type: 'savings',
    balanceToday: toCents(120_000),
    goal: toCents(10_000),
    settledFrom: null,
    lastImport: null,
  },
  {
    id: 'story-a',
    name: 'Invented Giro',
    type: 'income',
    balanceToday: toCents(-4_250),
    goal: toCents(0),
    settledFrom: null,
    lastImport: null,
  },
  {
    id: 'story-c',
    name: 'Invented Card',
    type: 'card',
    balanceToday: toCents(-990),
    goal: toCents(5_000),
    settledFrom: 'story-a',
    lastImport: null,
  },
];

// The same accounts, written out again, so a change to the store or to
// ACCOUNTS cannot hide from the comparison.
const EXPECTED_ACCOUNTS: Account[] = [
  {
    id: 'story-b',
    name: 'Invented Savings',
    type: 'savings',
    balanceToday: toCents(120_000),
    goal: toCents(10_000),
    settledFrom: null,
    lastImport: null,
  },
  {
    id: 'story-a',
    name: 'Invented Giro',
    type: 'income',
    balanceToday: toCents(-4_250),
    goal: toCents(0),
    settledFrom: null,
    lastImport: null,
  },
  {
    id: 'story-c',
    name: 'Invented Card',
    type: 'card',
    balanceToday: toCents(-990),
    goal: toCents(5_000),
    settledFrom: 'story-a',
    lastImport: null,
  },
];

// Invented accounts:create requests: a savings account, then a credit card
// settled from one of ACCOUNTS.
const SAVINGS_DRAFT: AccountDraft = {
  name: 'Invented Tagesgeld',
  type: 'savings',
  balanceToday: toCents(250_000),
  goal: toCents(20_000),
  settledFrom: null,
  today: '2026-10-26',
};

const CARD_DRAFT: AccountDraft = {
  name: 'Invented Visa',
  type: 'card',
  balanceToday: toCents(-1_500),
  goal: toCents(0),
  settledFrom: 'story-a',
  today: '2026-10-27',
};

// The Accounts the drafts become: store.js's ids a101, a102, the balance as
// given, and no Today.
const CREATED_SAVINGS: Account = {
  id: 'a101',
  name: 'Invented Tagesgeld',
  type: 'savings',
  balanceToday: toCents(250_000),
  goal: toCents(20_000),
  settledFrom: null,
  lastImport: null,
};

const CREATED_CARD: Account = {
  id: 'a102',
  name: 'Invented Visa',
  type: 'card',
  balanceToday: toCents(-1_500),
  goal: toCents(0),
  settledFrom: 'story-a',
  lastImport: null,
};

// Invented accounts:update requests: the credit card renamed, with a new
// balance, Goal and Settlement account, and the savings account turned into a
// spending account.
const CARD_UPDATE: AccountDraft & { id: string } = {
  id: 'story-c',
  name: 'Invented Visa Gold',
  type: 'card',
  balanceToday: toCents(-12_345),
  goal: toCents(7_500),
  settledFrom: 'story-b',
  today: '2026-10-26',
};

const SAVINGS_UPDATE: AccountDraft & { id: string } = {
  id: 'story-b',
  name: 'Invented Spending',
  type: 'spending',
  balanceToday: toCents(98_760),
  goal: toCents(0),
  settledFrom: null,
  today: '2026-10-27',
};

// The Accounts the updates make: the same ids in the same places, the fields
// replaced, the balance as entered, and no Today.
const UPDATED_CARD: Account = {
  id: 'story-c',
  name: 'Invented Visa Gold',
  type: 'card',
  balanceToday: toCents(-12_345),
  goal: toCents(7_500),
  settledFrom: 'story-b',
  lastImport: null,
};

const UPDATED_SAVINGS: Account = {
  id: 'story-b',
  name: 'Invented Spending',
  type: 'spending',
  balanceToday: toCents(98_760),
  goal: toCents(0),
  settledFrom: null,
  lastImport: null,
};

// The sample accounts a delete leaves, written out again: the Postbank Giro's
// neighbours in their places, and the Visa Card settled from it, whose
// Settlement account a delete of the Postbank Giro clears.
const SPARKASSE: Account = {
  id: 'sparkasse',
  name: 'Sparkasse Giro',
  type: 'spending',
  balanceToday: toCents(152_960),
  goal: toCents(5_000),
  settledFrom: null,
  lastImport: null,
};

const RENAULT: Account = {
  id: 'renault',
  name: 'Renault Bank Tagesgeld',
  type: 'savings',
  balanceToday: toCents(1_188_000),
  goal: toCents(60_000),
  settledFrom: null,
  lastImport: null,
};

const VISA_CARD: Account = {
  id: 'card',
  name: 'Visa Card',
  type: 'card',
  balanceToday: toCents(-8_640),
  goal: toCents(15_000),
  settledFrom: 'postbank',
  lastImport: null,
};

const DARLEHEN: Account = {
  id: 'darlehen',
  name: 'Darlehen',
  type: 'mortgage',
  balanceToday: toCents(9_000_000),
  goal: toCents(95_500),
  settledFrom: null,
  lastImport: null,
};

const POSTBANK: Account = {
  id: 'postbank',
  name: 'Postbank Giro',
  type: 'income',
  balanceToday: toCents(354_612),
  goal: toCents(5_000),
  settledFrom: null,
  lastImport: null,
};

// An invented answer of the app:info Channel.
const INFO: AppInfo = { version: '4.5.6' };

// The Bridge the helper put on the page.
function bridge(): DashCashBridge {
  return (window as unknown as { dashcash: DashCashBridge }).dashcash;
}

// Whether a call has settled once the page has had time to answer it.
async function settles(call: Promise<unknown>): Promise<boolean> {
  const settled = call.then(
    () => true,
    () => true,
  );
  const pending = new Promise<boolean>((resolve) => {
    setTimeout(() => {
      resolve(false);
    }, 50);
  });
  return Promise.race([settled, pending]);
}

const meta = {
  title: 'Test support/fakeAccounts',
  render: () => <div />,
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const AnswersTheAccountsInOrder: Story = {
  play: async () => {
    installFakeAccounts(ACCOUNTS);

    await expect(bridge().invoke('accounts:list', undefined)).resolves.toEqual(
      EXPECTED_ACCOUNTS,
    );
  },
};

export const AnswersACopy: Story = {
  play: async () => {
    installFakeAccounts(ACCOUNTS);

    const call = bridge().invoke('accounts:list', undefined);
    await expect(call).resolves.toEqual(EXPECTED_ACCOUNTS);
    const first = await call;
    const [account] = first;
    if (account === undefined) {
      throw new Error('the first answer holds no account');
    }
    account.name = 'Changed by the story';
    first.reverse();
    first.pop();

    await expect(bridge().invoke('accounts:list', undefined)).resolves.toEqual(
      EXPECTED_ACCOUNTS,
    );
  },
};

// accounts:create appends the account with the id a101, then a102, and the
// next accounts:list answers with it.
export const AppendsACreatedAccount: Story = {
  play: async () => {
    installFakeAccounts(ACCOUNTS);

    await expect(
      bridge().invoke('accounts:create', SAVINGS_DRAFT),
    ).resolves.toBeUndefined();
    await expect(bridge().invoke('accounts:list', undefined)).resolves.toEqual([
      ...EXPECTED_ACCOUNTS,
      CREATED_SAVINGS,
    ]);

    await expect(
      bridge().invoke('accounts:create', CARD_DRAFT),
    ).resolves.toBeUndefined();
    await expect(bridge().invoke('accounts:list', undefined)).resolves.toEqual([
      ...EXPECTED_ACCOUNTS,
      CREATED_SAVINGS,
      CREATED_CARD,
    ]);
  },
};

// accounts:update replaces the fields of the account its id names, in its
// place, and the next accounts:list answers with it.
export const ReplacesAnUpdatedAccount: Story = {
  play: async () => {
    installFakeAccounts(ACCOUNTS);
    const [savings, giro] = EXPECTED_ACCOUNTS;

    await expect(
      bridge().invoke('accounts:update', CARD_UPDATE),
    ).resolves.toBeUndefined();
    await expect(bridge().invoke('accounts:list', undefined)).resolves.toEqual([
      savings,
      giro,
      UPDATED_CARD,
    ]);

    await expect(
      bridge().invoke('accounts:update', SAVINGS_UPDATE),
    ).resolves.toBeUndefined();
    await expect(bridge().invoke('accounts:list', undefined)).resolves.toEqual([
      UPDATED_SAVINGS,
      giro,
      UPDATED_CARD,
    ]);
  },
};

// accounts:update names no Last import, so the account keeps the day it had,
// and the next accounts:list answers with it beside the replaced fields.
export const KeepsTheLastImportOfAnUpdatedAccount: Story = {
  play: async () => {
    installFakeAccounts(
      ACCOUNTS.map((account) =>
        account.id === 'story-c'
          ? { ...account, lastImport: '2026-10-23' }
          : account,
      ),
    );
    const [savings, giro] = EXPECTED_ACCOUNTS;

    await expect(
      bridge().invoke('accounts:update', CARD_UPDATE),
    ).resolves.toBeUndefined();
    await expect(bridge().invoke('accounts:list', undefined)).resolves.toEqual([
      savings,
      giro,
      { ...UPDATED_CARD, lastImport: '2026-10-23' },
    ]);
  },
};

// accounts:update rejects for an id that names no account, as main refuses it,
// and the next accounts:list answers as before.
export const RefusesAnUpdateOfAnUnknownAccount: Story = {
  play: async () => {
    installFakeAccounts(ACCOUNTS);

    await expect(
      bridge().invoke('accounts:update', { ...CARD_UPDATE, id: 'a101' }),
    ).rejects.toThrow();
    await expect(bridge().invoke('accounts:list', undefined)).resolves.toEqual(
      EXPECTED_ACCOUNTS,
    );
  },
};

// accounts:delete removes the account its id names, the others keep their
// places, and the Visa Card settled from it keeps no Settlement account; the
// next accounts:list answers so.
export const RemovesADeletedAccount: Story = {
  play: async () => {
    installFakeAccounts(SAMPLE_ACCOUNTS);

    await expect(
      bridge().invoke('accounts:delete', { id: 'postbank' }),
    ).resolves.toBeUndefined();
    await expect(bridge().invoke('accounts:list', undefined)).resolves.toEqual([
      SPARKASSE,
      RENAULT,
      { ...VISA_CARD, settledFrom: null },
      DARLEHEN,
    ]);
  },
};

// A delete of an account no credit card is settled from leaves the Visa
// Card's Settlement account as it is, and a delete of an id that names no
// account changes nothing.
export const KeepsTheOtherAccountsOnADelete: Story = {
  play: async () => {
    installFakeAccounts(SAMPLE_ACCOUNTS);

    await expect(
      bridge().invoke('accounts:delete', { id: 'sparkasse' }),
    ).resolves.toBeUndefined();
    await expect(bridge().invoke('accounts:list', undefined)).resolves.toEqual([
      POSTBANK,
      RENAULT,
      VISA_CARD,
      DARLEHEN,
    ]);

    await expect(
      bridge().invoke('accounts:delete', { id: 'a101' }),
    ).resolves.toBeUndefined();
    await expect(bridge().invoke('accounts:list', undefined)).resolves.toEqual([
      POSTBANK,
      RENAULT,
      VISA_CARD,
      DARLEHEN,
    ]);
  },
};

// A create through one install leaves the accounts passed in unchanged: the
// next install answers with them alone, and its first create is a101 again.
export const LeavesThePassedAccountsUnchanged: Story = {
  play: async () => {
    installFakeAccounts(ACCOUNTS);
    await expect(
      bridge().invoke('accounts:create', SAVINGS_DRAFT),
    ).resolves.toBeUndefined();

    await expect(ACCOUNTS).toEqual(EXPECTED_ACCOUNTS);

    installFakeAccounts(ACCOUNTS);

    await expect(bridge().invoke('accounts:list', undefined)).resolves.toEqual(
      EXPECTED_ACCOUNTS,
    );
    await expect(
      bridge().invoke('accounts:create', SAVINGS_DRAFT),
    ).resolves.toBeUndefined();
    await expect(bridge().invoke('accounts:list', undefined)).resolves.toEqual([
      ...EXPECTED_ACCOUNTS,
      CREATED_SAVINGS,
    ]);
  },
};

export const KeepsAPendingAccountsList: Story = {
  play: async () => {
    installFakeAccounts(ACCOUNTS, { pending: ['accounts:list'] });

    const call = bridge().invoke('accounts:list', undefined);

    await expect(await settles(call)).toBe(false);
  },
};

// The same read answers without the option and rejects with it, so the
// rejection comes from the option and not from a Channel left unanswered.
export const RejectsAFailingAccountsList: Story = {
  play: async () => {
    installFakeAccounts(ACCOUNTS);
    await expect(bridge().invoke('accounts:list', undefined)).resolves.toEqual(
      EXPECTED_ACCOUNTS,
    );

    installFakeAccounts(ACCOUNTS, { failing: ['accounts:list'] });

    await expect(bridge().invoke('accounts:list', undefined)).rejects.toThrow();
  },
};

export const AnswersAnotherChannelFromTheHandlers: Story = {
  play: async () => {
    installFakeAccounts(ACCOUNTS, { handlers: { 'app:info': () => INFO } });

    await expect(bridge().invoke('app:info', undefined)).resolves.toEqual(INFO);
  },
};

export const RecordsTheRequests: Story = {
  play: async () => {
    const fake = installFakeAccounts(ACCOUNTS, {
      handlers: { 'app:info': () => INFO },
    });

    await Promise.allSettled([
      bridge().invoke('accounts:list', undefined),
      bridge().invoke('app:info', undefined),
      bridge().invoke('accounts:list', undefined),
    ]);

    await expect(fake.requests).toEqual([
      { channel: 'accounts:list', request: undefined },
      { channel: 'app:info', request: undefined },
      { channel: 'accounts:list', request: undefined },
    ]);
  },
};

export const HoldsTheSampleAccounts: Story = {
  play: async () => {
    await expect(SAMPLE_ACCOUNTS).toEqual([
      {
        id: 'postbank',
        name: 'Postbank Giro',
        type: 'income',
        balanceToday: toCents(354_612),
        goal: toCents(5_000),
        settledFrom: null,
        lastImport: null,
      },
      {
        id: 'sparkasse',
        name: 'Sparkasse Giro',
        type: 'spending',
        balanceToday: toCents(152_960),
        goal: toCents(5_000),
        settledFrom: null,
        lastImport: null,
      },
      {
        id: 'renault',
        name: 'Renault Bank Tagesgeld',
        type: 'savings',
        balanceToday: toCents(1_188_000),
        goal: toCents(60_000),
        settledFrom: null,
        lastImport: null,
      },
      {
        id: 'card',
        name: 'Visa Card',
        type: 'card',
        balanceToday: toCents(-8_640),
        goal: toCents(15_000),
        settledFrom: 'postbank',
        lastImport: null,
      },
      {
        id: 'darlehen',
        name: 'Darlehen',
        type: 'mortgage',
        balanceToday: toCents(9_000_000),
        goal: toCents(95_500),
        settledFrom: null,
        lastImport: null,
      },
    ]);
  },
};

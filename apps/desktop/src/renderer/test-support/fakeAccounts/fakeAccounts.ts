import type { Account, Channel } from '@dashcash/contract';
import { toCents } from '@dashcash/domain/money/cents/cents';
import {
  installFakeBridge,
  type FakeBridge,
  type FakeBridgeHandlers,
} from '../fakeBridge/fakeBridge.ts';

export type FakeAccountsOptions = {
  // Channels whose request stays pending.
  pending?: Channel[];
  // Channels whose request rejects.
  failing?: Channel[];
  // The answers of every other Channel.
  handlers?: FakeBridgeHandlers;
};

// store.js's five invented accounts, with store.js's ids.
export const SAMPLE_ACCOUNTS: Account[] = [
  {
    id: 'postbank',
    name: 'Postbank Giro',
    type: 'income',
    balanceToday: toCents(354_612),
    goal: toCents(5_000),
    settledFrom: null,
  },
  {
    id: 'sparkasse',
    name: 'Sparkasse Giro',
    type: 'spending',
    balanceToday: toCents(152_960),
    goal: toCents(5_000),
    settledFrom: null,
  },
  {
    id: 'renault',
    name: 'Renault Bank Tagesgeld',
    type: 'savings',
    balanceToday: toCents(1_188_000),
    goal: toCents(60_000),
    settledFrom: null,
  },
  {
    id: 'card',
    name: 'Visa Card',
    type: 'card',
    balanceToday: toCents(-8_640),
    goal: toCents(15_000),
    settledFrom: 'postbank',
  },
  {
    id: 'darlehen',
    name: 'Darlehen',
    type: 'mortgage',
    balanceToday: toCents(9_000_000),
    goal: toCents(95_500),
    settledFrom: null,
  },
];

// Installs the Fake bridge with an in-memory copy of the accounts that
// answers accounts:list with a copy, in order.
export function installFakeAccounts(
  accounts: Account[],
  options: FakeAccountsOptions = {},
): FakeBridge {
  const store = accounts.map((account) => ({ ...account }));
  const handlers: FakeBridgeHandlers = {
    ...options.handlers,
    'accounts:list': () => store.map((account) => ({ ...account })),
  };
  // Any Channel name may be pending or failing, so the handlers are
  // written by name.
  const byName = handlers as Record<string, (request: unknown) => unknown>;
  for (const channel of options.pending ?? []) {
    byName[channel] = () => new Promise<never>(() => undefined);
  }
  for (const channel of options.failing ?? []) {
    byName[channel] = () => {
      throw new Error(`the Channel ${channel} fails`);
    };
  }
  return installFakeBridge(handlers);
}

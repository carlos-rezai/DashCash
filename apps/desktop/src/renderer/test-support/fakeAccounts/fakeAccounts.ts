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

// store.js's first id for a created account; each next one counts up.
const FIRST_CREATED_ID = 101;

// Installs the Fake bridge with an in-memory copy of the accounts that
// answers accounts:list with a copy, in order, and accounts:create by
// appending the account (its Balance today as given, no Today) with the ids
// a101, a102 and so on, which the next accounts:list returns, and accounts:update
// by replacing the fields of the account its id names, in its place, with the
// Balance today as entered, and accounts:delete by removing the account its
// id names and clearing the settledFrom of a credit card that named it.
export function installFakeAccounts(
  accounts: Account[],
  options: FakeAccountsOptions = {},
): FakeBridge {
  const store = accounts.map((account) => ({ ...account }));
  let nextId = FIRST_CREATED_ID;
  const handlers: FakeBridgeHandlers = {
    ...options.handlers,
    'accounts:list': () => store.map((account) => ({ ...account })),
    'accounts:create': (request) => {
      store.push({
        id: `a${String(nextId)}`,
        name: request.name,
        type: request.type,
        balanceToday: request.balanceToday,
        goal: request.goal,
        settledFrom: request.settledFrom,
      });
      nextId += 1;
      return undefined;
    },
    'accounts:update': (request) => {
      const index = store.findIndex((account) => account.id === request.id);
      if (index !== -1) {
        store[index] = {
          id: request.id,
          name: request.name,
          type: request.type,
          balanceToday: request.balanceToday,
          goal: request.goal,
          settledFrom: request.settledFrom,
        };
      }
      return undefined;
    },
    'accounts:delete': (request) => {
      const index = store.findIndex((account) => account.id === request.id);
      if (index !== -1) {
        store.splice(index, 1);
      }
      for (const account of store) {
        if (account.settledFrom === request.id) {
          account.settledFrom = null;
        }
      }
      return undefined;
    },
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

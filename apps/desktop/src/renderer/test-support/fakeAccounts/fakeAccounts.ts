import type { Account } from '@dashcash/contract';
import { toCents } from '@dashcash/domain/money/cents/cents';
import {
  installFakeBridge,
  type FakeBridge,
  type FakeBridgeHandlers,
  type FakeBridgeOptions,
} from '../fakeBridge/fakeBridge.ts';

export type FakeAccountsOptions = FakeBridgeOptions & {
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
];

// store.js's first id for a created account; each next one counts up.
const FIRST_CREATED_ID = 101;

// Installs the Fake bridge with an in-memory copy of the accounts that
// answers accounts:list with a copy, in order, and accounts:create by
// appending the account (its Balance today as given, no Today, no Last import)
// with the ids a101, a102 and so on, which the next accounts:list returns, and
// accounts:update by replacing the fields of the account its id names, in its
// place, with the Balance today as entered and the Last import it had (it
// rejects for an id that names no account, as main refuses it), and
// accounts:delete by removing the account its id names and clearing the
// settledFrom of a credit card that named it.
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
        lastImport: null,
      });
      nextId += 1;
      return undefined;
    },
    'accounts:update': (request) => {
      const index = store.findIndex((account) => account.id === request.id);
      const stored = store[index];
      if (stored === undefined) {
        throw new Error('Refused accounts:update: no such account');
      }
      store[index] = {
        id: request.id,
        name: request.name,
        type: request.type,
        balanceToday: request.balanceToday,
        goal: request.goal,
        settledFrom: request.settledFrom,
        lastImport: stored.lastImport,
      };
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
  return installFakeBridge(handlers, options);
}

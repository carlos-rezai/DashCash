import type { Account } from '@dashcash/contract';
import { toCents } from '@dashcash/domain/money/cents/cents';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { stubBridge } from '../../../../test-support/stubBridge/stubBridge.ts';
import { listAccounts } from './listAccounts.ts';

// listAccounts asks the Bridge for the accounts:list Channel, with no request,
// and hands back the Bridge's own promise: it neither waits on it nor catches
// a rejection, which the caller handles. The unit tests run in Node, so a
// stubbed Bridge stands on a stubbed window.

// Invented accounts, in an order no sort would give.
const ACCOUNTS: Account[] = [
  {
    id: 'a102',
    name: 'Invented Savings',
    type: 'savings',
    balanceToday: toCents(250_000),
    goal: toCents(20_000),
    settledFrom: null,
    lastImport: null,
  },
  {
    id: 'a101',
    name: 'Invented Giro',
    type: 'income',
    balanceToday: toCents(-1_234),
    goal: toCents(0),
    settledFrom: null,
    lastImport: null,
  },
];

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('listAccounts', () => {
  it('sends one request on accounts:list, with no request value', () => {
    const calls = stubBridge(Promise.resolve(ACCOUNTS));

    void listAccounts();

    expect(calls).toEqual([{ channel: 'accounts:list', request: undefined }]);
  });

  it("returns the Bridge's promise itself", () => {
    const answer = Promise.resolve(ACCOUNTS);
    stubBridge(answer);

    expect(listAccounts()).toBe(answer);
  });

  it("resolves to the Bridge's accounts, in order", async () => {
    stubBridge(Promise.resolve(ACCOUNTS));

    await expect(listAccounts()).resolves.toEqual(ACCOUNTS);
  });

  it("passes the Bridge's rejection to the caller", async () => {
    const failure = new Error('accounts:list failed');
    stubBridge(Promise.reject(failure));

    await expect(listAccounts()).rejects.toBe(failure);
  });
});

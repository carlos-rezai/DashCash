import type { AccountDraft } from '@dashcash/contract';
import { toCents } from '@dashcash/domain/money/cents/cents';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { stubBridge } from '../../../../test-support/stubBridge/stubBridge.ts';
import { createAccount } from './createAccount.ts';

// createAccount asks the Bridge for the accounts:create Channel with the draft
// it is given, and hands back the Bridge's own promise: it neither waits on it
// nor catches a rejection, which the caller handles. The unit tests run in
// Node, so a stubbed Bridge stands on a stubbed window.

// An invented credit card, settled from an invented account.
const DRAFT: AccountDraft = {
  name: 'Invented Card',
  type: 'card',
  balanceToday: toCents(-8_640),
  goal: toCents(15_000),
  settledFrom: 'a101',
  today: '2026-10-26',
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('createAccount', () => {
  it('sends one request on accounts:create, with the draft it is given', () => {
    const calls = stubBridge(Promise.resolve(undefined));

    void createAccount(DRAFT);

    expect(calls).toEqual([{ channel: 'accounts:create', request: DRAFT }]);
  });

  it("returns the Bridge's promise itself", () => {
    const answer = Promise.resolve(undefined);
    stubBridge(answer);

    expect(createAccount(DRAFT)).toBe(answer);
  });

  it("passes the Bridge's rejection to the caller", async () => {
    const failure = new Error('accounts:create failed');
    stubBridge(Promise.reject(failure));

    await expect(createAccount(DRAFT)).rejects.toBe(failure);
  });
});

import type { AccountUpdate } from '@dashcash/contract';
import { toCents } from '@dashcash/domain/money/cents/cents';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { updateAccount } from './updateAccount.ts';

// updateAccount asks the Bridge for the accounts:update Channel with the
// update it is given, and hands back the Bridge's own promise: it neither
// waits on it nor catches a rejection, which the caller handles. The unit
// tests run in Node, so a stubbed Bridge stands on a stubbed window.

// An invented credit card, renamed, settled from an invented account.
const UPDATE: AccountUpdate = {
  id: 'a102',
  name: 'Invented Card',
  type: 'card',
  balanceToday: toCents(-8_640),
  goal: toCents(15_000),
  settledFrom: 'a101',
  today: '2026-10-26',
};

type Call = { channel: string; request: unknown };

// Puts a Bridge on window whose invoke records each call and answers with the
// given promise.
function stubBridge(answer: Promise<undefined>): Call[] {
  const calls: Call[] = [];
  const invoke = (channel: string, request: unknown): Promise<undefined> => {
    calls.push({ channel, request });
    return answer;
  };
  vi.stubGlobal('window', { dashcash: { invoke } });
  return calls;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('updateAccount', () => {
  it('sends one request on accounts:update, with the update it is given', () => {
    const calls = stubBridge(Promise.resolve(undefined));

    void updateAccount(UPDATE);

    expect(calls).toEqual([{ channel: 'accounts:update', request: UPDATE }]);
  });

  it("returns the Bridge's promise itself", () => {
    const answer = Promise.resolve(undefined);
    stubBridge(answer);

    expect(updateAccount(UPDATE)).toBe(answer);
  });

  it("passes the Bridge's rejection to the caller", async () => {
    const failure = new Error('accounts:update failed');
    stubBridge(Promise.reject(failure));

    await expect(updateAccount(UPDATE)).rejects.toBe(failure);
  });
});

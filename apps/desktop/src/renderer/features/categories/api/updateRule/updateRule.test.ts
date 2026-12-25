import type { RuleUpdate } from '@dashcash/contract';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { stubBridge } from '../../../../test-support/stubBridge/stubBridge.ts';
import { updateRule } from './updateRule.ts';

// updateRule asks the Bridge for the rules:update Channel with the update it is
// given, and hands back the Bridge's own promise: it neither waits on it nor
// catches a rejection, which the caller handles. The unit tests run in Node, so
// a stubbed Bridge stands on a stubbed window.

// An invented rule, changed.
const UPDATE: RuleUpdate = {
  id: 'u102',
  match: 'exact',
  pattern: 'invented bakery',
  field: 'merchant',
  categoryId: 'c103',
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('updateRule', () => {
  it('sends one request on rules:update, with the update it is given', () => {
    const calls = stubBridge(Promise.resolve(undefined));

    void updateRule(UPDATE);

    expect(calls).toEqual([{ channel: 'rules:update', request: UPDATE }]);
  });

  it("returns the Bridge's promise itself", () => {
    const answer = Promise.resolve(undefined);
    stubBridge(answer);

    expect(updateRule(UPDATE)).toBe(answer);
  });

  it("passes the Bridge's rejection to the caller", async () => {
    const failure = new Error('rules:update failed');
    stubBridge(Promise.reject(failure));

    await expect(updateRule(UPDATE)).rejects.toBe(failure);
  });
});

import { afterEach, describe, expect, it, vi } from 'vitest';
import { stubBridge } from '../../../../test-support/stubBridge/stubBridge.ts';
import { deleteRule } from './deleteRule.ts';

// deleteRule asks the Bridge for the rules:delete Channel with the id it is
// given, and hands back the Bridge's own promise: it neither waits on it nor
// catches a rejection, which the caller handles. The unit tests run in Node, so
// a stubbed Bridge stands on a stubbed window.

// An invented rule's id.
const ID = 'u102';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('deleteRule', () => {
  it('sends one request on rules:delete, with the id alone', () => {
    const calls = stubBridge(Promise.resolve(undefined));

    void deleteRule(ID);

    expect(calls).toEqual([{ channel: 'rules:delete', request: { id: ID } }]);
  });

  it("returns the Bridge's promise itself", () => {
    const answer = Promise.resolve(undefined);
    stubBridge(answer);

    expect(deleteRule(ID)).toBe(answer);
  });

  it("passes the Bridge's rejection to the caller", async () => {
    const failure = new Error('rules:delete failed');
    stubBridge(Promise.reject(failure));

    await expect(deleteRule(ID)).rejects.toBe(failure);
  });
});

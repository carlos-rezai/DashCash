import { afterEach, describe, expect, it, vi } from 'vitest';
import { deleteAccount } from './deleteAccount.ts';

// deleteAccount asks the Bridge for the accounts:delete Channel with the id it
// is given, and hands back the Bridge's own promise: it neither waits on it
// nor catches a rejection, which the caller handles. The unit tests run in
// Node, so a stubbed Bridge stands on a stubbed window.

// An invented account's id.
const ID = 'a102';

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

describe('deleteAccount', () => {
  it('sends one request on accounts:delete, with the id it is given', () => {
    const calls = stubBridge(Promise.resolve(undefined));

    void deleteAccount(ID);

    expect(calls).toEqual([
      { channel: 'accounts:delete', request: { id: ID } },
    ]);
  });

  it("returns the Bridge's promise itself", () => {
    const answer = Promise.resolve(undefined);
    stubBridge(answer);

    expect(deleteAccount(ID)).toBe(answer);
  });

  it("passes the Bridge's rejection to the caller", async () => {
    const failure = new Error('accounts:delete failed');
    stubBridge(Promise.reject(failure));

    await expect(deleteAccount(ID)).rejects.toBe(failure);
  });
});

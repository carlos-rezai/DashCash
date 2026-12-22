import type { CategoryUpdate } from '@dashcash/contract';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { stubBridge } from '../../../../test-support/stubBridge/stubBridge.ts';
import { updateCategory } from './updateCategory.ts';

// updateCategory asks the Bridge for the categories:update Channel with the
// update it is given, and hands back the Bridge's own promise: it neither
// waits on it nor catches a rejection, which the caller handles. The unit
// tests run in Node, so a stubbed Bridge stands on a stubbed window.

// An invented category, renamed.
const UPDATE: CategoryUpdate = {
  id: 'c101',
  name: 'Invented Books',
  colour: 27,
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('updateCategory', () => {
  it('sends one request on categories:update, with the update it is given', () => {
    const calls = stubBridge(Promise.resolve(undefined));

    void updateCategory(UPDATE);

    expect(calls).toEqual([{ channel: 'categories:update', request: UPDATE }]);
  });

  it("returns the Bridge's promise itself", () => {
    const answer = Promise.resolve(undefined);
    stubBridge(answer);

    expect(updateCategory(UPDATE)).toBe(answer);
  });

  it("passes the Bridge's rejection to the caller", async () => {
    const failure = new Error('categories:update failed');
    stubBridge(Promise.reject(failure));

    await expect(updateCategory(UPDATE)).rejects.toBe(failure);
  });
});

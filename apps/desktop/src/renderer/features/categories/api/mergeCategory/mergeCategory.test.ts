import type { CategoryMerge } from '@dashcash/contract';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { stubBridge } from '../../../../test-support/stubBridge/stubBridge.ts';
import { mergeCategory } from './mergeCategory.ts';

// mergeCategory asks the Bridge for the categories:merge Channel with the
// merge it is given, and hands back the Bridge's own promise: it neither
// waits on it nor catches a rejection, which the caller handles. The unit
// tests run in Node, so a stubbed Bridge stands on a stubbed window.

// An invented category and its Replacement category.
const MERGE: CategoryMerge = { id: 'c101', replacementId: 'c102' };

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('mergeCategory', () => {
  it('sends one request on categories:merge, with the merge it is given', () => {
    const calls = stubBridge(Promise.resolve(undefined));

    void mergeCategory(MERGE);

    expect(calls).toEqual([{ channel: 'categories:merge', request: MERGE }]);
  });

  it("returns the Bridge's promise itself", () => {
    const answer = Promise.resolve(undefined);
    stubBridge(answer);

    expect(mergeCategory(MERGE)).toBe(answer);
  });

  it("passes the Bridge's rejection to the caller", async () => {
    const failure = new Error('categories:merge failed');
    stubBridge(Promise.reject(failure));

    await expect(mergeCategory(MERGE)).rejects.toBe(failure);
  });
});

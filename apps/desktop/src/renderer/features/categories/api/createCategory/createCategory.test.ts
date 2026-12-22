import type { CategoryDraft } from '@dashcash/contract';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { stubBridge } from '../../../../test-support/stubBridge/stubBridge.ts';
import { createCategory } from './createCategory.ts';

// createCategory asks the Bridge for the categories:create Channel with the
// draft it is given, and hands back the Bridge's own promise: it neither waits
// on it nor catches a rejection, which the caller handles. The unit tests run
// in Node, so a stubbed Bridge stands on a stubbed window.

// An invented category.
const DRAFT: CategoryDraft = {
  name: 'Invented Books',
  colour: 27,
  kind: 'income',
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('createCategory', () => {
  it('sends one request on categories:create, with the draft it is given', () => {
    const calls = stubBridge(Promise.resolve(undefined));

    void createCategory(DRAFT);

    expect(calls).toEqual([{ channel: 'categories:create', request: DRAFT }]);
  });

  it("returns the Bridge's promise itself", () => {
    const answer = Promise.resolve(undefined);
    stubBridge(answer);

    expect(createCategory(DRAFT)).toBe(answer);
  });

  it("passes the Bridge's rejection to the caller", async () => {
    const failure = new Error('categories:create failed');
    stubBridge(Promise.reject(failure));

    await expect(createCategory(DRAFT)).rejects.toBe(failure);
  });
});

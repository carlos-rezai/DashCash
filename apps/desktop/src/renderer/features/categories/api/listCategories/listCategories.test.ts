import type { Category } from '@dashcash/contract';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { stubBridge } from '../../../../test-support/stubBridge/stubBridge.ts';
import { listCategories } from './listCategories.ts';

// listCategories asks the Bridge for the categories:list Channel, with no
// request, and hands back the Bridge's own promise: it neither waits on it nor
// catches a rejection, which the caller handles. The unit tests run in Node,
// so a stubbed Bridge stands on a stubbed window.

// Invented categories, in an order no sort would give.
const CATEGORIES: Category[] = [
  {
    id: 'c102',
    name: 'Invented Books',
    colour: 21,
    kind: 'variable',
    builtIn: false,
    transactionCount: 7,
    ruleCount: 2,
  },
  {
    id: 'c101',
    name: 'Invented Wages',
    colour: 5,
    kind: 'income',
    builtIn: false,
    transactionCount: 12,
    ruleCount: 0,
  },
];

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('listCategories', () => {
  it('sends one request on categories:list, with no request value', () => {
    const calls = stubBridge(Promise.resolve(CATEGORIES));

    void listCategories();

    expect(calls).toEqual([{ channel: 'categories:list', request: undefined }]);
  });

  it("returns the Bridge's promise itself", () => {
    const answer = Promise.resolve(CATEGORIES);
    stubBridge(answer);

    expect(listCategories()).toBe(answer);
  });

  it("resolves to the Bridge's categories, in order", async () => {
    stubBridge(Promise.resolve(CATEGORIES));

    await expect(listCategories()).resolves.toEqual(CATEGORIES);
  });

  it("passes the Bridge's rejection to the caller", async () => {
    const failure = new Error('categories:list failed');
    stubBridge(Promise.reject(failure));

    await expect(listCategories()).rejects.toBe(failure);
  });
});

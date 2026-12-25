import type { Rule } from '@dashcash/contract';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { stubBridge } from '../../../../test-support/stubBridge/stubBridge.ts';
import { listRules } from './listRules.ts';

// listRules asks the Bridge for the rules:list Channel, with no request, and
// hands back the Bridge's own promise: it neither waits on it nor catches a
// rejection, which the caller handles. The unit tests run in Node, so a
// stubbed Bridge stands on a stubbed window.

// Invented rules, in an order no sort would give.
const RULES: Rule[] = [
  {
    id: 'r102',
    match: 'contains',
    pattern: 'invented books',
    field: 'merchant',
    categoryId: 'c102',
    builtIn: false,
    hits: 7,
  },
  {
    id: 'r101',
    match: 'exact',
    pattern: 'invented wages',
    field: 'merchantAndPurpose',
    categoryId: 'c101',
    builtIn: true,
    hits: 0,
  },
];

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('listRules', () => {
  it('sends one request on rules:list, with no request value', () => {
    const calls = stubBridge(Promise.resolve(RULES));

    void listRules();

    expect(calls).toEqual([{ channel: 'rules:list', request: undefined }]);
  });

  it("returns the Bridge's promise itself", () => {
    const answer = Promise.resolve(RULES);
    stubBridge(answer);

    expect(listRules()).toBe(answer);
  });

  it("resolves to the Bridge's rules, in order", async () => {
    stubBridge(Promise.resolve(RULES));

    await expect(listRules()).resolves.toEqual(RULES);
  });

  it("passes the Bridge's rejection to the caller", async () => {
    const failure = new Error('rules:list failed');
    stubBridge(Promise.reject(failure));

    await expect(listRules()).rejects.toBe(failure);
  });
});

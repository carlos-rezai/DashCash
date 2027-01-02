import type { ImportRequest } from '@dashcash/contract';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { stubBridge } from '../../../../test-support/stubBridge/stubBridge.ts';
import { previewImport } from './previewImport.ts';

// previewImport asks the Bridge for the import:preview Channel with the request
// it is given, and hands back the Bridge's own promise: it neither waits on it
// nor catches a rejection, which the caller handles. The unit tests run in
// Node, so a stubbed Bridge stands on a stubbed window.

// An invented file for an invented account, with a mapping and a Kept duplicate.
const REQUEST: ImportRequest = {
  accountId: 'a101',
  file: { name: 'Invented_Giro.csv', content: new Uint8Array([68, 252, 10]) },
  mapping: { date: 0, amount: 2, merchant: 3, purpose: 4, balance: null },
  keptDuplicates: [7],
  today: '2026-10-26',
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('previewImport', () => {
  it('sends one request on import:preview, with the request it is given', () => {
    const calls = stubBridge(Promise.resolve(null));

    void previewImport(REQUEST);

    expect(calls).toEqual([{ channel: 'import:preview', request: REQUEST }]);
  });

  it("returns the Bridge's promise itself", () => {
    const answer = Promise.resolve(null);
    stubBridge(answer);

    expect(previewImport(REQUEST)).toBe(answer);
  });

  it("passes the Bridge's rejection to the caller", async () => {
    const failure = new Error('import:preview failed');
    stubBridge(Promise.reject(failure));

    await expect(previewImport(REQUEST)).rejects.toBe(failure);
  });
});

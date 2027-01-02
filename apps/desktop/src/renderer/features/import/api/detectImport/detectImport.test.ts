import type { ImportDetectionRequest } from '@dashcash/contract';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { stubBridge } from '../../../../test-support/stubBridge/stubBridge.ts';
import { detectImport } from './detectImport.ts';

// detectImport asks the Bridge for the import:detect Channel with the request it
// is given, and hands back the Bridge's own promise: it neither waits on it nor
// catches a rejection, which the caller handles. The unit tests run in Node, so
// a stubbed Bridge stands on a stubbed window.

// An invented file.
const REQUEST: ImportDetectionRequest = {
  file: { name: 'Invented_Giro.csv', content: new Uint8Array([68, 252, 10]) },
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('detectImport', () => {
  it('sends one request on import:detect, with the request it is given', () => {
    const calls = stubBridge(Promise.resolve(null));

    void detectImport(REQUEST);

    expect(calls).toEqual([{ channel: 'import:detect', request: REQUEST }]);
  });

  it("returns the Bridge's promise itself", () => {
    const answer = Promise.resolve(null);
    stubBridge(answer);

    expect(detectImport(REQUEST)).toBe(answer);
  });

  it("passes the Bridge's rejection to the caller", async () => {
    const failure = new Error('import:detect failed');
    stubBridge(Promise.reject(failure));

    await expect(detectImport(REQUEST)).rejects.toBe(failure);
  });
});

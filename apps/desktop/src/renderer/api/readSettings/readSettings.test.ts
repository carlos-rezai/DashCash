import type { UserSettings } from '@dashcash/contract';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { readSettings } from './readSettings.ts';

// readSettings asks the Bridge for the settings:read Channel, with no request,
// and hands back the Bridge's own promise: it neither waits on it nor catches
// a rejection, which the caller handles. The unit tests run in Node, so a
// stubbed Bridge stands on a stubbed window.

// Invented User settings: the Import Page and the Rail.
const SETTINGS: UserSettings = {
  route: { page: 'import', accountId: '' },
  sidebarCompact: true,
};

type Call = { channel: string; request: unknown };

// Puts a Bridge on window whose invoke records each call and answers with the
// given promise.
function stubBridge(answer: Promise<UserSettings>): Call[] {
  const calls: Call[] = [];
  const invoke = (channel: string, request: unknown): Promise<UserSettings> => {
    calls.push({ channel, request });
    return answer;
  };
  vi.stubGlobal('window', { dashcash: { invoke } });
  return calls;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('readSettings', () => {
  it('sends one request on settings:read, with no request value', () => {
    const calls = stubBridge(Promise.resolve(SETTINGS));

    void readSettings();

    expect(calls).toEqual([{ channel: 'settings:read', request: undefined }]);
  });

  it("returns the Bridge's promise itself", () => {
    const answer = Promise.resolve(SETTINGS);
    stubBridge(answer);

    expect(readSettings()).toBe(answer);
  });

  it("resolves to the Bridge's User settings", async () => {
    stubBridge(Promise.resolve(SETTINGS));

    await expect(readSettings()).resolves.toEqual(SETTINGS);
  });

  it("passes the Bridge's rejection to the caller", async () => {
    const failure = new Error('settings:read failed');
    stubBridge(Promise.reject(failure));

    await expect(readSettings()).rejects.toBe(failure);
  });
});

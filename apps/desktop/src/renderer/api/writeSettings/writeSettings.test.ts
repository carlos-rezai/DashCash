import type { UserSettings } from '@dashcash/contract';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { writeSettings } from './writeSettings.ts';

// writeSettings asks the Bridge to store User settings on the settings:write
// Channel, with the settings it is given as the request, and hands back the
// Bridge's own promise: it neither waits on it nor catches a rejection, which
// the caller handles. The unit tests run in Node, so a stubbed Bridge stands on
// a stubbed window.

// Invented User settings: the Import Page and the Rail.
const SETTINGS: UserSettings = {
  route: { page: 'import', accountId: '' },
  sidebarCompact: true,
};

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

describe('writeSettings', () => {
  it('sends one request on settings:write, with the settings it is given', () => {
    const calls = stubBridge(Promise.resolve(undefined));

    void writeSettings(SETTINGS);

    expect(calls).toEqual([{ channel: 'settings:write', request: SETTINGS }]);
  });

  it('passes the very settings object on, with only the keys it is given', () => {
    const calls = stubBridge(Promise.resolve(undefined));
    const onlyTheRail: UserSettings = { sidebarCompact: false };

    void writeSettings(onlyTheRail);

    expect(calls).toHaveLength(1);
    expect(calls[0]?.request).toBe(onlyTheRail);
    expect(calls[0]?.request).toStrictEqual({ sidebarCompact: false });
  });

  it("returns the Bridge's promise itself", () => {
    const answer = Promise.resolve(undefined);
    stubBridge(answer);

    expect(writeSettings(SETTINGS)).toBe(answer);
  });

  it("passes the Bridge's rejection to the caller", async () => {
    const failure = new Error('settings:write failed');
    stubBridge(Promise.reject(failure));

    await expect(writeSettings(SETTINGS)).rejects.toBe(failure);
  });
});

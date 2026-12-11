import type { AppInfo } from '@dashcash/contract';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { readAppInfo } from './readAppInfo.ts';

// readAppInfo asks the Bridge for the app:info Channel, with no request, and
// hands back the Bridge's own promise: it neither waits on it nor catches a
// rejection, which the caller handles. The unit tests run in Node, so a
// stubbed Bridge stands on a stubbed window.

// An invented App version.
const APP_INFO: AppInfo = { version: '9.8.7' };

type Call = { channel: string; request: unknown };

// Puts a Bridge on window whose invoke records each call and answers with the
// given promise.
function stubBridge(answer: Promise<AppInfo>): Call[] {
  const calls: Call[] = [];
  const invoke = (channel: string, request: unknown): Promise<AppInfo> => {
    calls.push({ channel, request });
    return answer;
  };
  vi.stubGlobal('window', { dashcash: { invoke } });
  return calls;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('readAppInfo', () => {
  it('sends one request on app:info, with no request value', () => {
    const calls = stubBridge(Promise.resolve(APP_INFO));

    void readAppInfo();

    expect(calls).toEqual([{ channel: 'app:info', request: undefined }]);
  });

  it("returns the Bridge's promise itself", () => {
    const answer = Promise.resolve(APP_INFO);
    stubBridge(answer);

    expect(readAppInfo()).toBe(answer);
  });

  it("resolves to the Bridge's App info", async () => {
    stubBridge(Promise.resolve(APP_INFO));

    await expect(readAppInfo()).resolves.toEqual(APP_INFO);
  });

  it("passes the Bridge's rejection to the caller", async () => {
    const failure = new Error('app:info failed');
    stubBridge(Promise.reject(failure));

    await expect(readAppInfo()).rejects.toBe(failure);
  });
});

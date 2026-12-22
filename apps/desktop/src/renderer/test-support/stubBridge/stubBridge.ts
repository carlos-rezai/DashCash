import { vi } from 'vitest';

type Call = { channel: string; request: unknown };

// Puts a Bridge on window whose invoke records each call and answers with the
// given promise. For the unit tests, which run in Node: the test removes the
// stub with vi.unstubAllGlobals.
export function stubBridge(answer: Promise<unknown>): Call[] {
  const calls: Call[] = [];
  const invoke = (channel: string, request: unknown): Promise<unknown> => {
    calls.push({ channel, request });
    return answer;
  };
  vi.stubGlobal('window', { dashcash: { invoke } });
  return calls;
}

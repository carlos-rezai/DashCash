import { afterEach, describe, expect, it, vi } from 'vitest';
import { stubBridge } from './stubBridge.ts';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('stubBridge', () => {
  it('records each Channel with its request, in order', () => {
    const calls = stubBridge(Promise.resolve(undefined));

    void window.dashcash.invoke('accounts:delete', { id: 'a102' });
    void window.dashcash.invoke('accounts:list', undefined);

    expect(calls).toEqual([
      { channel: 'accounts:delete', request: { id: 'a102' } },
      { channel: 'accounts:list', request: undefined },
    ]);
  });

  it('answers with the very promise it was given', () => {
    const answer = Promise.resolve(undefined);
    stubBridge(answer);

    expect(window.dashcash.invoke('accounts:list', undefined)).toBe(answer);
  });
});

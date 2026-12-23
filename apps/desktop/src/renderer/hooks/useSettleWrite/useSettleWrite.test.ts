import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { useSettleWrite } from './useSettleWrite.ts';

// useSettleWrite shows and removes a write's error in the app-wide snackbar
// store; outside a SnackbarsProvider it throws, naming the provider, so a
// missing provider fails loudly. What it does with a write is proved by its
// Story.

// Renders a component that uses the hook with no provider around it.
function settleWithoutProvider(): void {
  function SettlesWrites() {
    useSettleWrite();
    return null;
  }
  renderToString(createElement(SettlesWrites));
}

describe('useSettleWrite', () => {
  it('throws outside a SnackbarsProvider, naming the provider', () => {
    expect(() => {
      settleWithoutProvider();
    }).toThrow(/SnackbarsProvider/);
  });
});

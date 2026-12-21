import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { useSnackbars } from './useSnackbars.tsx';

// useSnackbars reads the app-wide snackbar store from the nearest
// SnackbarsProvider; outside a provider it throws, naming the provider, so a
// missing provider fails loudly. The store itself is proved by its Story.

// Renders a component that reads the store with no provider around it.
function readSnackbarsWithoutProvider(): void {
  function ReadsSnackbars() {
    useSnackbars();
    return null;
  }
  renderToString(createElement(ReadsSnackbars));
}

describe('useSnackbars', () => {
  it('throws outside a SnackbarsProvider, naming the provider', () => {
    expect(() => {
      readSnackbarsWithoutProvider();
    }).toThrow(/SnackbarsProvider/);
  });
});

import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { useAccounts } from './useAccounts.tsx';

// useAccounts reads the accounts from the nearest AccountsProvider; outside a
// provider it throws, naming the provider, so a missing provider fails
// loudly. The provider's reads are proved by its Story.

// Renders a component that reads the accounts with no provider around it.
function readAccountsWithoutProvider(): void {
  function ReadsAccounts() {
    useAccounts();
    return null;
  }
  renderToString(createElement(ReadsAccounts));
}

describe('useAccounts', () => {
  it('throws outside an AccountsProvider, naming the provider', () => {
    expect(() => {
      readAccountsWithoutProvider();
    }).toThrow(/AccountsProvider/);
  });
});

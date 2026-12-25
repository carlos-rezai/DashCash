import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { useRules } from './useRules.tsx';

// useRules reads the rules from the nearest CategoriesProvider; outside a
// provider it throws, naming the provider, so a missing provider fails loudly.
// The provider's read is proved by its Story.

// Renders a component that reads the rules with no provider around it.
function readRulesWithoutProvider(): void {
  function ReadsRules() {
    useRules();
    return null;
  }
  renderToString(createElement(ReadsRules));
}

describe('useRules', () => {
  it('throws outside a CategoriesProvider, naming the provider', () => {
    expect(() => {
      readRulesWithoutProvider();
    }).toThrow(/CategoriesProvider/);
  });
});

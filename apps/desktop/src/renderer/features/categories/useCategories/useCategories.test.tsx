import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { useCategories } from './useCategories.tsx';

// useCategories reads the categories from the nearest CategoriesProvider;
// outside a provider it throws, naming the provider, so a missing provider
// fails loudly. The provider's read is proved by its Story.

// Renders a component that reads the categories with no provider around it.
function readCategoriesWithoutProvider(): void {
  function ReadsCategories() {
    useCategories();
    return null;
  }
  renderToString(createElement(ReadsCategories));
}

describe('useCategories', () => {
  it('throws outside a CategoriesProvider, naming the provider', () => {
    expect(() => {
      readCategoriesWithoutProvider();
    }).toThrow(/CategoriesProvider/);
  });
});

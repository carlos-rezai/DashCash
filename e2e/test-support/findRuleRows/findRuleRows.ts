import type { Locator, Page } from '@playwright/test';

// The rows whose pattern cell reads exactly this. A rule's row is found by its
// pattern: a cell "Cash" stands in the categories' table too.
export function findRuleRows(window: Page, pattern: string): Locator {
  return window
    .getByRole('table')
    .getByRole('row')
    .filter({ has: window.getByRole('cell', { name: pattern, exact: true }) });
}

import type { Locator, Page } from '@playwright/test';

// The table's rows whose name cell reads exactly this.
export function findCategoryRows(window: Page, name: string): Locator {
  return window
    .getByRole('table')
    .getByRole('row')
    .filter({ has: window.getByRole('cell', { name, exact: true }) });
}

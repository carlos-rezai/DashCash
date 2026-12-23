import type { Page } from '@playwright/test';
import { expect, test } from './test-support/appFixture/appFixture.ts';
import { createCategory } from './test-support/createCategory/createCategory.ts';
import { openCategories } from './test-support/openCategories/openCategories.ts';
import { waitOutSplash } from './test-support/waitOutSplash/waitOutSplash.ts';

// The User flow "Merge a category" (PRD Testing Decisions, design log Q33): on
// a fresh Data folder the user opens Categories in the Sidebar and creates a
// category, then presses Delete and merge on its row, picks Cash, the Built-in
// category, as the Replacement category and presses Delete and merge; the modal
// closes, the row is gone and Cash stays.

// The button on the row and in the dialog, and the dialog's field.
const DELETE_AND_MERGE = 'Delete and merge';
const REPLACEMENT = 'Replacement category';

// The invented category the user creates, then merges away.
const NAME = 'Invented Books';
const MERGE_TITLE = 'Delete “Invented Books”';
const BUILT_IN_NAME = 'Cash';

// The table's rows whose name cell reads exactly this.
function rowsNamed(window: Page, name: string) {
  return window
    .getByRole('table')
    .getByRole('row')
    .filter({ has: window.getByRole('cell', { name, exact: true }) });
}

test('Merge a category', async ({ window }) => {
  await waitOutSplash(window);
  await openCategories(window);
  await createCategory(window, NAME);

  await rowsNamed(window, NAME)
    .getByRole('button', { name: DELETE_AND_MERGE, exact: true })
    .click();
  const dialog = window.getByRole('dialog', { name: MERGE_TITLE, exact: true });
  await expect(dialog, 'Delete and merge opens the dialog').toBeVisible();
  await dialog
    .getByLabel(REPLACEMENT, { exact: true })
    .selectOption({ label: BUILT_IN_NAME });
  await dialog
    .getByRole('button', { name: DELETE_AND_MERGE, exact: true })
    .click();

  await expect(dialog, 'the modal closed').toBeHidden();
  await expect(rowsNamed(window, NAME), 'the row gone').toHaveCount(0);
  await expect(rowsNamed(window, BUILT_IN_NAME), 'Cash stays').toHaveCount(1);
});

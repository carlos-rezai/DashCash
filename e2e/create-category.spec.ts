import type { Page } from '@playwright/test';
import { expect, test } from './test-support/appFixture/appFixture.ts';
import { createCategory } from './test-support/createCategory/createCategory.ts';
import { openCategories } from './test-support/openCategories/openCategories.ts';
import { waitOutSplash } from './test-support/waitOutSplash/waitOutSplash.ts';

// The User flow "Create a category" (PRD Testing Decisions, design log Q33):
// on a fresh Data folder the user opens Categories in the Sidebar, presses New
// category, enters a name and presses Create; the modal closes and the new row
// stands after Cash, the Built-in category. Once the App build is launched
// again on the same Data folder the row is still there.

// The invented category the user creates.
const NAME = 'Invented Books';
const BUILT_IN_NAME = 'Cash';

// A column only the categories' table has: the rules' table is on the page too.
const CATEGORIES_COLUMN = 'Kind';

// The categories' table shows its header row, then Cash, then the created
// category.
async function expectTheRowAfterCash(window: Page): Promise<void> {
  const rows = window
    .getByRole('table')
    .filter({
      has: window.getByRole('columnheader', {
        name: CATEGORIES_COLUMN,
        exact: true,
      }),
    })
    .getByRole('row');
  await expect(rows, 'the header row and two categories').toHaveCount(3);
  await expect(
    rows.nth(1).getByRole('cell', { name: BUILT_IN_NAME, exact: true }),
    'Cash first',
  ).toBeVisible();
  await expect(
    rows.nth(2).getByRole('cell', { name: NAME, exact: true }),
    'the new category after Cash',
  ).toBeVisible();
}

test('Create a category', async ({ window, relaunch }) => {
  await waitOutSplash(window);
  await openCategories(window);

  await createCategory(window, NAME);
  await expectTheRowAfterCash(window);

  // The App build launched again on the same Data folder keeps the category.
  const reopened = await relaunch();
  await waitOutSplash(reopened.window);
  await openCategories(reopened.window);
  await expectTheRowAfterCash(reopened.window);
});

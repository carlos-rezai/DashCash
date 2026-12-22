import type { Page } from '@playwright/test';
import { expect, test } from './test-support/appFixture/appFixture.ts';
import { createCategory } from './test-support/createCategory/createCategory.ts';
import { openCategories } from './test-support/openCategories/openCategories.ts';
import { waitOutSplash } from './test-support/waitOutSplash/waitOutSplash.ts';

// The User flow "Rename a category" (PRD Testing Decisions, design log Q33):
// on a fresh Data folder the user opens Categories in the Sidebar and creates a
// category, then presses Rename on its row; the form opens filled with the
// category. The user enters a new name and presses Save; the modal closes, the
// row has the new name and the old name is gone.

const RENAME = 'Rename';
const RENAME_TITLE = 'Rename category';
const NAME_LABEL = 'Name';
const SAVE = 'Save';

// The invented category the user creates, then what the user renames it to.
const NAME = 'Invented Books';
const NEW_NAME = 'Invented Comics';

// The table's rows whose name cell reads exactly this.
function rowsNamed(window: Page, name: string) {
  return window
    .getByRole('table')
    .getByRole('row')
    .filter({ has: window.getByRole('cell', { name, exact: true }) });
}

test('Rename a category', async ({ window }) => {
  await waitOutSplash(window);
  await openCategories(window);
  await createCategory(window, NAME);

  await rowsNamed(window, NAME)
    .getByRole('button', { name: RENAME, exact: true })
    .click();
  const form = window.getByRole('dialog', { name: RENAME_TITLE, exact: true });
  await expect(form, 'Rename opens the form').toBeVisible();
  const name = form.getByLabel(NAME_LABEL, { exact: true });
  await expect(name, "filled with the category's name").toHaveValue(NAME);
  await name.fill(NEW_NAME);
  await form.getByRole('button', { name: SAVE, exact: true }).click();

  await expect(form, 'the modal closed').toBeHidden();
  await expect(
    rowsNamed(window, NEW_NAME),
    'the row has the new name',
  ).toHaveCount(1);
  await expect(rowsNamed(window, NAME), 'the old name gone').toHaveCount(0);
});

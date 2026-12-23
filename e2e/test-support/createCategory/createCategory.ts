import type { Page } from '@playwright/test';
import { expect } from '../appFixture/appFixture.ts';

// The button above the table and the title of the form it opens, and the
// form's name field and button.
const NEW_CATEGORY = 'New category';
const NAME_LABEL = 'Name';
const CREATE = 'Create';

// Creates a category with this name through New category, with the colour and
// the kind the form starts with.
export async function createCategory(
  window: Page,
  name: string,
): Promise<void> {
  await window.getByRole('button', { name: NEW_CATEGORY, exact: true }).click();
  const form = window.getByRole('dialog', { name: NEW_CATEGORY, exact: true });
  await expect(form, 'New category opens the form').toBeVisible();
  await form.getByLabel(NAME_LABEL, { exact: true }).fill(name);
  await form.getByRole('button', { name: CREATE, exact: true }).click();
  await expect(form, 'the form closed').toBeHidden();
}

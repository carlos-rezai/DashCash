import type { Page } from '@playwright/test';
import { expect } from '../appFixture/appFixture.ts';

// The New account tile, the create form it opens, and the form's fields and
// button.
const TILE_NAME = /^New account/;
const FORM_TITLE = 'New account';
const NAME_LABEL = 'Name';
const TYPE_LABEL = 'Type';
const BALANCE_LABEL = 'Balance today';
const CREATE = 'Create account';

// An invented account: the type by its label, the balance as typed.
type InventedAccount = {
  name: string;
  type: string;
  balance: string;
};

// Creates the account through the New account tile.
export async function createAccount(
  window: Page,
  { name, type, balance }: InventedAccount,
): Promise<void> {
  await window.getByRole('button', { name: TILE_NAME }).click();
  const form = window.getByRole('dialog', { name: FORM_TITLE });
  await expect(form, 'the tile opens the create form').toBeVisible();
  await form.getByLabel(NAME_LABEL, { exact: true }).fill(name);
  await form.getByLabel(TYPE_LABEL, { exact: true }).selectOption({
    label: type,
  });
  await form.getByLabel(BALANCE_LABEL, { exact: true }).fill(balance);
  await form.getByRole('button', { name: CREATE }).click();
  await expect(form, 'the create form closed').toBeHidden();
}

import { expect, test } from './test-support/appFixture/appFixture.ts';
import { createAccount } from './test-support/createAccount/createAccount.ts';
import { openAccounts } from './test-support/openAccounts/openAccounts.ts';
import { waitOutSplash } from './test-support/waitOutSplash/waitOutSplash.ts';

// The User flow "Delete an account" (PRD End-to-end, design log Q36): on a
// fresh Data folder the user opens Accounts in the Sidebar and creates an
// account, then presses Edit on its card, Delete in the edit form and Delete
// account in the confirmation; the modal closes, the card is gone and only the
// New account tile remains. The app reads the real clock; the test asserts no
// date.

const TILE_NAME = /^New account/;
const EDIT_TITLE = 'Edit account';
const DELETE_TITLE = 'Delete account';
const EDIT = 'Edit';
const DELETE = 'Delete';
const DELETE_ACCOUNT = 'Delete account';

// The invented account the user creates, then deletes.
const NAME = 'Invented Tagesgeld';
const TYPE = 'Savings';
const BALANCE = '1.529,60';

test('Delete an account', async ({ window }) => {
  await waitOutSplash(window);
  await openAccounts(window);
  await createAccount(window, { name: NAME, type: TYPE, balance: BALANCE });

  const tile = window.getByRole('button', { name: TILE_NAME });
  await expect(tile, 'the New account tile').toBeVisible();
  const items = tile.locator('xpath=..').locator('xpath=./*');
  await expect(items, 'the card and the tile').toHaveCount(2);
  const card = items.first();
  await expect(
    card.getByText(NAME, { exact: true }),
    'the card shows the created account',
  ).toBeVisible();

  await card.getByRole('button', { name: EDIT, exact: true }).click();
  const form = window.getByRole('dialog', { name: EDIT_TITLE });
  await expect(form, 'Edit opens the edit form').toBeVisible();
  await form.getByRole('button', { name: DELETE, exact: true }).click();
  const confirmation = window.getByRole('dialog', { name: DELETE_TITLE });
  await expect(confirmation, 'Delete asks for confirmation').toBeVisible();
  await confirmation
    .getByRole('button', { name: DELETE_ACCOUNT, exact: true })
    .click();

  await expect(confirmation, 'the modal closed').toBeHidden();
  await expect(items, 'only the tile remains').toHaveCount(1);
  await expect(items.first(), 'the one item is the tile').toHaveAccessibleName(
    TILE_NAME,
  );
  await expect(
    window.getByText(NAME, { exact: true }),
    'the card gone',
  ).toHaveCount(0);
});

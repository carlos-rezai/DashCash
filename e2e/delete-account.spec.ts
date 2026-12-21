import type { Page } from '@playwright/test';
import { expect, test } from './test-support/appFixture/appFixture.ts';

// The User flow "Delete an account" (PRD End-to-end, design log Q36): on a
// fresh Data folder the user opens Accounts in the Sidebar and creates an
// account, then presses Edit on its card, Delete in the edit form and Delete
// account in the confirmation; the modal closes, the card is gone and only the
// New account tile remains. The app reads the real clock; the test asserts no
// date.

// The Splash (design log Q31): a status named by its fallback title.
const SPLASH_NAME = 'Opening your accounts…';

const NAV_NAME = 'Main';
const ACCOUNTS = 'Accounts';
const TILE_NAME = /^New account/;
const CREATE_TITLE = 'New account';
const EDIT_TITLE = 'Edit account';
const DELETE_TITLE = 'Delete account';
const NAME_LABEL = 'Name';
const TYPE_LABEL = 'Type';
const BALANCE_LABEL = 'Balance today';
const CREATE = 'Create account';
const EDIT = 'Edit';
const DELETE = 'Delete';
const DELETE_ACCOUNT = 'Delete account';

// The invented account the user creates, then deletes.
const NAME = 'Invented Tagesgeld';
const TYPE = 'Savings';
const BALANCE = '1.529,60';

// Waits for the Splash, then for it to go.
async function waitOutSplash(window: Page): Promise<void> {
  const splash = window.getByRole('status', { name: SPLASH_NAME });
  await expect(splash, 'the App opens on the Splash').toBeVisible();
  await expect(splash, 'the Splash gone').toBeHidden();
}

// Opens Accounts through the Sidebar.
async function openAccounts(window: Page): Promise<void> {
  await window
    .getByRole('navigation', { name: NAV_NAME })
    .getByRole('button', { name: ACCOUNTS, exact: true })
    .click();
  await expect(
    window.getByRole('heading', { level: 1, name: ACCOUNTS }),
    'the Accounts Page',
  ).toBeVisible();
}

// Creates the invented account through the New account tile.
async function createTheAccount(window: Page): Promise<void> {
  await window.getByRole('button', { name: TILE_NAME }).click();
  const form = window.getByRole('dialog', { name: CREATE_TITLE });
  await expect(form, 'the tile opens the create form').toBeVisible();
  await form.getByLabel(NAME_LABEL, { exact: true }).fill(NAME);
  await form.getByLabel(TYPE_LABEL, { exact: true }).selectOption({
    label: TYPE,
  });
  await form.getByLabel(BALANCE_LABEL, { exact: true }).fill(BALANCE);
  await form.getByRole('button', { name: CREATE }).click();
  await expect(form, 'the create form closed').toBeHidden();
}

test('Delete an account', async ({ window }) => {
  await waitOutSplash(window);
  await openAccounts(window);
  await createTheAccount(window);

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

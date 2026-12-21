import type { Locator, Page } from '@playwright/test';
import { expect, test } from './test-support/appFixture/appFixture.ts';

// The User flow "Edit an account" (PRD End-to-end, design log Q36): on a
// fresh Data folder the user opens Accounts in the Sidebar and creates an
// account, then presses Edit on its card; the edit form opens filled with the
// account. The user enters a new name and a new balance and presses Save
// changes; the modal closes and the card shows both at once. The app reads the
// real clock; the test asserts no date.

// The Splash (design log Q31): a status named by its fallback title.
const SPLASH_NAME = 'Opening your accounts…';

const NAV_NAME = 'Main';
const ACCOUNTS = 'Accounts';
const TILE_NAME = /^New account/;
const CREATE_TITLE = 'New account';
const EDIT_TITLE = 'Edit account';
const NAME_LABEL = 'Name';
const TYPE_LABEL = 'Type';
const BALANCE_LABEL = 'Balance today';
const CREATE = 'Create account';
const EDIT = 'Edit';
const SAVE_CHANGES = 'Save changes';

// The invented account the user creates, then what the user changes it to;
// the balances as the card shows them (with a no-break space).
const NAME = 'Invented Tagesgeld';
const TYPE = 'Savings';
const BALANCE = '1.529,60';
const SHOWN_BALANCE = '1.529,60\u00a0€';
const NEW_NAME = 'Invented Festgeld';
const NEW_BALANCE = '2.040,15';
const SHOWN_NEW_BALANCE = '2.040,15\u00a0€';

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

// The grid's one card, before the New account tile, once both are there.
async function theOneCard(window: Page): Promise<Locator> {
  const tile = window.getByRole('button', { name: TILE_NAME });
  await expect(tile, 'the New account tile').toBeVisible();
  const items = tile.locator('xpath=..').locator('xpath=./*');
  await expect(items, 'the card and the tile').toHaveCount(2);
  return items.first();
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

test('Edit an account', async ({ window }) => {
  await waitOutSplash(window);
  await openAccounts(window);
  await createTheAccount(window);

  const card = await theOneCard(window);
  await expect(
    card.getByText(SHOWN_BALANCE, { exact: true }),
    'the card shows the created balance',
  ).toBeVisible();

  await card.getByRole('button', { name: EDIT, exact: true }).click();
  const form = window.getByRole('dialog', { name: EDIT_TITLE });
  await expect(form, 'Edit opens the edit form').toBeVisible();
  const name = form.getByLabel(NAME_LABEL, { exact: true });
  const balance = form.getByLabel(BALANCE_LABEL, { exact: true });
  await expect(name, "filled with the account's name").toHaveValue(NAME);
  await expect(balance, "filled with the account's balance").toHaveValue(
    BALANCE,
  );
  await name.fill(NEW_NAME);
  await balance.fill(NEW_BALANCE);
  await form.getByRole('button', { name: SAVE_CHANGES }).click();

  await expect(form, 'the modal closed').toBeHidden();
  const edited = await theOneCard(window);
  await expect(
    edited.getByText(NEW_NAME, { exact: true }),
    'the card shows the new name',
  ).toBeVisible();
  await expect(
    edited.getByText(SHOWN_NEW_BALANCE, { exact: true }),
    'the card shows the new balance',
  ).toBeVisible();
  await expect(
    edited.getByText(NAME, { exact: true }),
    'the old name gone',
  ).toHaveCount(0);
  await expect(
    edited.getByText(SHOWN_BALANCE, { exact: true }),
    'the old balance gone',
  ).toHaveCount(0);
});

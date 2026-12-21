import type { Page } from '@playwright/test';
import { expect, test } from './test-support/appFixture/appFixture.ts';

// The User flow "Create an account" (PRD End-to-end, design log Q36): on a
// fresh Data folder the user opens Accounts in the Sidebar, presses the New
// account tile, enters a name, a type and the balance 1.529,60 and presses
// Create account; the modal closes and the new card shows the name and
// 1.529,60 € (with a no-break space). Once the App build is launched again on
// the same Data folder the card is still there. The app reads the real clock;
// the test asserts no date.

// The Splash (design log Q31): a status named by its fallback title.
const SPLASH_NAME = 'Opening your accounts…';

const NAV_NAME = 'Main';
const ACCOUNTS = 'Accounts';
const TILE_NAME = /^New account/;
const FORM_TITLE = 'New account';
const NAME_LABEL = 'Name';
const TYPE_LABEL = 'Type';
const BALANCE_LABEL = 'Balance today';
const CREATE = 'Create account';

// The invented account the user creates.
const NAME = 'Invented Tagesgeld';
const TYPE = 'Savings';
const BALANCE = '1.529,60';
const SHOWN_BALANCE = '1.529,60\u00a0€';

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

// The grid shows the one created card, then the tile: the card with the name
// and the balance.
async function expectTheCard(window: Page): Promise<void> {
  const tile = window.getByRole('button', { name: TILE_NAME });
  await expect(tile, 'the New account tile').toBeVisible();
  const items = tile.locator('xpath=..').locator('xpath=./*');
  await expect(items, 'the card and the tile').toHaveCount(2);
  const card = items.first();
  await expect(
    card.getByText(NAME, { exact: true }),
    'the card shows the name',
  ).toBeVisible();
  await expect(
    card.getByText(SHOWN_BALANCE, { exact: true }),
    'the card shows the balance',
  ).toBeVisible();
}

test('Create an account', async ({ window, relaunch }) => {
  await waitOutSplash(window);
  await openAccounts(window);

  await window.getByRole('button', { name: TILE_NAME }).click();
  const form = window.getByRole('dialog', { name: FORM_TITLE });
  await expect(form, 'the tile opens the create form').toBeVisible();
  await form.getByLabel(NAME_LABEL, { exact: true }).fill(NAME);
  await form.getByLabel(TYPE_LABEL, { exact: true }).selectOption({
    label: TYPE,
  });
  await form.getByLabel(BALANCE_LABEL, { exact: true }).fill(BALANCE);
  await form.getByRole('button', { name: CREATE }).click();

  await expect(form, 'the modal closed').toBeHidden();
  await expectTheCard(window);

  // The App build launched again on the same Data folder keeps the account.
  const reopened = await relaunch();
  await waitOutSplash(reopened.window);
  await openAccounts(reopened.window);
  await expectTheCard(reopened.window);
});

import type { Page } from '@playwright/test';
import { expect, test } from './test-support/appFixture/appFixture.ts';
import { createAccount } from './test-support/createAccount/createAccount.ts';
import { openAccounts } from './test-support/openAccounts/openAccounts.ts';
import { waitOutSplash } from './test-support/waitOutSplash/waitOutSplash.ts';

// The User flow "Create an account" (PRD End-to-end, design log Q36): on a
// fresh Data folder the user opens Accounts in the Sidebar, presses the New
// account tile, enters a name, a type and the balance 1.529,60 and presses
// Create account; the modal closes and the new card shows the name and
// 1.529,60 € (with a no-break space). Once the App build is launched again on
// the same Data folder the card is still there. The app reads the real clock;
// the test asserts no date.

const TILE_NAME = /^New account/;

// The invented account the user creates.
const NAME = 'Invented Tagesgeld';
const TYPE = 'Savings';
const BALANCE = '1.529,60';
const SHOWN_BALANCE = '1.529,60\u00a0€';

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

  await createAccount(window, { name: NAME, type: TYPE, balance: BALANCE });
  await expectTheCard(window);

  // The App build launched again on the same Data folder keeps the account.
  const reopened = await relaunch();
  await waitOutSplash(reopened.window);
  await openAccounts(reopened.window);
  await expectTheCard(reopened.window);
});

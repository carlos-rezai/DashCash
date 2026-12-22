import type { Page } from '@playwright/test';
import { expect } from '../appFixture/appFixture.ts';

// The Sidebar's navigation, and the name of the Accounts Page: its button
// there and its heading.
const NAV_NAME = 'Main';
const ACCOUNTS = 'Accounts';

// Opens Accounts through the Sidebar.
export async function openAccounts(window: Page): Promise<void> {
  await window
    .getByRole('navigation', { name: NAV_NAME })
    .getByRole('button', { name: ACCOUNTS, exact: true })
    .click();
  await expect(
    window.getByRole('heading', { level: 1, name: ACCOUNTS, exact: true }),
    'the Accounts Page',
  ).toBeVisible();
}

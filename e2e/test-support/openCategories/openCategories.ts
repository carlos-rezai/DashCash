import type { Page } from '@playwright/test';
import { expect } from '../appFixture/appFixture.ts';

// The Sidebar's navigation, and the name of the Categories Page: its button
// there and its heading.
const NAV_NAME = 'Main';
const CATEGORIES = 'Categories';

// Opens Categories through the Sidebar.
export async function openCategories(window: Page): Promise<void> {
  await window
    .getByRole('navigation', { name: NAV_NAME })
    .getByRole('button', { name: CATEGORIES, exact: true })
    .click();
  await expect(
    window.getByRole('heading', { level: 1, name: CATEGORIES, exact: true }),
    'the Categories Page',
  ).toBeVisible();
}

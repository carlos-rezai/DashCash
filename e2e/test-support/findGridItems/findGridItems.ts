import type { Locator, Page } from '@playwright/test';
import { expect } from '../appFixture/appFixture.ts';

// The New account tile, the grid's last item.
const TILE_NAME = /^New account/;

// Waits for the New account tile and returns the grid's items, the tile among
// them.
export async function findGridItems(window: Page): Promise<Locator> {
  const tile = window.getByRole('button', { name: TILE_NAME });
  await expect(tile, 'the New account tile').toBeVisible();
  return tile.locator('xpath=..').locator('xpath=./*');
}

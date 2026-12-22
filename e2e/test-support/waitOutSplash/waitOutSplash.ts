import type { Page } from '@playwright/test';
import { expect } from '../appFixture/appFixture.ts';

// The Splash (design log Q31): a status named by its fallback title.
const SPLASH_NAME = 'Opening your accounts…';

// Waits for the Splash, then for it to go.
export async function waitOutSplash(window: Page): Promise<void> {
  const splash = window.getByRole('status', { name: SPLASH_NAME });
  await expect(splash, 'the App opens on the Splash').toBeVisible();
  await expect(splash, 'the Splash gone').toBeHidden();
}

import type { Page } from '@playwright/test';
import type { DashCashBridge, RuleDraft } from '@dashcash/contract';
import { waitOutSplash } from '../waitOutSplash/waitOutSplash.ts';

// Stores a rule on Cash with this pattern. No page creates a rule, so it goes
// through the page's own Bridge once the Splash has gone. The app is then
// relaunched, because it reads the rules at start; the relaunched window is
// returned, still on its Splash.
export async function createRule(
  window: Page,
  relaunch: () => Promise<{ window: Page }>,
  pattern: string,
): Promise<Page> {
  await waitOutSplash(window);
  const draft: RuleDraft = {
    match: 'contains',
    pattern,
    field: 'merchant',
    categoryId: 'cash',
  };
  await window.evaluate(
    (request) =>
      (window as unknown as { dashcash: DashCashBridge }).dashcash.invoke(
        'rules:create',
        request,
      ),
    draft,
  );
  const relaunched = await relaunch();
  return relaunched.window;
}

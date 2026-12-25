import type { Locator, Page } from '@playwright/test';
import { expect, test } from './test-support/appFixture/appFixture.ts';
import { createRule } from './test-support/createRule/createRule.ts';
import { openCategories } from './test-support/openCategories/openCategories.ts';
import { waitOutSplash } from './test-support/waitOutSplash/waitOutSplash.ts';

// The User flow "Delete a rule" (PRD Testing Decisions, design log Q29): with
// one stored rule the user opens Categories in the Sidebar and presses Delete
// rule on its row. The row is gone, also after the app is closed and launched
// again.

const DELETE_RULE = 'Delete rule';

// The title of RuleList, which it shows only once the rules have been read.
const ONE_RULE = '1 rule · one list';
const NO_RULES = '0 rules · one list';

// The invented pattern of the stored rule.
const PATTERN = 'Invented Kiosk';

// The rows whose pattern cell reads exactly this. A rule's row is found by its
// pattern: a cell "Cash" stands in the categories' table too.
function findRuleRows(window: Page, pattern: string): Locator {
  return window
    .getByRole('table')
    .getByRole('row')
    .filter({ has: window.getByRole('cell', { name: pattern, exact: true }) });
}

// The title comes first: a list that is still loading has no row either.
async function expectRuleGone(window: Page, when: string): Promise<void> {
  await expect(
    window.getByText(NO_RULES, { exact: true }),
    `${when}: the list has been read and is empty`,
  ).toBeVisible();
  await expect(
    findRuleRows(window, PATTERN),
    `${when}: the row is gone`,
  ).toHaveCount(0);
}

test('Delete a rule', async ({ window, relaunch }) => {
  const started = await createRule(window, relaunch, PATTERN);
  await waitOutSplash(started);
  await openCategories(started);
  await expect(
    started.getByText(ONE_RULE, { exact: true }),
    'the stored rule alone',
  ).toBeVisible();
  const row = findRuleRows(started, PATTERN);
  await expect(row, 'the row of the stored rule').toHaveCount(1);

  await row.getByRole('button', { name: DELETE_RULE, exact: true }).click();
  await expectRuleGone(started, 'after the delete');

  const { window: reopened } = await relaunch();
  await waitOutSplash(reopened);
  await openCategories(reopened);
  await expectRuleGone(reopened, 'after the relaunch');
});

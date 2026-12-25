import type { Locator, Page } from '@playwright/test';
import { expect, test } from './test-support/appFixture/appFixture.ts';
import { createRule } from './test-support/createRule/createRule.ts';
import { openCategories } from './test-support/openCategories/openCategories.ts';
import { waitOutSplash } from './test-support/waitOutSplash/waitOutSplash.ts';

// The User flow "Edit a rule" (PRD Testing Decisions, design log Q29): with one
// stored rule the user opens Categories in the Sidebar and presses Edit rule on
// its row; the form opens filled with the rule. The user enters a new pattern
// and presses Save rule; the form closes, the row has the new pattern and the
// old one is gone, also after the app is closed and launched again.

const EDIT_RULE = 'Edit rule';
const PATTERN_LABEL = 'Pattern';
const SAVE_RULE = 'Save rule';

// The invented pattern of the stored rule, then what the user changes it to.
const PATTERN = 'Invented Kiosk';
const NEW_PATTERN = 'Invented Bakery';

// The rows whose pattern cell reads exactly this. A rule's row is found by its
// pattern: a cell "Cash" stands in the categories' table too.
function findRuleRows(window: Page, pattern: string): Locator {
  return window
    .getByRole('table')
    .getByRole('row')
    .filter({ has: window.getByRole('cell', { name: pattern, exact: true }) });
}

async function expectNewPatternAlone(
  window: Page,
  when: string,
): Promise<void> {
  await expect(
    findRuleRows(window, NEW_PATTERN),
    `${when}: the row has the new pattern`,
  ).toHaveCount(1);
  await expect(
    findRuleRows(window, PATTERN),
    `${when}: the old pattern gone`,
  ).toHaveCount(0);
}

test('Edit a rule', async ({ window, relaunch }) => {
  const started = await createRule(window, relaunch, PATTERN);
  await waitOutSplash(started);
  await openCategories(started);
  const row = findRuleRows(started, PATTERN);
  await expect(row, 'the row of the stored rule').toHaveCount(1);

  await row.getByRole('button', { name: EDIT_RULE, exact: true }).click();
  const form = started.getByRole('dialog', { name: EDIT_RULE, exact: true });
  await expect(form, 'Edit rule opens the form').toBeVisible();
  const pattern = form.getByLabel(PATTERN_LABEL, { exact: true });
  await expect(pattern, "filled with the rule's pattern").toHaveValue(PATTERN);
  await pattern.fill(NEW_PATTERN);
  await form.getByRole('button', { name: SAVE_RULE, exact: true }).click();

  await expect(form, 'the form closed').toBeHidden();
  await expectNewPatternAlone(started, 'after the save');

  const { window: reopened } = await relaunch();
  await waitOutSplash(reopened);
  await openCategories(reopened);
  await expectNewPatternAlone(reopened, 'after the relaunch');
});

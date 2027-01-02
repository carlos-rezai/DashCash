import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import type { Locator, Page } from '@playwright/test';
import { expect, test } from './test-support/appFixture/appFixture.ts';
import { createAccount } from './test-support/createAccount/createAccount.ts';
import { openAccounts } from './test-support/openAccounts/openAccounts.ts';
import { waitOutSplash } from './test-support/waitOutSplash/waitOutSplash.ts';

// The User flow "Import a CSV" (PRD Testing Decisions, design log A8 and E13):
// with one account the user opens Import in the Sidebar and chooses a file of a
// New bank format, checks its preview, imports it and sees the done card. After
// the app is closed and launched again a second file of the same bank is
// recognised; its rows that are stored already are listed and skipped, and only
// the others are imported. The first file is sent as Windows-1252, so its
// umlauts show that the App build decodes it. The app reads the real clock; the
// test asserts no date.

const NAV_NAME = 'Main';
const IMPORT = 'Import';
const PREVIEW = 'Preview';
const SUMMARY = 'Summary';
const DONE = 'Import complete';

// The invented account the user imports into.
const NAME = 'Invented Giro';
const TYPE = 'Savings';
const BALANCE = '1.123,06';

const FIRST_NAME = 'import-csv-first.csv';
const FIRST_FILE = fileURLToPath(
  new URL(`../fixtures/${FIRST_NAME}`, import.meta.url),
);
const OVERLAPPING_FILE = fileURLToPath(
  new URL('../fixtures/import-csv-overlapping.csv', import.meta.url),
);

// Both files hold these two rows; the first file has 5 rows, the second 6.
const FIRST_MERCHANT = 'Bäckerei Musterkorn';
const OVERLAPPING_MERCHANTS = [FIRST_MERCHANT, 'Muster Markt'];
const MERCHANT_COLUMN = 'Begünstigter / Auftraggeber';

async function openImport(window: Page): Promise<void> {
  await window
    .getByRole('navigation', { name: NAV_NAME })
    .getByRole('button', { name: IMPORT, exact: true })
    .click();
  await expect(
    window.getByRole('heading', { level: 1, name: IMPORT, exact: true }),
    'the Import Page',
  ).toBeVisible();
}

function theFileInput(window: Page): Locator {
  return window.locator('input[type="file"]');
}

async function press(window: Page, name: string): Promise<void> {
  await window.getByRole('button', { name, exact: true }).click();
}

// The figure of the preview's tile with this label.
async function expectFigure(
  window: Page,
  label: string,
  figure: string,
): Promise<void> {
  await expect(
    window
      .getByText(label, { exact: true })
      .locator('..')
      .getByText(figure, { exact: true }),
    `${label}: ${figure}`,
  ).toBeVisible();
}

// Imports from the last step and sees the done card. Its title stands in the
// success snackbar too, so the card is found by its kicker.
async function importRows(
  window: Page,
  rows: string,
  rest: string,
): Promise<void> {
  await press(window, `Import ${rows}`);
  await expect(
    window.getByText(DONE, { exact: true }),
    'the done card',
  ).toBeVisible();
  await expect(
    window
      .getByText(DONE, { exact: true })
      .locator('..')
      .getByText(`Imported ${rows} into ${NAME}`, { exact: true }),
    'its number of rows and its account',
  ).toBeVisible();
  await expect(
    window.getByText(rest, { exact: true }),
    'what is left to categorise and the duplicates',
  ).toBeVisible();
}

test('Import a CSV', async ({ window, relaunch }) => {
  await waitOutSplash(window);
  await openAccounts(window);
  await createAccount(window, { name: NAME, type: TYPE, balance: BALANCE });

  await openImport(window);
  await theFileInput(window).setInputFiles({
    name: FIRST_NAME,
    mimeType: 'text/csv',
    buffer: Buffer.from(await readFile(FIRST_FILE, 'utf8'), 'latin1'),
  });
  await expect(
    window.getByText('New bank format', { exact: true }),
    'a bank the app does not know yet',
  ).toBeVisible();

  await press(window, PREVIEW);
  const merchant = window.getByRole('combobox', {
    name: 'Merchant',
    exact: true,
  });
  await expect(
    merchant.locator('option:checked'),
    'the column chosen for the merchant',
  ).toHaveText(MERCHANT_COLUMN);
  await expect(
    window
      .getByRole('row')
      .filter({ has: merchant })
      .getByRole('cell', { name: FIRST_MERCHANT, exact: true }),
    "the first row's merchant",
  ).toBeVisible();
  await expectFigure(window, 'Rows in file', '5');
  await press(window, SUMMARY);
  await importRows(
    window,
    '5 rows',
    '5 rows are left uncategorised. 0 duplicates found · 0 imported anyway.',
  );

  const { window: reopened } = await relaunch();
  await waitOutSplash(reopened);
  await openImport(reopened);
  await theFileInput(reopened).setInputFiles(OVERLAPPING_FILE);
  await expect(
    reopened.getByText(`${NAME} detected`, { exact: true }),
    "the bank's profile, named after the account",
  ).toBeVisible();

  await press(reopened, PREVIEW);
  await expect(
    reopened.getByText('Suspected duplicates', { exact: true }),
    'the list of the overlapping rows',
  ).toBeVisible();
  await expect(
    reopened.getByRole('row').filter({
      has: reopened.getByRole('checkbox', {
        name: 'Import anyway',
        exact: true,
      }),
    }),
    'the overlapping rows, each with its choice',
  ).toContainText(OVERLAPPING_MERCHANTS);
  await expectFigure(reopened, 'Duplicates', '2 found');
  await expectFigure(reopened, 'Duplicates', '0 imported anyway');
  await press(reopened, SUMMARY);
  await expect(
    reopened.getByText('2 duplicates found · 0 imported anyway', {
      exact: true,
    }),
    'the duplicates on the last step',
  ).toBeVisible();
  await importRows(
    reopened,
    '4 rows',
    '4 rows are left uncategorised. 2 duplicates found · 0 imported anyway.',
  );
});

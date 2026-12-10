import type { ChildProcess } from 'node:child_process';
import { existsSync } from 'node:fs';
import type { ElectronApplication, Page } from '@playwright/test';
import type { DashCashBridge, UserSettings } from '@dashcash/contract';
import { expect, test } from './test-support/appFixture/appFixture.ts';

// The User flow "Reopen on the last page" (design log Q41, A6–A8): on a fresh
// Data folder the user opens the Import Page and presses the Sidebar toggle
// once; the app is closed and the App build launched again on the same Data
// folder, and once the Splash has gone it shows the Import Page, its link
// marked current, and the Sidebar in the form the toggle chose. Whatever the
// screen's width, the toggle chooses the form opposite the one shown, so the
// test notes that form rather than assuming it (A6). The app reads the real
// clock; the test asserts no date (A8).
//
// The App fixture's relaunch keeps the environment and the Data folder; after
// the test the fixture has closed the last app and deleted the folder, which
// the afterAll hook checks once the test's fixtures are torn down (A7).

// The worker is given a dev server address, so the checks below fail whenever
// a launch passes ELECTRON_RENDERER_URL through to the app.
process.env.ELECTRON_RENDERER_URL = 'http://localhost:5173';

// The Splash (design log Q31): a status named by its fallback title.
const SPLASH_NAME = 'Opening your accounts…';

const NAV_NAME = 'Main';
const IMPORT = 'Import';
const EXPAND = 'Expand sidebar';
const COLLAPSE = 'Collapse sidebar';

type Launches = {
  dataFolder: string;
  first: ChildProcess;
  last: ChildProcess;
};

let launches: Launches | undefined;

test.afterAll(() => {
  expect(
    launches,
    'Reopen on the last page recorded its launches',
  ).toBeDefined();
  if (launches === undefined) {
    return;
  }
  const { dataFolder, first, last } = launches;
  const closed = (appProcess: ChildProcess): boolean =>
    appProcess.exitCode !== null || appProcess.signalCode !== null;

  expect(closed(first), 'the first app is closed by the relaunch').toBe(true);
  expect(closed(last), 'the relaunched app is closed after the test').toBe(
    true,
  );
  expect(existsSync(dataFolder), 'the Data folder is deleted').toBe(false);
});

// The environment the app's main process runs with.
async function appEnvironment(
  app: ElectronApplication,
): Promise<Record<string, string | undefined>> {
  return app.evaluate(() => ({ ...process.env }));
}

// Waits for the Splash, then for it to go.
async function waitOutSplash(window: Page): Promise<void> {
  const splash = window.getByRole('status', { name: SPLASH_NAME });
  await expect(splash, 'the App opens on the Splash').toBeVisible();
  await expect(splash, 'the Splash gone').toBeHidden();
}

test('Reopen on the last page', async ({ app, window, relaunch }) => {
  const firstEnvironment = await appEnvironment(app);
  const dataFolder = firstEnvironment.DASHCASH_DATA_FOLDER;
  expect(dataFolder, 'DASHCASH_DATA_FOLDER is set').toBeDefined();
  if (dataFolder === undefined) {
    return;
  }
  const first = app.process();

  await waitOutSplash(window);

  // The user opens the Import Page.
  const nav = window.getByRole('navigation', { name: NAV_NAME });
  await nav.getByRole('button', { name: IMPORT, exact: true }).click();
  await expect(
    window.getByRole('heading', { level: 1, name: IMPORT }),
    'the Import Page before the relaunch',
  ).toBeVisible();

  // The user presses the toggle once; it chooses the form opposite the one
  // shown, which the test notes (A6).
  const toggle = nav.getByRole('button', {
    name: /^(Expand|Collapse) sidebar$/,
  });
  const before = await toggle.getAttribute('aria-label');
  expect([EXPAND, COLLAPSE], 'the toggle names a form').toContain(before);
  const chosenCompact = before === COLLAPSE;
  const chosenToggle = chosenCompact ? EXPAND : COLLAPSE;
  await toggle.click();
  await expect(
    nav.getByRole('button', { name: chosenToggle }),
    'the toggle switched the form',
  ).toBeVisible();

  // The page's own Bridge answers settings:read once main has stored both
  // writes: main handles one page's requests in order, so this waits out the
  // writes before the app is closed.
  const stored: UserSettings = {
    route: { page: 'import', accountId: '' },
    sidebarCompact: chosenCompact,
  };
  await expect
    .poll(
      () =>
        window.evaluate(() =>
          (window as unknown as { dashcash: DashCashBridge }).dashcash.invoke(
            'settings:read',
            undefined,
          ),
        ),
      { message: 'the Route and the Sidebar choice stored' },
    )
    .toEqual(stored);

  // The relaunch: the same environment, so the same Data folder, and still
  // without ELECTRON_RENDERER_URL.
  const reopened = await relaunch();
  launches = { dataFolder, first, last: reopened.app.process() };
  expect(
    first.exitCode !== null || first.signalCode !== null,
    'the first app is closed before the relaunch',
  ).toBe(true);
  const secondEnvironment = await appEnvironment(reopened.app);
  expect(
    secondEnvironment.DASHCASH_DATA_FOLDER,
    'the relaunch keeps the Data folder',
  ).toBe(dataFolder);
  expect(secondEnvironment.ELECTRON_RENDERER_URL).toBeUndefined();
  expect(secondEnvironment, 'the relaunch keeps the environment').toEqual(
    firstEnvironment,
  );

  // DashCash reopens where the user left it.
  await waitOutSplash(reopened.window);
  const reopenedNav = reopened.window.getByRole('navigation', {
    name: NAV_NAME,
  });
  await expect(
    reopened.window.getByRole('heading', { level: 1, name: IMPORT }),
    'the Import heading after the relaunch',
  ).toBeVisible();
  await expect(
    reopenedNav.getByRole('button', { name: IMPORT, exact: true }),
    'the Import link marked current',
  ).toHaveAttribute('aria-current', 'page');
  await expect(
    reopenedNav.getByRole('button', { name: chosenToggle }),
    'the Sidebar in the form the toggle chose',
  ).toBeVisible();
});

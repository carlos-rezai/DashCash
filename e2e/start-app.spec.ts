import type { ChildProcess } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { isAbsolute, join, relative } from 'node:path';
import type { DashCashBridge } from '@dashcash/contract';
import { expect, test } from './test-support/appFixture/appFixture.ts';

// The desktop member's manifest, whose version is the App version.
const DESKTOP_MANIFEST = new URL(
  '../apps/desktop/package.json',
  import.meta.url,
);

// The App build's preload: one CommonJS file with the Contract bundled (A2).
const BUILT_PRELOAD = new URL(
  '../apps/desktop/out/preload/preload.cjs',
  import.meta.url,
);

// The User flow "Start the app" (design log Q40): on a fresh Data folder the
// App build opens exactly one window, titled "DashCash", with context
// isolation and the sandbox on, Node integration off, and no `require` or
// `process` in the page; the page opens on the Splash and, once it has gone,
// shows the App on the Dashboard, with the App version in the expanded
// Sidebar. Later
// tickets add their facts to this one test.
//
// The App fixture has no test of its own (design log Q39): this flow checks
// what it promises. During the test the app runs on its own Data folder, a
// fresh temporary folder passed as DASHCASH_DATA_FOLDER, and without
// ELECTRON_RENDERER_URL, so the App build is driven, never the dev server.
// After the test the fixture has closed the app and deleted the folder; the
// afterAll hook runs once the test's fixtures are torn down and checks both.

// The worker is given a dev server address, so the check below fails whenever
// the fixture passes ELECTRON_RENDERER_URL through to the app.
process.env.ELECTRON_RENDERER_URL = 'http://localhost:5173';

type Launch = { dataFolder: string; appProcess: ChildProcess };

let launch: Launch | undefined;

test.afterAll(() => {
  expect(launch, 'Start the app recorded its launch').toBeDefined();
  if (launch === undefined) {
    return;
  }
  const { dataFolder, appProcess } = launch;

  expect(
    appProcess.exitCode !== null || appProcess.signalCode !== null,
    'the app is closed after the test',
  ).toBe(true);
  expect(existsSync(dataFolder), 'the Data folder is deleted').toBe(false);
});

// The Splash (design log Q31): the App opens on the LoadingOverlay's splash, a
// status named by its fallback title, for one loader loop of 1,6 s.
const SPLASH_NAME = 'Opening your accounts…';

test('Start the app', async ({ app, window }) => {
  const splash = window.getByRole('status', { name: SPLASH_NAME });
  await expect(splash, 'the App opens on the Splash').toBeVisible();

  const dataFolder = await app.evaluate(() => process.env.DASHCASH_DATA_FOLDER);
  const rendererUrl = await app.evaluate(
    () => process.env.ELECTRON_RENDERER_URL,
  );
  expect(dataFolder, 'DASHCASH_DATA_FOLDER is set').toBeDefined();
  if (dataFolder === undefined) {
    return;
  }
  launch = { dataFolder, appProcess: app.process() };

  const fromTemp = relative(tmpdir(), dataFolder);
  expect(
    fromTemp !== '' && !fromTemp.startsWith('..') && !isAbsolute(fromTemp),
    `the Data folder ${dataFolder} lies inside ${tmpdir()}`,
  ).toBe(true);
  expect(statSync(dataFolder).isDirectory()).toBe(true);
  expect(rendererUrl).toBeUndefined();

  // The Database (design log Q30): the app opened dashcash.db in its Data
  // folder before its window.
  const database = join(dataFolder, 'dashcash.db');
  expect(
    existsSync(database) && statSync(database).isFile(),
    `${database} exists in the Data folder`,
  ).toBe(true);

  const titles = await app.evaluate(({ BrowserWindow }) =>
    BrowserWindow.getAllWindows().map((browserWindow) =>
      browserWindow.getTitle(),
    ),
  );
  expect(titles).toEqual(['DashCash']);
  expect(app.windows()).toHaveLength(1);
  await expect(window).toHaveTitle('DashCash');

  // The App build serves its page through the App protocol, not file://
  // (design log Q16); the path check and the 404 stay in Vitest (Q41).
  expect(window.url()).toBe('app://dashcash/index.html');

  // The Secure defaults (design log Q15), as the window's web contents report
  // them in main. Electron enables these by default, so they guard against a
  // later loosening (I5).
  const webPreferences = await app.evaluate(({ BrowserWindow }) =>
    BrowserWindow.getAllWindows().map((browserWindow) => {
      // Not in Electron's typings, but present on every web contents.
      const webContents = browserWindow.webContents as unknown as {
        getLastWebPreferences(): Record<string, unknown> | null;
      };
      const preferences = webContents.getLastWebPreferences();
      return {
        contextIsolation: preferences?.contextIsolation,
        sandbox: preferences?.sandbox,
        nodeIntegration: preferences?.nodeIntegration,
      };
    }),
  );
  expect(webPreferences).toEqual([
    { contextIsolation: true, sandbox: true, nodeIntegration: false },
  ]);

  const pageGlobals = await window.evaluate(() => ({
    require: typeof require,
    process: typeof process,
  }));
  expect(pageGlobals).toEqual({ require: 'undefined', process: 'undefined' });

  // The CSP (design log Q17, Q18, Q39): exactly one meta tag carrying exactly
  // the policy, which lets styled-components write its rules into a <style>
  // element at run time; and exactly one script, the entry, of type module
  // with a src.
  await window.waitForLoadState('domcontentloaded');
  const page = await window.evaluate(() => ({
    policies: Array.from(
      document.querySelectorAll('meta[http-equiv="Content-Security-Policy"]'),
      (meta) => meta.getAttribute('content'),
    ),
    scripts: Array.from(document.querySelectorAll('script'), (script) => ({
      type: script.getAttribute('type'),
      hasSrc: (script.getAttribute('src') ?? '') !== '',
    })),
  }));
  expect(page).toEqual({
    policies: [
      "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self'; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'",
    ],
    scripts: [{ type: 'module', hasSrc: true }],
  });

  // The shell checks wait for the Splash to go, which takes the 1,6 s timer.
  await expect(splash, 'the Splash gone').toBeHidden();

  // The App on a real screen (design log Q21): the Dashboard heading, and the
  // Sidebar styled by the Theme, its computed background the sunken ground
  // (--sb-ground-sunken, #16222f).
  await expect(
    window.getByRole('heading', { level: 1, name: 'Dashboard', exact: true }),
  ).toBeVisible();
  await expect(window.getByRole('navigation', { name: 'Main' })).toHaveCSS(
    'background-color',
    'rgb(22, 34, 47)',
  );

  // The global style and the fonts, which only the real entry brings (the
  // Storybook preview wraps every story in both): the ground and ink of the
  // body (--color-bg, #1b2a39; --color-text, #e9f1fa) with no margin, the
  // heading in Barlow Condensed 600 (compared without quotes, as Chromium
  // quotes only a name with a space), and that face actually loaded from the
  // self-hosted files, which only the entry's font import declares.
  const body = window.locator('body');
  await expect(body).toHaveCSS('background-color', 'rgb(27, 42, 57)');
  await expect(body).toHaveCSS('color', 'rgb(233, 241, 250)');
  await expect(body).toHaveCSS('margin', '0px');
  const heading = await window
    .getByRole('heading', { level: 1, name: 'Dashboard', exact: true })
    .evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        family: (style.fontFamily.split(',')[0] ?? '')
          .trim()
          .replace(/^(["'])(.*)\1$/, '$2'),
        weight: style.fontWeight,
      };
    });
  expect(heading).toEqual({ family: 'Barlow Condensed', weight: '600' });
  const loadedFaces = await window.evaluate(async () => {
    const faces = await document.fonts.load('600 16px "Barlow Condensed"');
    return faces.map(
      (face) => `${face.family.replace(/["']/g, '')} ${face.status}`,
    );
  });
  expect(loadedFaces, 'Barlow Condensed 600 is loaded').toEqual([
    'Barlow Condensed loaded',
  ]);

  // The policy is in force, not just present: without 'unsafe-eval' in
  // script-src the page cannot turn a string into code, so any loosening that
  // allows it fails here. DevTools lets code evaluated through it generate
  // code from strings, so the eval waits one task and runs as the page's own.
  const evalOutcome = await window.evaluate(async () => {
    await new Promise((resolve) => {
      setTimeout(resolve, 0);
    });
    try {
      eval('void 0');
      return 'allowed';
    } catch (error) {
      return error instanceof EvalError ? 'blocked' : String(error);
    }
  });
  expect(evalOutcome, 'the CSP blocks eval in the page').toBe('blocked');

  // The Bridge (design log Q21, A2): the Preload exposes `dashcash` with
  // `invoke` and nothing else, never `ipcRenderer`. The sandbox is on (above),
  // so the page has a Bridge only if the preload is CommonJS and requires
  // nothing but electron.
  const exposed = await window.evaluate(() => {
    const dashcash: unknown = Reflect.get(window, 'dashcash');
    return {
      dashcash:
        typeof dashcash === 'object' && dashcash !== null
          ? Object.keys(dashcash)
          : typeof dashcash,
      ipcRenderer: 'ipcRenderer' in window,
      electron: 'electron' in window,
    };
  });
  expect(exposed).toEqual({
    dashcash: ['invoke'],
    ipcRenderer: false,
    electron: false,
  });

  expect(existsSync(BUILT_PRELOAD), 'the App build emits preload.cjs').toBe(
    true,
  );
  const preloadSource = readFileSync(BUILT_PRELOAD, 'utf8');
  const required = Array.from(
    preloadSource.matchAll(/\brequire\(\s*["']([^"']+)["']\s*\)/g),
    (match) => match[1],
  );
  expect(
    [...new Set(required)],
    'the preload requires only electron, with the Contract bundled',
  ).toEqual(['electron']);

  // The first Channel answers with the App version, read from the desktop
  // member's manifest, never a literal.
  const { version } = JSON.parse(readFileSync(DESKTOP_MANIFEST, 'utf8')) as {
    version: string;
  };
  const appInfo = await window.evaluate(() =>
    (window as unknown as { dashcash: DashCashBridge }).dashcash.invoke(
      'app:info',
      undefined,
    ),
  );
  expect(appInfo).toEqual({ version });

  // The App version in the Sidebar (design log Q37, A6), whatever the
  // screen's width: the window may open below 1200 px, where the Sidebar
  // starts as a Rail without the version line, so "Expand sidebar" is pressed
  // first when the toggle offers it. The expanded nav then shows "Version"
  // with the desktop manifest's version.
  const nav = window.getByRole('navigation', { name: 'Main' });
  const toggle = nav.getByRole('button', {
    name: /^(Expand|Collapse) sidebar$/,
  });
  await expect(toggle, 'the Sidebar toggle').toBeVisible();
  if ((await toggle.getAttribute('aria-label')) === 'Expand sidebar') {
    await toggle.click();
  }
  await expect(
    nav.getByRole('button', { name: 'Collapse sidebar' }),
    'the Sidebar expanded',
  ).toBeVisible();
  await expect(
    nav.getByText(`Version ${version}`, { exact: true }),
    'the version line with the desktop manifest version',
  ).toBeVisible();
});

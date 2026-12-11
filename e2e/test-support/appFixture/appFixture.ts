import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  test as base,
  type ElectronApplication,
  type Page,
} from '@playwright/test';

// The App fixture (design log Q39, P1): per test a fresh Data folder, passed
// to the App build as DASHCASH_DATA_FOLDER. The desktop member is launched
// through _electron.launch, which drives the Electron binary already
// installed (no browser is downloaded), with ELECTRON_RENDERER_URL removed
// so the App build is driven, never the dev server. The test gets the app and
// its first window; afterwards the app is closed and the folder deleted.
//
// A test may also ask for relaunch (ticket 23, A7): it closes the running app
// and launches the App build again with the same environment, so on the same
// Data folder, and gives the new app and its first window. Teardown closes
// whichever app runs last, then deletes the folder.

const DESKTOP_FOLDER = fileURLToPath(
  new URL('../../../apps/desktop', import.meta.url),
);

const DATA_FOLDER_PREFIX = 'dashcash-e2e-';

function buildAppEnvironment(dataFolder: string): Record<string, string> {
  const environment: Record<string, string> = {};
  for (const [name, value] of Object.entries(process.env)) {
    if (value !== undefined && name !== 'ELECTRON_RENDERER_URL') {
      environment[name] = value;
    }
  }
  environment.DASHCASH_DATA_FOLDER = dataFolder;
  return environment;
}

type Launched = { app: ElectronApplication; window: Page };

// The test's run of the app: the environment every launch gets, and the app
// running now.
type AppRun = {
  environment: Record<string, string>;
  running: ElectronApplication;
};

type AppFixtures = {
  app: ElectronApplication;
  window: Page;
  relaunch: () => Promise<Launched>;
  appRun: AppRun;
};

export const test = base.extend<AppFixtures>({
  appRun: async ({ playwright }, provide) => {
    const dataFolder = await mkdtemp(join(tmpdir(), DATA_FOLDER_PREFIX));
    try {
      const environment = buildAppEnvironment(dataFolder);
      const run: AppRun = {
        environment,
        running: await playwright._electron.launch({
          args: [DESKTOP_FOLDER],
          env: environment,
        }),
      };
      try {
        await provide(run);
      } finally {
        await run.running.close();
      }
    } finally {
      await rm(dataFolder, { recursive: true, force: true });
    }
  },
  app: async ({ appRun }, provide) => {
    await provide(appRun.running);
  },
  window: async ({ app }, provide) => {
    await provide(await app.firstWindow());
  },
  relaunch: async ({ appRun, playwright }, provide) => {
    await provide(async () => {
      await appRun.running.close();
      appRun.running = await playwright._electron.launch({
        args: [DESKTOP_FOLDER],
        env: appRun.environment,
      });
      return {
        app: appRun.running,
        window: await appRun.running.firstWindow(),
      };
    });
  },
});

export { expect } from '@playwright/test';

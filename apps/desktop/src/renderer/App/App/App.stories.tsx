import {
  useEffect,
  useState,
  type ComponentProps,
  type ReactNode,
} from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, spyOn, userEvent, waitFor, within } from 'storybook/test';
import type { PageId, Route, UserSettings } from '@dashcash/contract';
import { LoadingOverlay } from '../../components/LoadingOverlay/LoadingOverlay.tsx';
import { SnackbarHost } from '../../components/SnackbarHost/SnackbarHost.tsx';
import { Sidebar } from '../../layouts/Sidebar/Sidebar.tsx';
import { AccountsPage } from '../../pages/AccountsPage/AccountsPage.tsx';
import { CategoriesPage } from '../../pages/CategoriesPage/CategoriesPage.tsx';
import { ComparePage } from '../../pages/ComparePage/ComparePage.tsx';
import { DashboardPage } from '../../pages/DashboardPage/DashboardPage.tsx';
import { ImportPage } from '../../pages/ImportPage/ImportPage.tsx';
import { SettingsPage } from '../../pages/SettingsPage/SettingsPage.tsx';
import { UncategorisedPage } from '../../pages/UncategorisedPage/UncategorisedPage.tsx';
import {
  installFakeAccounts,
  SAMPLE_ACCOUNTS,
} from '../../test-support/fakeAccounts/fakeAccounts.ts';
import type {
  FakeBridge,
  FakeBridgeHandlers,
} from '../../test-support/fakeBridge/fakeBridge.ts';
import {
  SAMPLE_CATEGORIES,
  SAMPLE_RULES,
} from '../../test-support/fakeCategories/fakeCategories.ts';
import {
  answerImport,
  createSampleFile,
} from '../../test-support/fakeImport/fakeImport.ts';
import { findNotifications } from '../../test-support/findNotifications/findNotifications.ts';
import {
  holdAnswer,
  type Hold,
} from '../../test-support/holdAnswer/holdAnswer.ts';
import { setViewport } from '../../test-support/setViewport/setViewport.ts';
import { cloneWithoutIds } from '../../test-support/cloneWithoutIds/cloneWithoutIds.ts';
import { readTexts } from '../../test-support/readTexts/readTexts.ts';
import { AppProviders } from '../AppProviders/AppProviders.tsx';
import { App } from './App.tsx';

// Today in Stories: 26 Oct 2026 at local midnight.
const TODAY = new Date(2026, 9, 26);

// The invented App version the Fake bridge answers app:info with.
const VERSION = '9.8.7';
const VERSION_LINE = `Version ${VERSION}`;

// Dashboard.dc.html's subtitle with the day of TODAY.
const DASHBOARD_SUBTITLE =
  'Today · 26 Oct 2026 · balances include imported transactions only';

// AppShell.dc.html's preview frame: wider than 1200 px, so the Sidebar is
// expanded and every link carries its label.
const PREVIEW = { width: 1440, height: 900 };

const NAV_NAME = 'Main';
const TO_DO = 'To do';
// The Logo's accessible name.
const LOGO_NAME = 'DashCash';

// The Splash: the LoadingOverlay's splash variant without a title, a status
// named by its fallback title, with the wordmark above that title.
const SPLASH_NAME = 'Opening your accounts…';
const WORDMARK = 'DashCash';
// The Splash timer (design log Q31): one loader loop, 1,6 s from mount.
const SPLASH_MS = 1600;
// How long a story waits for the Splash to go: above the timer, below the
// 4 s fallback of DashCash.dc.html, which the App leaves out.
const SPLASH_WAIT = 3000;

// Each Page's title, which is also its Sidebar link's label.
const TITLES: Record<PageId, string> = {
  dashboard: 'Dashboard',
  accounts: 'Accounts',
  import: 'Import',
  compare: 'Compare',
  categories: 'Categories',
  uncategorised: 'Uncategorised',
  settings: 'Settings',
};

// The Page the App shows for each Page id.
const PAGES: Record<PageId, ReactNode> = {
  dashboard: <DashboardPage />,
  accounts: <AccountsPage />,
  import: <ImportPage onNavigate={noop} />,
  compare: <ComparePage />,
  categories: <CategoriesPage />,
  uncategorised: <UncategorisedPage />,
  settings: <SettingsPage />,
};

// The ticket's props, and no others: `today`, required, a Date. Typecheck
// fails when a prop is added, `today` goes, or it turns optional.
type AppProps = ComponentProps<typeof App>;
type Exactly<Actual, Expected> = [Actual] extends [Expected]
  ? [Expected] extends [Actual]
    ? true
    : false
  : false;
const ONLY_TODAY: Exactly<keyof AppProps, 'today'> = true;
const TODAY_IS_REQUIRED: object extends Pick<AppProps, 'today'> ? false : true =
  true;
const TODAY_IS_A_DATE: Exactly<AppProps['today'], Date> = true;

// The Contract's Route: a Page id and an account, '' for none.
const ROUTE_IS_A_PAGE_AND_AN_ACCOUNT: Exactly<
  Route,
  { page: PageId; accountId: string }
> = true;

function noop(): void {
  // A reference Sidebar, Page or SnackbarHost is never clicked.
}

// The Fake bridge of the running story: the meta installs one that answers
// app:info with VERSION, settings:read with no User settings, accounts:list
// with the sample accounts, categories:list with the sample categories and
// rules:list with the sample rules before every story; a story may replace it.
let bridge: FakeBridge | undefined;

// A Fake bridge that answers accounts:list with the sample accounts,
// categories:list with the sample categories, rules:list with the sample rules
// and the other Channels from these handlers.
function answerSamplesAnd(handlers: FakeBridgeHandlers): FakeBridge {
  return installFakeAccounts(SAMPLE_ACCOUNTS, {
    handlers: {
      ...handlers,
      'categories:list': () =>
        SAMPLE_CATEGORIES.map((category) => ({ ...category })),
      'rules:list': () => SAMPLE_RULES.map((rule) => ({ ...rule })),
    },
  });
}

// A Fake bridge that answers app:info with VERSION, settings:read with these
// User settings, settings:write by storing nothing and resolving, and
// accounts:list, categories:list and rules:list with the samples.
function answerVersionAnd(settings: UserSettings): FakeBridge {
  return answerSamplesAnd({
    'app:info': () => ({ version: VERSION }),
    'settings:read': () => settings,
    'settings:write': () => undefined,
  });
}

// The requests the App sent on this Channel so far.
function requestsOn(channel: string): { channel: string; request: unknown }[] {
  return (bridge?.requests ?? []).filter(
    (request) => request.channel === channel,
  );
}

// The requests the App sent on app:info so far.
function appInfoRequests(): { channel: string; request: unknown }[] {
  return requestsOn('app:info');
}

// Mounts the reference Page of the running story.
let showReferencePage: () => void = () => {
  // Replaced once the story's ReferencePage has mounted.
};

// The Page as it should look, inside the App's own providers. They read through
// the Bridge at mount, and stories count the App's own requests exactly, so it
// renders nothing until expectShows asks for it.
function ReferencePage({ page }: { page: PageId }) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    showReferencePage = () => {
      setShown(true);
    };
  }, []);
  return shown ? (
    <AppProviders today={TODAY}>{PAGES[page]}</AppProviders>
  ) : null;
}

// The App on TODAY and beside it, never shown, what it should show on this
// Page: the Sidebar with this link marked, this version (none when
// undefined) and no uncategorised rows, the Page itself, and the Splash.
function renderApp(page: PageId, version: string | undefined) {
  return (
    <>
      <div data-testid="app">
        <App today={TODAY} />
      </div>
      <div hidden data-testid="reference-sidebar">
        <Sidebar
          active={page}
          version={version}
          uncategorised={0}
          onNavigate={noop}
          onToggleCompact={noop}
        />
      </div>
      <div hidden data-testid="reference-page">
        <ReferencePage page={page} />
      </div>
      <div hidden data-testid="reference-splash">
        <LoadingOverlay open variant="splash" />
      </div>
    </>
  );
}

function theApp(canvasElement: HTMLElement): HTMLElement {
  return within(canvasElement).getByTestId('app');
}

function theNav(canvasElement: HTMLElement): HTMLElement {
  return within(theApp(canvasElement)).getByRole('navigation', {
    name: NAV_NAME,
  });
}

function theMain(canvasElement: HTMLElement): HTMLElement {
  return within(theApp(canvasElement)).getByRole('main');
}

function theLink(canvasElement: HTMLElement, page: PageId): HTMLElement {
  return within(theNav(canvasElement)).getByRole('button', {
    name: TITLES[page],
  });
}

// Two elements are the same markup, apart from their ids and the order of
// their attributes: React adds an attribute that changes after mount, such as
// a link's aria-current, after the others.
function sameMarkup(actual: Element, expected: Element): boolean {
  return cloneWithoutIds(actual).isEqualNode(cloneWithoutIds(expected));
}

// The reference's child nodes are among the column's, equal and in order, next
// to each other. A reference without child nodes holds no Page, so it fails.
function holdsInRow(column: Element, reference: Element): boolean {
  const wanted = [...reference.childNodes];
  const shown = [...column.childNodes];
  return (
    wanted.length > 0 &&
    shown.some((_, start) =>
      wanted.every((node, offset) =>
        node.isEqualNode(shown[start + offset] ?? null),
      ),
    )
  );
}

function querySplash(canvasElement: HTMLElement): HTMLElement | null {
  return within(theApp(canvasElement)).queryByRole('status', {
    name: SPLASH_NAME,
  });
}

// Waits for the Splash to go, letting the real timer run (A9): it waits up to
// SPLASH_WAIT, and resolves once the App shows no Splash.
async function waitForSplashToGo(canvasElement: HTMLElement): Promise<void> {
  await waitFor(
    async () => {
      await expect(querySplash(canvasElement), 'the Splash gone').toBeNull();
    },
    { timeout: SPLASH_WAIT },
  );
}

// Before a story acts: the App opens on the Splash, which goes once the real
// timer has run.
async function waitOutSplash(canvasElement: HTMLElement): Promise<void> {
  await expect(
    querySplash(canvasElement),
    'the App opens on the Splash',
  ).not.toBeNull();
  await waitForSplashToGo(canvasElement);
}

// The App shows this Page and nothing else in its main column, and its
// Sidebar marks this link and no other, with no "To do" group and with this
// version line (none when undefined). With a version, it first waits for the
// version line, which comes once app:info has answered.
async function expectShows(
  canvasElement: HTMLElement,
  page: PageId,
  version: string | undefined,
): Promise<void> {
  if (version !== undefined) {
    await waitFor(async () => {
      await expect(
        within(theNav(canvasElement)).queryByText(`Version ${version}`),
        'the version line in the Sidebar',
      ).not.toBeNull();
    });
  }
  const title = TITLES[page];
  const main = theMain(canvasElement);
  const headings = within(main).getAllByRole('heading', { level: 1 });
  await expect(
    headings.map((heading) => heading.textContent),
    'one Page heading',
  ).toEqual([title]);
  const reference = within(canvasElement).getByTestId('reference-page');
  showReferencePage();
  // The Page sits in the one content column AppShell puts in the main column.
  const column = main.firstElementChild;
  // The reference has its own reads to wait for.
  await waitFor(async () => {
    await expect(
      column !== null && holdsInRow(column, reference),
      `the ${title} Page in the main column`,
    ).toBe(true);
  });

  const nav = theNav(canvasElement);
  await expect(theLink(canvasElement, page), 'the link marked').toHaveAttribute(
    'aria-current',
    'page',
  );
  const marked = within(nav)
    .getAllByRole('button')
    .filter((button) => button.hasAttribute('aria-current'))
    .map((button) => button.textContent);
  await expect(marked, 'no other link marked').toEqual([title]);
  await expect(within(nav).queryByText(TO_DO), 'no "To do" group').toBeNull();
  const sidebar =
    within(canvasElement).getByTestId('reference-sidebar').firstElementChild;
  await expect(
    sidebar !== null && sameMarkup(nav, sidebar),
    version === undefined
      ? 'the Sidebar for this Page, without uncategorised rows or a version'
      : 'the Sidebar for this Page, without uncategorised rows, with the version',
  ).toBe(true);
}

// A click on this Page's Sidebar link shows the Page and marks the link; the
// version line stays.
function navigateTo(page: PageId): Story {
  return {
    render: () => renderApp(page, VERSION),
    play: async ({ canvasElement }) => {
      await waitOutSplash(canvasElement);
      await userEvent.click(theLink(canvasElement, page));
      await expectShows(canvasElement, page, VERSION);
      await expect(
        appInfoRequests(),
        'app:info read once at mount, not again on navigation',
      ).toHaveLength(1);
    },
  };
}

const meta = {
  title: 'App/App',
  component: App,
  parameters: { layout: 'fullscreen' },
  beforeEach: async () => {
    bridge = answerVersionAnd({});
    await setViewport(PREVIEW.width, PREVIEW.height);
  },
  args: { today: TODAY },
  argTypes: { today: { control: false } },
  render: () => renderApp('dashboard', VERSION),
} satisfies Meta<typeof App>;

export default meta;

type Story = StoryObj<typeof meta>;

// The App opens on the Dashboard of Today: its heading and the subtitle with
// 26 Oct 2026, the Dashboard link marked, no "To do" group, the version line.
export const Dashboard: Story = {
  play: async ({ canvasElement }) => {
    await expect(ONLY_TODAY).toBe(true);
    await expect(TODAY_IS_REQUIRED).toBe(true);
    await expect(TODAY_IS_A_DATE).toBe(true);
    await expect(ROUTE_IS_A_PAGE_AND_AN_ACCOUNT).toBe(true);

    await waitOutSplash(canvasElement);
    await expectShows(canvasElement, 'dashboard', VERSION);
    const subtitle = within(theMain(canvasElement)).getByText(
      DASHBOARD_SUBTITLE,
    );
    await expect(subtitle).toBeVisible();
    await expect(subtitle.textContent, 'the subtitle exactly').toBe(
      DASHBOARD_SUBTITLE,
    );
  },
};

// When the running story last rendered the App: before its mount, so before
// the Splash timer starts.
let renderedAt = 0;

// True when the element on top at the centre of the window is the given one
// or lies inside it.
function isOnTopAtCentre(element: Element): boolean {
  const top = document.elementFromPoint(
    window.innerWidth / 2,
    window.innerHeight / 2,
  );
  return top !== null && element.contains(top);
}

// The timers the running story saw started with the Splash's duration, and
// when the callback of the first of them ran (undefined until it has).
let splashTimersStarted = 0;
let splashTimerRanAt: number | undefined;

// Records the timers started with SPLASH_MS on window.setTimeout from now on,
// calling through to the real one; the returned cleanup restores it. Installed
// before the App mounts, so the App's own timer is seen.
function recordSplashTimers(): () => void {
  splashTimersStarted = 0;
  splashTimerRanAt = undefined;
  const realSetTimeout = window.setTimeout.bind(window);
  const spy = spyOn(window, 'setTimeout').mockImplementation(((
    handler: TimerHandler,
    timeout?: number,
    ...args: unknown[]
  ) => {
    if (timeout !== SPLASH_MS || typeof handler !== 'function') {
      return realSetTimeout(handler, timeout, ...args);
    }
    splashTimersStarted += 1;
    return realSetTimeout(() => {
      splashTimerRanAt ??= performance.now();
      Reflect.apply(handler, window, args);
    }, timeout);
  }) as typeof window.setTimeout);
  return () => {
    spy.mockRestore();
  };
}

// Two animation frames: a render React scheduled at the time has painted.
async function waitTwoFrames(): Promise<void> {
  for (let frame = 0; frame < 2; frame += 1) {
    await new Promise((resolve) => {
      requestAnimationFrame(resolve);
    });
  }
}

// The App opens on the Splash: the LoadingOverlay's splash without a title, a
// status named "Opening your accounts…" with the wordmark, over the whole
// window. Once the real 1,6 s timer has run it is gone, and the Dashboard is
// shown. The App starts exactly one timer of 1,6 s, and the Splash is gone
// within two animation frames of its callback, as settings:read answers at
// once and only the timer holds the Splash.
export const SplashAtStart: Story = {
  beforeEach: () => recordSplashTimers(),
  render: () => {
    renderedAt = performance.now();
    return renderApp('dashboard', VERSION);
  },
  play: async ({ canvasElement }) => {
    const splash = within(theApp(canvasElement)).getByRole('status', {
      name: SPLASH_NAME,
    });
    await expect(splash, 'the Splash').toBeVisible();
    await expect(
      within(splash).getByText(WORDMARK),
      'the wordmark on the Splash',
    ).toBeVisible();
    await expect(
      within(splash).getByText(SPLASH_NAME),
      'the title on the Splash',
    ).toBeVisible();
    const reference =
      within(canvasElement).getByTestId('reference-splash').firstElementChild;
    await expect(
      reference !== null && sameMarkup(splash, reference),
      'the LoadingOverlay as the Splash, without a title',
    ).toBe(true);
    await expect(isOnTopAtCentre(splash), 'the Splash over the window').toBe(
      true,
    );

    await waitFor(
      async () => {
        await expect(
          splashTimerRanAt,
          'the callback of the 1,6 s timer has run',
        ).not.toBeUndefined();
      },
      { timeout: SPLASH_WAIT },
    );
    await expect(
      splashTimersStarted,
      'the App started exactly one 1,6 s timer',
    ).toBe(1);
    await waitTwoFrames();
    await expect(
      querySplash(canvasElement),
      'the Splash gone within two frames of the timer',
    ).toBeNull();
    await waitForSplashToGo(canvasElement);
    await expect(
      performance.now() - renderedAt,
      'the Splash stays for the whole 1,6 s timer',
    ).toBeGreaterThanOrEqual(SPLASH_MS);

    await expectShows(canvasElement, 'dashboard', VERSION);
    const heading = within(theMain(canvasElement)).getByRole('heading', {
      level: 1,
      name: TITLES.dashboard,
    });
    await expect(heading, 'the Dashboard heading').toBeVisible();
  },
};

export const NavigateToAccounts: Story = navigateTo('accounts');

export const NavigateToImport: Story = navigateTo('import');

export const NavigateToCompare: Story = navigateTo('compare');

export const NavigateToCategories: Story = navigateTo('categories');

export const NavigateToSettings: Story = navigateTo('settings');

// From another Page, the Dashboard link brings the Dashboard back.
export const NavigateBackToDashboard: Story = {
  play: async ({ canvasElement }) => {
    await waitOutSplash(canvasElement);
    await userEvent.click(theLink(canvasElement, 'accounts'));
    await expect(
      within(theMain(canvasElement)).getByRole('heading', {
        level: 1,
        name: TITLES.accounts,
      }),
      'on the Accounts Page first',
    ).toBeVisible();
    await userEvent.click(theLink(canvasElement, 'dashboard'));
    await expectShows(canvasElement, 'dashboard', VERSION);
    await expect(
      within(theMain(canvasElement)).getByText(DASHBOARD_SUBTITLE),
    ).toBeVisible();
    await expect(
      appInfoRequests(),
      'app:info read once at mount, not again on navigation',
    ).toHaveLength(1);
  },
};

// The Accounts Page shows the stored accounts' cards in creation order, then
// the New account tile. The App reads accounts:list once, when the shell
// mounts, with no request value, already on the Dashboard, and not again
// when the Accounts Page comes back.
export const AccountsPageShowsCards: Story = {
  play: async ({ canvasElement }) => {
    await waitOutSplash(canvasElement);
    await waitFor(async () => {
      await expect(
        requestsOn('accounts:list'),
        'one read of accounts:list at mount, with no request value',
      ).toEqual([{ channel: 'accounts:list', request: undefined }]);
    });

    const expectCards = async (): Promise<void> => {
      const main = theMain(canvasElement);
      const tile = await within(main).findByRole('button', {
        name: /^New account/,
      });
      const names = SAMPLE_ACCOUNTS.map((account) =>
        within(main).getByText(account.name),
      );
      const shown = [...names, tile];
      for (let index = 1; index < shown.length; index += 1) {
        const before = shown[index - 1];
        const after = shown[index];
        await expect(
          before !== undefined &&
            after !== undefined &&
            (before.compareDocumentPosition(after) &
              Node.DOCUMENT_POSITION_FOLLOWING) !==
              0,
          `item ${String(index)} after the one before`,
        ).toBe(true);
      }
    };

    await userEvent.click(theLink(canvasElement, 'accounts'));
    await expectCards();
    await userEvent.click(theLink(canvasElement, 'dashboard'));
    await userEvent.click(theLink(canvasElement, 'accounts'));
    await expectCards();
    await expect(
      requestsOn('accounts:list'),
      'accounts:list not read again on navigation',
    ).toHaveLength(1);
  },
};

// The Fake bridge of a story that chooses a file: the samples, VERSION, no User
// settings, and the Import's Channels answered by these handlers.
function answerImportWith(handlers: FakeBridgeHandlers): FakeBridge {
  return answerSamplesAnd({
    'app:info': () => ({ version: VERSION }),
    'settings:read': () => ({}),
    'settings:write': () => undefined,
    ...handlers,
  });
}

// Goes to the Import Page and waits for its wizard: one tile per sample
// account, in order. The tiles are the only buttons that can be pressed.
async function openImport(canvasElement: HTMLElement): Promise<void> {
  await userEvent.click(theLink(canvasElement, 'import'));
  await waitFor(async () => {
    const tiles = within(theMain(canvasElement))
      .queryAllByRole('button')
      .filter((button) => button.hasAttribute('aria-pressed'));
    await expect(
      tiles.map((tile) => readTexts(tile)[0]),
      'one tile per account, in order',
    ).toEqual(SAMPLE_ACCOUNTS.map((account) => account.name));
  });
}

// Chooses the sample file through the wizard's one file input, which no role
// finds because it is hidden.
async function chooseSampleFile(canvasElement: HTMLElement): Promise<void> {
  const [input, ...others] =
    theMain(canvasElement).querySelectorAll<HTMLInputElement>(
      'input[type="file"]',
    );
  if (input === undefined || others.length > 0) {
    throw new Error('not one file input');
  }
  await userEvent.upload(input, createSampleFile());
}

// The Import Page shows the wizard with the stored accounts in order. They come
// from the App's one read of accounts:list, at mount: neither the wizard nor
// coming back to it reads them again.
export const ImportPageShowsWizard: Story = {
  play: async ({ canvasElement }) => {
    await waitOutSplash(canvasElement);
    await openImport(canvasElement);
    await userEvent.click(theLink(canvasElement, 'dashboard'));
    await openImport(canvasElement);
    await expect(
      requestsOn('accounts:list'),
      'accounts:list read once, with no request value',
    ).toEqual([{ channel: 'accounts:list', request: undefined }]);
  },
};

// The wizard's state ends when the user leaves the Page: the file chosen before
// is gone on coming back.
export const ImportPageForgetsFile: Story = {
  beforeEach: () => {
    bridge = answerImportWith(answerImport());
  },
  play: async ({ canvasElement }) => {
    const fileName = createSampleFile().name;
    await waitOutSplash(canvasElement);
    await openImport(canvasElement);
    await chooseSampleFile(canvasElement);
    await expect(
      await within(theMain(canvasElement)).findByText(fileName),
      'the file chosen',
    ).toBeVisible();

    await userEvent.click(theLink(canvasElement, 'dashboard'));
    await openImport(canvasElement);

    await expect(
      within(theMain(canvasElement)).queryByText(fileName),
      'the file gone',
    ).toBeNull();
  },
};

// The Categories Page shows the stored categories' rows in order and, in the
// second column, the stored rules' rows in order. The App reads
// categories:list and rules:list once each, when the shell mounts, with no
// request value, already on the Dashboard, and not again when the Categories
// Page comes back.
export const CategoriesPageShowsList: Story = {
  play: async ({ canvasElement }) => {
    await waitOutSplash(canvasElement);
    for (const channel of ['categories:list', 'rules:list']) {
      await waitFor(async () => {
        await expect(
          requestsOn(channel),
          `one read of ${channel} at mount, with no request value`,
        ).toEqual([{ channel, request: undefined }]);
      });
    }

    // The table with this column, which only that one has.
    const findTableWith = async (column: string): Promise<HTMLElement> => {
      const heading = await within(theMain(canvasElement)).findByRole(
        'columnheader',
        { name: column },
      );
      const table = heading.closest('table');
      if (table === null) {
        throw new Error(`no table with the column ${column}`);
      }
      return table;
    };

    const expectRows = async (): Promise<void> => {
      const categories = await findTableWith('Kind');
      const [, ...rows] = within(categories).getAllByRole('row');
      await expect(
        rows.map((row) => row.firstElementChild?.textContent),
        'one row per category, in order',
      ).toEqual(SAMPLE_CATEGORIES.map((category) => category.name));

      const rules = await findTableWith('Pattern');
      const [, ...ruleRows] = within(rules).getAllByRole('row');
      await expect(
        ruleRows.map((row) => {
          const pattern = row.children[1];
          return pattern === undefined ? undefined : readTexts(pattern)[0];
        }),
        'one row per rule, in order',
      ).toEqual(SAMPLE_RULES.map((rule) => rule.pattern));
      await expect(
        rules.getBoundingClientRect().left,
        'the rules beside the categories',
      ).toBeGreaterThan(categories.getBoundingClientRect().right);
    };

    await userEvent.click(theLink(canvasElement, 'categories'));
    await expectRows();
    await userEvent.click(theLink(canvasElement, 'dashboard'));
    await userEvent.click(theLink(canvasElement, 'categories'));
    await expectRows();
    for (const channel of ['categories:list', 'rules:list']) {
      await expect(
        requestsOn(channel),
        `${channel} not read again on navigation`,
      ).toHaveLength(1);
    }
  },
};

// The App reads the App version through the Bridge once, at mount, and shows
// it as the version line under the logo: "Version 9.8.7".
export const VersionUnderTheLogo: Story = {
  play: async ({ canvasElement }) => {
    await waitOutSplash(canvasElement);
    await expectShows(canvasElement, 'dashboard', VERSION);
    const nav = theNav(canvasElement);
    const line = within(nav).getByText(VERSION_LINE);
    await expect(line).toBeVisible();
    await expect(line.textContent, 'the version line exactly').toBe(
      VERSION_LINE,
    );
    const logo = within(nav).getByLabelText(LOGO_NAME);
    await expect(
      line.getBoundingClientRect().top,
      'the version line under the logo',
    ).toBeGreaterThanOrEqual(logo.getBoundingClientRect().bottom);
    await expect(
      appInfoRequests(),
      'one read of app:info, with no request value',
    ).toEqual([{ channel: 'app:info', request: undefined }]);
  },
};

// SnackbarHost's accessible name.
const NOTIFICATIONS = 'Notifications';

// The shell renders the app-wide snackbar stack once (ticket 14): exactly one
// region named "Notifications", the SnackbarHost with no items, and no
// snackbar in it.
export const NotificationsRegion: Story = {
  render: () => (
    <>
      {renderApp('dashboard', VERSION)}
      <div hidden data-testid="reference-notifications">
        <SnackbarHost items={[]} onDismiss={noop} />
      </div>
    </>
  ),
  play: async ({ canvasElement }) => {
    await waitOutSplash(canvasElement);
    await expectShows(canvasElement, 'dashboard', VERSION);

    const regions = within(theApp(canvasElement)).queryAllByRole('region', {
      name: NOTIFICATIONS,
    });
    await expect(regions.length, 'one Notifications region').toBe(1);
    const [region] = regions;
    const reference = within(canvasElement).getByTestId(
      'reference-notifications',
    ).firstElementChild;
    await expect(
      region !== undefined &&
        reference !== null &&
        sameMarkup(region, reference),
      'the SnackbarHost with no items',
    ).toBe(true);
    await expect(region?.textContent, 'no snackbar').toBe('');
  },
};

// Rejections nobody handled while the running story was open.
const unhandledRejections: unknown[] = [];

// Records every rejection nobody handled from now on; the returned cleanup
// stops it.
function recordUnhandledRejections(): () => void {
  unhandledRejections.length = 0;
  const record = (event: PromiseRejectionEvent): void => {
    unhandledRejections.push(event.reason);
  };
  window.addEventListener('unhandledrejection', record);
  return () => {
    window.removeEventListener('unhandledrejection', record);
  };
}

// Lets the rejected read settle: two tasks, after which a rejection nobody
// handled has been reported and any update React made has rendered.
async function settle(): Promise<void> {
  for (let task = 0; task < 2; task += 1) {
    await new Promise((resolve) => {
      setTimeout(resolve, 0);
    });
  }
}

// Keeps the preview of the running story back until the story lets it fail or
// answer.
let failure: Hold = holdAnswer();

// The user leaves the Import Page while a preview is still on its way, and it
// then fails: the Dashboard shows no error of an import that has ended.
export const ImportFailsAfterLeaving: Story = {
  beforeEach: () => {
    failure = holdAnswer();
    bridge = answerImportWith({
      'import:preview': async () => {
        await failure.released;
        throw new Error('the held preview fails');
      },
    });
    return recordUnhandledRejections();
  },
  play: async ({ canvasElement }) => {
    await waitOutSplash(canvasElement);
    await openImport(canvasElement);
    await chooseSampleFile(canvasElement);
    await waitFor(async () => {
      await expect(
        requestsOn('import:preview').length,
        'the preview asked for',
      ).toBe(1);
    });
    await userEvent.click(theLink(canvasElement, 'dashboard'));
    await expect(
      within(theMain(canvasElement)).getByRole('heading', {
        level: 1,
        name: TITLES.dashboard,
      }),
      'on the Dashboard',
    ).toBeVisible();

    failure.release();
    // The failure or answer has reached the App, and an error it shows has
    // rendered.
    await settle();
    await waitTwoFrames();

    await expect(
      readTexts(findNotifications(canvasElement)),
      'no error on the Dashboard',
    ).toEqual([]);
    await expect(unhandledRejections, 'the failure handled').toEqual([]);
  },
};

// The same, but the preview then answers null, as main does for a file that is
// no CSV.
export const ImportAnswersNullAfterLeaving: Story = {
  ...ImportFailsAfterLeaving,
  beforeEach: () => {
    failure = holdAnswer();
    bridge = answerImportWith({
      'import:preview': async () => {
        await failure.released;
        return null;
      },
    });
    return recordUnhandledRejections();
  },
};

// A rejecting app:info leaves the version out: the Sidebar has no version
// line, the App shows no error, and the rejection is handled.
export const VersionUnreadable: Story = {
  beforeEach: () => {
    bridge = answerSamplesAnd({
      'app:info': () => {
        throw new Error('app:info failed');
      },
      'settings:read': () => ({}),
    });
    return recordUnhandledRejections();
  },
  render: () => renderApp('dashboard', undefined),
  play: async ({ canvasElement }) => {
    await waitOutSplash(canvasElement);
    await waitFor(async () => {
      await expect(
        appInfoRequests(),
        'the App reads app:info at mount',
      ).toHaveLength(1);
    });
    await settle();

    await expectShows(canvasElement, 'dashboard', undefined);
    const nav = theNav(canvasElement);
    await expect(
      within(nav).queryByText(/^Version/),
      'no version line',
    ).toBeNull();
    await expect(
      within(theApp(canvasElement)).queryByRole('alert'),
      'no error shown',
    ).toBeNull();
    await expect(unhandledRejections, 'the rejection is handled').toEqual([]);
  },
};

// The stored User settings (ticket 22): the App reads settings:read at mount
// and opens on the stored Route and Sidebar choice.

// An invented stored Route: the Import Page, no account.
const STORED_ROUTE: Route = { page: 'import', accountId: '' };

// The Sidebar's two forms, as AppShell.dc.html gives them: the 64 px Rail,
// whose toggle expands, and the 208 px expanded Sidebar, whose toggle
// collapses. The form follows a 1200 px window unless a choice is stored.
const RAIL_WIDTH = 64;
const SIDEBAR_WIDTH = 208;
const EXPAND = 'Expand sidebar';
const COLLAPSE = 'Collapse sidebar';
// An invented window narrower than 1200 px.
const NARROW = { width: 960, height: 900 };

// How long a story looks for the stored Page under the Splash: well inside
// the 1,6 s timer, so the Splash is still over it.
const UNDER_SPLASH_WAIT = 1000;
// A moment past the 1,6 s timer, when a Splash that waited on the timer alone
// would have gone.
const PAST_SPLASH_MS = SPLASH_MS + 600;

// The Sidebar is in this form: its toggle names the other form, and it is
// the form's width. It waits out the width's move after a resize.
async function expectForm(
  canvasElement: HTMLElement,
  compact: boolean,
): Promise<void> {
  const form = compact ? 'the Rail' : 'expanded';
  await waitFor(async () => {
    const nav = theNav(canvasElement);
    await expect(
      within(nav).queryByRole('button', { name: compact ? EXPAND : COLLAPSE }),
      `${form}: the toggle`,
    ).not.toBeNull();
    await expect(
      nav.getBoundingClientRect().width,
      `${form}: width`,
    ).toBeCloseTo(compact ? RAIL_WIDTH : SIDEBAR_WIDTH, 1);
  });
}

// A stored Route opens its Page: already under the Splash, and once the
// Splash has gone with its Sidebar link marked. The App reads settings:read
// once, with no request value.
export const StoredRoute: Story = {
  beforeEach: () => {
    bridge = answerVersionAnd({ route: STORED_ROUTE });
  },
  render: () => renderApp(STORED_ROUTE.page, VERSION),
  play: async ({ canvasElement }) => {
    await expect(
      querySplash(canvasElement),
      'the App opens on the Splash',
    ).not.toBeNull();
    await waitFor(
      async () => {
        await expect(
          within(theApp(canvasElement)).queryByRole('heading', {
            level: 1,
            name: TITLES.import,
          }),
          'the stored Page under the Splash',
        ).not.toBeNull();
      },
      { timeout: UNDER_SPLASH_WAIT },
    );
    await expect(
      querySplash(canvasElement),
      'the Splash still over the stored Page',
    ).not.toBeNull();

    await waitForSplashToGo(canvasElement);
    await expectShows(canvasElement, STORED_ROUTE.page, VERSION);
    await expect(
      requestsOn('settings:read'),
      'one read of settings:read, with no request value',
    ).toEqual([{ channel: 'settings:read', request: undefined }]);
  },
};

// A stored Rail holds on a wide window, where the automatic form is
// expanded.
export const StoredRailOnWide: Story = {
  beforeEach: () => {
    bridge = answerVersionAnd({ sidebarCompact: true });
  },
  play: async ({ canvasElement }) => {
    await waitOutSplash(canvasElement);
    await expectForm(canvasElement, true);
    await expect(
      within(theMain(canvasElement)).getByRole('heading', {
        level: 1,
        name: TITLES.dashboard,
      }),
      'the Dashboard, as no Route is stored',
    ).toBeVisible();
  },
};

// A stored expanded Sidebar holds on a narrow window, where the automatic
// form is the Rail.
export const StoredExpandedOnNarrow: Story = {
  beforeEach: async () => {
    bridge = answerVersionAnd({ sidebarCompact: false });
    await setViewport(NARROW.width, NARROW.height);
  },
  play: async ({ canvasElement }) => {
    await waitOutSplash(canvasElement);
    await expectForm(canvasElement, false);
    await expect(
      within(theMain(canvasElement)).getByRole('heading', {
        level: 1,
        name: TITLES.dashboard,
      }),
      'the Dashboard, as no Route is stored',
    ).toBeVisible();
  },
};

// Settles the pending settings:read of the running story with these User
// settings.
let answerSettings: (settings: UserSettings) => void = () => {
  // Replaced by the story that keeps settings:read pending.
};

// While settings:read is pending the Splash stays past its 1,6 s timer, over
// the whole window, and nothing renders behind it: no Sidebar, no Page. The
// App asked for app:info and settings:read at once, at mount. Once the read
// settles the Splash goes and the stored Page shows.
export const SplashWhileSettingsPending: Story = {
  beforeEach: () => {
    bridge = answerSamplesAnd({
      'app:info': () => ({ version: VERSION }),
      'settings:read': () =>
        new Promise<UserSettings>((resolve) => {
          answerSettings = resolve;
        }),
    });
  },
  render: () => {
    renderedAt = performance.now();
    return renderApp(STORED_ROUTE.page, VERSION);
  },
  play: async ({ canvasElement }) => {
    await new Promise((resolve) => {
      setTimeout(resolve, PAST_SPLASH_MS - (performance.now() - renderedAt));
    });
    const splash = querySplash(canvasElement);
    await expect(splash, 'the Splash past its 1,6 s timer').not.toBeNull();
    await expect(splash, 'the Splash shown').toBeVisible();
    await expect(
      splash !== null && isOnTopAtCentre(splash),
      'the Splash over the window',
    ).toBe(true);
    const app = within(theApp(canvasElement));
    await expect(
      app.queryByRole('navigation'),
      'no Sidebar behind the Splash',
    ).toBeNull();
    await expect(
      app.queryByRole('main'),
      'no Page behind the Splash',
    ).toBeNull();
    await expect(
      app.queryAllByRole('heading'),
      'no Page heading behind the Splash',
    ).toEqual([]);
    const channels = (bridge?.requests ?? [])
      .map((request) => ({ ...request }))
      .sort((a, b) => a.channel.localeCompare(b.channel));
    await expect(
      channels,
      'app:info and settings:read at once, each with no request value',
    ).toEqual([
      { channel: 'app:info', request: undefined },
      { channel: 'settings:read', request: undefined },
    ]);

    answerSettings({ route: STORED_ROUTE });
    await waitForSplashToGo(canvasElement);
    await expectShows(canvasElement, STORED_ROUTE.page, VERSION);
  },
};

// A rejecting settings:read leaves the defaults: the Dashboard and the
// automatic form, expanded on a wide window and the Rail on a narrow one,
// with no error shown and the rejection handled.
export const SettingsUnreadable: Story = {
  beforeEach: () => {
    bridge = answerSamplesAnd({
      'app:info': () => ({ version: VERSION }),
      'settings:read': () => {
        throw new Error('settings:read failed');
      },
    });
    return recordUnhandledRejections();
  },
  play: async ({ canvasElement }) => {
    await waitOutSplash(canvasElement);
    await waitFor(async () => {
      await expect(
        requestsOn('settings:read'),
        'the App reads settings:read at mount',
      ).toHaveLength(1);
    });
    await settle();

    await expectShows(canvasElement, 'dashboard', VERSION);
    await expectForm(canvasElement, false);
    await setViewport(NARROW.width, NARROW.height);
    await expectForm(canvasElement, true);
    await expect(
      within(theApp(canvasElement)).queryByRole('alert'),
      'no error shown',
    ).toBeNull();
    await expect(unhandledRejections, 'the rejection is handled').toEqual([]);
  },
};

// The App keeps the Route and the Sidebar choice (ticket 23): navigating
// writes exactly { route } through settings:write, the toggle exactly
// { sidebarCompact }; a failed write is ignored.

// The requests the App sent on settings:write so far, in order.
function writtenSettings(): unknown[] {
  return requestsOn('settings:write').map(({ request }) => request);
}

// Waits until the App has sent exactly these settings:write requests, each
// with exactly these keys.
async function expectWritten(
  expected: UserSettings[],
  message: string,
): Promise<void> {
  await waitFor(async () => {
    await expect(writtenSettings(), message).toStrictEqual(expected);
  });
}

function theToggle(canvasElement: HTMLElement, name: string): HTMLElement {
  return within(theNav(canvasElement)).getByRole('button', { name });
}

// A click on a Sidebar link writes exactly { route } with the new Route; the
// App writes nothing at mount.
export const NavigateWritesRoute: Story = {
  play: async ({ canvasElement }) => {
    await waitOutSplash(canvasElement);
    await expectShows(canvasElement, 'dashboard', VERSION);
    await expect(writtenSettings(), 'nothing written at mount').toEqual([]);

    await userEvent.click(theLink(canvasElement, 'import'));
    await expectWritten(
      [{ route: { page: 'import', accountId: '' } }],
      'the Import Route written, and nothing else',
    );

    await userEvent.click(theLink(canvasElement, 'accounts'));
    await expectWritten(
      [
        { route: { page: 'import', accountId: '' } },
        { route: { page: 'accounts', accountId: '' } },
      ],
      'each navigation writes its own Route',
    );
  },
};

// The buttons that lead from a chosen file to the Dashboard, in order.
const FROM_FILE_TO_DASHBOARD = [
  'Preview',
  'Summary',
  'Import 20 rows',
  'Go to dashboard',
];

// From the done card of a stored import the user goes on to the Dashboard, as
// by its Sidebar link: it shows, its link is marked, and its Route is written.
export const DoneCardToDashboard: Story = {
  beforeEach: () => {
    bridge = answerImportWith(answerImport());
  },
  play: async ({ canvasElement }) => {
    await waitOutSplash(canvasElement);
    await openImport(canvasElement);
    await chooseSampleFile(canvasElement);
    for (const name of FROM_FILE_TO_DASHBOARD) {
      const button = await within(theMain(canvasElement)).findByRole('button', {
        name,
      });
      await waitFor(async () => {
        await expect(button, name).toBeEnabled();
      });
      await userEvent.click(button);
    }

    await expectShows(canvasElement, 'dashboard', VERSION);
    await expectWritten(
      [
        { route: { page: 'import', accountId: '' } },
        { route: { page: 'dashboard', accountId: '' } },
      ],
      'the Import Route, then the Dashboard Route',
    );
  },
};

// A press of the toggle writes exactly { sidebarCompact } with the form it
// chose: the Rail from the expanded Sidebar on a wide window, then expanded
// again.
export const ToggleWritesSidebarChoice: Story = {
  play: async ({ canvasElement }) => {
    await waitOutSplash(canvasElement);
    await expectForm(canvasElement, false);
    await expect(writtenSettings(), 'nothing written at mount').toEqual([]);

    await userEvent.click(theToggle(canvasElement, COLLAPSE));
    await expectForm(canvasElement, true);
    await expectWritten(
      [{ sidebarCompact: true }],
      'the Rail written as the Sidebar choice, and nothing else',
    );

    await userEvent.click(theToggle(canvasElement, EXPAND));
    await expectForm(canvasElement, false);
    await expectWritten(
      [{ sidebarCompact: true }, { sidebarCompact: false }],
      'the expanded Sidebar written as the next Sidebar choice',
    );
  },
};

// A rejecting settings:write is ignored: the Page and the Sidebar's form
// follow the clicks as they would after a stored write, the Splash stays
// gone, no error shows and the rejection is handled.
export const WriteFails: Story = {
  beforeEach: () => {
    bridge = answerSamplesAnd({
      'app:info': () => ({ version: VERSION }),
      'settings:read': () => ({}),
      'settings:write': () => {
        throw new Error('settings:write failed');
      },
    });
    return recordUnhandledRejections();
  },
  render: () => renderApp('import', VERSION),
  play: async ({ canvasElement }) => {
    await waitOutSplash(canvasElement);

    await userEvent.click(theLink(canvasElement, 'import'));
    await userEvent.click(theToggle(canvasElement, COLLAPSE));
    await waitFor(async () => {
      await expect(
        requestsOn('settings:write'),
        'the Route and the Rail written',
      ).toHaveLength(2);
    });
    await settle();
    await expectForm(canvasElement, true);
    await expect(
      within(theMain(canvasElement)).getByRole('heading', {
        level: 1,
        name: TITLES.import,
      }),
      'still on the Import Page after the failed writes',
    ).toBeVisible();

    await userEvent.click(theToggle(canvasElement, EXPAND));
    await waitFor(async () => {
      await expect(
        requestsOn('settings:write'),
        'the expanded Sidebar written',
      ).toHaveLength(3);
    });
    await settle();
    await expectForm(canvasElement, false);
    await expectShows(canvasElement, 'import', VERSION);
    await expect(querySplash(canvasElement), 'no Splash again').toBeNull();
    await expect(
      within(theApp(canvasElement)).queryByRole('alert'),
      'no error shown',
    ).toBeNull();
    await expect(unhandledRejections, 'the rejections are handled').toEqual([]);
  },
};

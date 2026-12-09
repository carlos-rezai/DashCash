import type { ComponentProps, ReactNode } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import type { PageId, Route } from '@dashcash/contract';
import { TodayProvider } from '../../hooks/useToday/useToday.ts';
import { Sidebar } from '../../layouts/Sidebar/Sidebar.tsx';
import { AccountsPage } from '../../pages/AccountsPage/AccountsPage.tsx';
import { CategoriesPage } from '../../pages/CategoriesPage/CategoriesPage.tsx';
import { ComparePage } from '../../pages/ComparePage/ComparePage.tsx';
import { DashboardPage } from '../../pages/DashboardPage/DashboardPage.tsx';
import { ImportPage } from '../../pages/ImportPage/ImportPage.tsx';
import { SettingsPage } from '../../pages/SettingsPage/SettingsPage.tsx';
import { UncategorisedPage } from '../../pages/UncategorisedPage/UncategorisedPage.tsx';
import {
  installFakeBridge,
  type FakeBridge,
} from '../../test-support/fakeBridge/fakeBridge.ts';
import { setViewport } from '../../test-support/setViewport/setViewport.ts';
import { stripIds } from '../../test-support/stripIds/stripIds.ts';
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
  import: <ImportPage />,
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
  // A reference Sidebar is never clicked.
}

// The Fake bridge of the running story: the meta installs one that answers
// app:info with VERSION before every story; a story may replace it.
let bridge: FakeBridge | undefined;

function answerVersion(): FakeBridge {
  return installFakeBridge({ 'app:info': () => ({ version: VERSION }) });
}

// The requests the App sent on app:info so far.
function appInfoRequests(): { channel: string; request: unknown }[] {
  return (bridge?.requests ?? []).filter(
    (request) => request.channel === 'app:info',
  );
}

// The App on TODAY and beside it, never shown, what it should show on this
// Page: the Sidebar with this link marked, this version (none when
// undefined) and no uncategorised rows, and the Page itself.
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
        <TodayProvider today={TODAY}>{PAGES[page]}</TodayProvider>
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
  const parse = (element: Element): DocumentFragment => {
    const template = document.createElement('template');
    template.innerHTML = stripIds(element.outerHTML);
    return template.content;
  };
  return parse(actual).isEqualNode(parse(expected));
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
  await expect(
    main.innerHTML.includes(reference.innerHTML),
    `the ${title} Page in the main column`,
  ).toBe(true);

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
    bridge = answerVersion();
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

export const NavigateToAccounts: Story = navigateTo('accounts');

export const NavigateToImport: Story = navigateTo('import');

export const NavigateToCompare: Story = navigateTo('compare');

export const NavigateToCategories: Story = navigateTo('categories');

export const NavigateToSettings: Story = navigateTo('settings');

// From another Page, the Dashboard link brings the Dashboard back.
export const NavigateBackToDashboard: Story = {
  play: async ({ canvasElement }) => {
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

// The App reads the App version through the Bridge once, at mount, and shows
// it as the version line under the logo: "Version 9.8.7".
export const VersionUnderTheLogo: Story = {
  play: async ({ canvasElement }) => {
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

// Rejections nobody handled while the running story was open.
const unhandledRejections: unknown[] = [];

// Lets the rejected read settle: two tasks, after which a rejection nobody
// handled has been reported and any update React made has rendered.
async function settle(): Promise<void> {
  for (let task = 0; task < 2; task += 1) {
    await new Promise((resolve) => {
      setTimeout(resolve, 0);
    });
  }
}

// A rejecting app:info leaves the version out: the Sidebar has no version
// line, the App shows no error, and the rejection is handled.
export const VersionUnreadable: Story = {
  beforeEach: () => {
    bridge = installFakeBridge({
      'app:info': () => {
        throw new Error('app:info failed');
      },
    });
    unhandledRejections.length = 0;
    const record = (event: PromiseRejectionEvent): void => {
      unhandledRejections.push(event.reason);
    };
    window.addEventListener('unhandledrejection', record);
    return () => {
      window.removeEventListener('unhandledrejection', record);
    };
  },
  render: () => renderApp('dashboard', undefined),
  play: async ({ canvasElement }) => {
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

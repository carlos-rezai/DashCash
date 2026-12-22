import type { ComponentProps } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import {
  AccountList,
  AccountsProvider,
} from '../../features/accounts/index.ts';
import { TodayProvider } from '../../hooks/useToday/useToday.ts';
import { PageLayout } from '../../layouts/PageLayout/PageLayout.tsx';
import {
  installFakeAccounts,
  SAMPLE_ACCOUNTS,
} from '../../test-support/fakeAccounts/fakeAccounts.ts';
import { AccountsPage } from './AccountsPage.tsx';

// AccountsPage.dc.html's title and subtitle, verbatim.
const TITLE = 'Accounts';
const SUBTITLE =
  'Each account has a balance today, a type that decides its projection, and an optional monthly goal.';

// AccountList's New account tile.
const TILE_NAME = /^New account/;

// Today in every Story: 26 Oct 2026, local midnight.
const TODAY = new Date(2026, 9, 26);

// The page still takes no props (Q21). Typecheck fails when one is added.
type AccountsPageProps = ComponentProps<typeof AccountsPage>;
const TAKES_NO_PROPS: [keyof AccountsPageProps] extends [never] ? true : false =
  true;

function noop(): void {
  // The reference list is never clicked.
}

// A copy of what the element holds, without its ids and the `url(#…)`
// references to them: useId makes an id unique to each render, so two renders
// of the same markup differ in them alone. The wrapper is the element's
// contents' place, so the element's own attributes do not count.
function withoutIds(element: Element): HTMLElement {
  const copy = document.createElement('div');
  for (const child of element.childNodes) {
    copy.append(child.cloneNode(true));
  }
  for (const node of copy.querySelectorAll('*')) {
    node.removeAttribute('id');
    for (const attribute of node.attributes) {
      attribute.value = attribute.value.replace(/url\(#[^)]*\)/g, '');
    }
  }
  return copy;
}

// The page, and beside it, never shown, the PageLayout it should render: the
// title, the subtitle and the AccountList, all under the accounts' provider
// and Today.
function renderPage() {
  return (
    <TodayProvider today={TODAY}>
      <AccountsProvider>
        <div data-testid="page">
          <AccountsPage />
        </div>
        <div hidden data-testid="reference-page">
          <PageLayout title={TITLE} subtitle={SUBTITLE}>
            <AccountList onOpenAccount={noop} />
          </PageLayout>
        </div>
      </AccountsProvider>
    </TodayProvider>
  );
}

const meta = {
  title: 'Pages/AccountsPage',
  component: AccountsPage,
  render: renderPage,
  beforeEach: () => {
    installFakeAccounts(SAMPLE_ACCOUNTS);
  },
} satisfies Meta<typeof AccountsPage>;

export default meta;

type Story = StoryObj<typeof meta>;

// The Accounts page: the heading, the subtitle, then the list with the five
// sample accounts and the New account tile.
export const Accounts: Story = {
  play: async ({ canvasElement }) => {
    await expect(TAKES_NO_PROPS).toBe(true);

    const page = within(canvasElement).getByTestId('page');
    const heading = within(page).getByRole('heading', {
      level: 1,
      name: TITLE,
    });
    await expect(heading).toBeVisible();
    const subtitle = within(page).getByText(SUBTITLE);
    await expect(subtitle).toBeVisible();
    await expect(subtitle.textContent, 'the subtitle exactly').toBe(SUBTITLE);

    // The list under the subtitle: every card in creation order, the tile
    // last.
    const tile = await within(page).findByRole('button', { name: TILE_NAME });
    const shown = [
      subtitle,
      ...SAMPLE_ACCOUNTS.map((account) => within(page).getByText(account.name)),
      tile,
    ];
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
    const first = shown[1];
    await expect(
      first !== undefined &&
        first.getBoundingClientRect().top >=
          subtitle.getBoundingClientRect().bottom,
      'the list below the subtitle',
    ).toBe(true);

    const reference = within(canvasElement).getByTestId('reference-page');
    await expect(
      withoutIds(page).isEqualNode(withoutIds(reference)),
      'PageLayout with the title, the subtitle and the AccountList',
    ).toBe(true);
  },
};

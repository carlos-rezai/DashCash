import type { ComponentProps } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { PageLayout } from '../../layouts/PageLayout/PageLayout.tsx';
import { AccountsPage } from './AccountsPage.tsx';

// AccountsPage.dc.html's title and subtitle, verbatim.
const TITLE = 'Accounts';
const SUBTITLE =
  'Each account has a balance today, a type that decides its projection, and an optional monthly goal.';

// The page takes no props in 08. Typecheck fails when one is added.
type AccountsPageProps = ComponentProps<typeof AccountsPage>;
const TAKES_NO_PROPS: [keyof AccountsPageProps] extends [never] ? true : false =
  true;

// The page, and beside it, never shown, the PageLayout it should render: the
// title, the subtitle and nothing else.
function renderPage() {
  return (
    <>
      <div data-testid="page">
        <AccountsPage />
      </div>
      <div hidden data-testid="reference-page">
        <PageLayout title={TITLE} subtitle={SUBTITLE}>
          {null}
        </PageLayout>
      </div>
    </>
  );
}

const meta = {
  title: 'Pages/AccountsPage',
  component: AccountsPage,
  render: renderPage,
} satisfies Meta<typeof AccountsPage>;

export default meta;

type Story = StoryObj<typeof meta>;

// The Accounts list, empty: the heading, the subtitle, and nothing else yet.
export const Accounts: Story = {
  play: async ({ canvasElement }) => {
    await expect(TAKES_NO_PROPS).toBe(true);

    const page = within(canvasElement).getByTestId('page');
    await expect(
      within(page).getByRole('heading', { level: 1, name: TITLE }),
    ).toBeVisible();
    const subtitle = within(page).getByText(SUBTITLE);
    await expect(subtitle).toBeVisible();
    await expect(subtitle.textContent, 'the subtitle exactly').toBe(SUBTITLE);

    const reference = within(canvasElement).getByTestId('reference-page');
    await expect(
      page.innerHTML === reference.innerHTML,
      'PageLayout with the title and the subtitle, and nothing else',
    ).toBe(true);
  },
};

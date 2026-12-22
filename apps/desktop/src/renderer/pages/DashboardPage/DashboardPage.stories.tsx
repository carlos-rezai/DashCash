import type { ComponentProps } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { TodayProvider } from '../../hooks/useToday/useToday.ts';
import { PageLayout } from '../../layouts/PageLayout/PageLayout.tsx';
import { copyContents } from '../../test-support/copyContents/copyContents.ts';
import { DashboardPage } from './DashboardPage.tsx';

// Today in Stories: 26 Oct 2026 at local midnight.
const TODAY = new Date(2026, 9, 26);

// Dashboard.dc.html's title and subtitle, with the day of TODAY.
const TITLE = 'Dashboard';
const SUBTITLE =
  'Today · 26 Oct 2026 · balances include imported transactions only';

// The page takes no props in 08. Typecheck fails when one is added.
type DashboardPageProps = ComponentProps<typeof DashboardPage>;
const TAKES_NO_PROPS: [keyof DashboardPageProps] extends [never]
  ? true
  : false = true;

// The page inside a TodayProvider fixed at TODAY, and beside it, never shown,
// the PageLayout it should render: the title, the subtitle and nothing else.
function renderPage() {
  return (
    <>
      <TodayProvider today={TODAY}>
        <div data-testid="page">
          <DashboardPage />
        </div>
      </TodayProvider>
      <div hidden data-testid="reference-page">
        <PageLayout title={TITLE} subtitle={SUBTITLE}>
          {null}
        </PageLayout>
      </div>
    </>
  );
}

function thePage(canvasElement: HTMLElement): HTMLElement {
  return within(canvasElement).getByTestId('page');
}

const meta = {
  title: 'Pages/DashboardPage',
  component: DashboardPage,
  render: renderPage,
} satisfies Meta<typeof DashboardPage>;

export default meta;

type Story = StoryObj<typeof meta>;

// The Dashboard on Today: the heading, the subtitle with the day, and nothing
// else yet.
export const Dashboard: Story = {
  play: async ({ canvasElement }) => {
    await expect(TAKES_NO_PROPS).toBe(true);

    const page = thePage(canvasElement);
    await expect(
      within(page).getByRole('heading', { level: 1, name: TITLE }),
    ).toBeVisible();
    const subtitle = within(page).getByText(SUBTITLE);
    await expect(subtitle).toBeVisible();
    await expect(subtitle.textContent, 'the subtitle exactly').toBe(SUBTITLE);

    const reference = within(canvasElement).getByTestId('reference-page');
    await expect(
      copyContents(page).isEqualNode(copyContents(reference)),
      'PageLayout with the title and the subtitle, and nothing else',
    ).toBe(true);
  },
};

// Another day, differing from TODAY in day, month and year.
const OTHER_DAY = new Date(2025, 8, 3);
const OTHER_DAY_SUBTITLE =
  'Today · 3 Sep 2025 · balances include imported transactions only';

// The subtitle's day comes from Today: the page inside a TodayProvider fixed at
// another day shows that day.
export const DashboardOnAnotherDay: Story = {
  render: () => (
    <TodayProvider today={OTHER_DAY}>
      <div data-testid="page">
        <DashboardPage />
      </div>
    </TodayProvider>
  ),
  play: async ({ canvasElement }) => {
    const page = thePage(canvasElement);
    const subtitle = within(page).getByText(OTHER_DAY_SUBTITLE);
    await expect(subtitle).toBeVisible();
    await expect(subtitle.textContent, 'the subtitle exactly').toBe(
      OTHER_DAY_SUBTITLE,
    );
  },
};

import type { ComponentProps } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { PageLayout } from '../../layouts/PageLayout/PageLayout.tsx';
import { copyContents } from '../../test-support/copyContents/copyContents.ts';
import { SettingsPage } from './SettingsPage.tsx';

// SettingsPage.dc.html's title and subtitle, verbatim.
const TITLE = 'Settings';
const SUBTITLE = 'Reminders, updates, bank profiles and your local data.';

// The page takes no props in 08. Typecheck fails when one is added.
type SettingsPageProps = ComponentProps<typeof SettingsPage>;
const TAKES_NO_PROPS: [keyof SettingsPageProps] extends [never] ? true : false =
  true;

// The page, and beside it, never shown, the PageLayout it should render: the
// title, the subtitle and nothing else.
function renderPage() {
  return (
    <>
      <div data-testid="page">
        <SettingsPage />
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
  title: 'Pages/SettingsPage',
  component: SettingsPage,
  render: renderPage,
} satisfies Meta<typeof SettingsPage>;

export default meta;

type Story = StoryObj<typeof meta>;

// The Settings page, empty: the heading, the subtitle, and nothing else yet.
export const Settings: Story = {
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
      copyContents(page).isEqualNode(copyContents(reference)),
      'PageLayout with the title and the subtitle, and nothing else',
    ).toBe(true);
  },
};

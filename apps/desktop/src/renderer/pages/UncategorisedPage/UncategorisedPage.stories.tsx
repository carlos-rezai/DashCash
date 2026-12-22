import type { ComponentProps } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { PageLayout } from '../../layouts/PageLayout/PageLayout.tsx';
import { copyContents } from '../../test-support/copyContents/copyContents.ts';
import { UncategorisedPage } from './UncategorisedPage.tsx';

// UncategorisedPage.dc.html's title and subtitle, verbatim.
const TITLE = 'Uncategorised';
const SUBTITLE =
  'Rows saved without a category during import, across all accounts.';

// The page takes no props in 08. Typecheck fails when one is added.
type UncategorisedPageProps = ComponentProps<typeof UncategorisedPage>;
const TAKES_NO_PROPS: [keyof UncategorisedPageProps] extends [never]
  ? true
  : false = true;

// The page, and beside it, never shown, the PageLayout it should render: the
// title, the subtitle and nothing else.
function renderPage() {
  return (
    <>
      <div data-testid="page">
        <UncategorisedPage />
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
  title: 'Pages/UncategorisedPage',
  component: UncategorisedPage,
  render: renderPage,
} satisfies Meta<typeof UncategorisedPage>;

export default meta;

type Story = StoryObj<typeof meta>;

// The Uncategorised page, empty: the heading, the subtitle, and nothing else
// yet.
export const Uncategorised: Story = {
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

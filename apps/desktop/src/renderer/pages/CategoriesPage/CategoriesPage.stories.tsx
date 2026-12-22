import type { ComponentProps } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { PageLayout } from '../../layouts/PageLayout/PageLayout.tsx';
import { copyContents } from '../../test-support/copyContents/copyContents.ts';
import { CategoriesPage } from './CategoriesPage.tsx';

// CategoriesPage.dc.html's title and subtitle, verbatim.
const TITLE = 'Categories';
const SUBTITLE =
  'Categories with colour and usage, and the one rule list that fills them.';

// The page takes no props in 08. Typecheck fails when one is added.
type CategoriesPageProps = ComponentProps<typeof CategoriesPage>;
const TAKES_NO_PROPS: [keyof CategoriesPageProps] extends [never]
  ? true
  : false = true;

// The page, and beside it, never shown, the PageLayout it should render: the
// title, the subtitle and nothing else.
function renderPage() {
  return (
    <>
      <div data-testid="page">
        <CategoriesPage />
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
  title: 'Pages/CategoriesPage',
  component: CategoriesPage,
  render: renderPage,
} satisfies Meta<typeof CategoriesPage>;

export default meta;

type Story = StoryObj<typeof meta>;

// The Categories page, empty: the heading, the subtitle, and nothing else yet.
export const Categories: Story = {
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

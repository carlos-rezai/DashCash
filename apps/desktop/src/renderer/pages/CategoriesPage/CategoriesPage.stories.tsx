import type { ComponentProps } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import {
  CategoriesProvider,
  CategoryList,
} from '../../features/categories/index.ts';
import { PageLayout } from '../../layouts/PageLayout/PageLayout.tsx';
import { cloneWithoutIds } from '../../test-support/cloneWithoutIds/cloneWithoutIds.ts';
import { copyContents } from '../../test-support/copyContents/copyContents.ts';
import {
  installFakeCategories,
  SAMPLE_CATEGORIES,
} from '../../test-support/fakeCategories/fakeCategories.ts';
import { CategoriesPage } from './CategoriesPage.tsx';

// CategoriesPage.dc.html's title and subtitle, verbatim.
const TITLE = 'Categories';
const SUBTITLE =
  'Categories with colour and usage, and the one rule list that fills them.';

// CategoryList's title for the sample categories.
const LIST_TITLE = '17 categories';

// The page still takes no props (Q27). Typecheck fails when one is added.
type CategoriesPageProps = ComponentProps<typeof CategoriesPage>;
const TAKES_NO_PROPS: [keyof CategoriesPageProps] extends [never]
  ? true
  : false = true;

// The page, and beside it, never shown, the PageLayout it should render: the
// title, the subtitle and the CategoryList, both under the categories'
// provider.
function renderPage() {
  return (
    <CategoriesProvider>
      <div data-testid="page">
        <CategoriesPage />
      </div>
      <div hidden data-testid="reference-page">
        <PageLayout title={TITLE} subtitle={SUBTITLE}>
          <CategoryList />
        </PageLayout>
      </div>
    </CategoriesProvider>
  );
}

const meta = {
  title: 'Pages/CategoriesPage',
  component: CategoriesPage,
  render: renderPage,
  beforeEach: () => {
    installFakeCategories(SAMPLE_CATEGORIES);
  },
} satisfies Meta<typeof CategoriesPage>;

export default meta;

type Story = StoryObj<typeof meta>;

// The Categories page: the heading, the subtitle, then the list with the 17
// sample categories.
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

    // The list under the subtitle: its title, then every category in order.
    const listTitle = await within(page).findByText(LIST_TITLE);
    await expect(listTitle).toBeVisible();
    await expect(
      listTitle.getBoundingClientRect().top,
      'the list below the subtitle',
    ).toBeGreaterThanOrEqual(subtitle.getBoundingClientRect().bottom);
    const [, ...rows] = within(page).getAllByRole('row');
    await expect(
      rows.map((row) => row.firstElementChild?.textContent),
      'one row per category, in order',
    ).toEqual(SAMPLE_CATEGORIES.map((category) => category.name));

    // The page and its reference sit in wrappers that differ on purpose, so
    // only their contents compare, without ids.
    const reference = within(canvasElement).getByTestId('reference-page');
    await expect(
      copyContents(cloneWithoutIds(page)).isEqualNode(
        copyContents(cloneWithoutIds(reference)),
      ),
      'PageLayout with the title, the subtitle and the CategoryList',
    ).toBe(true);
  },
};

import type { ComponentProps } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, waitFor, within } from 'storybook/test';
import { AccountsProvider } from '../../features/accounts/index.ts';
import { ImportWizard } from '../../features/import/index.ts';
import { SnackbarsProvider } from '../../hooks/useSnackbars/useSnackbars.tsx';
import { TodayProvider } from '../../hooks/useToday/useToday.ts';
import { PageLayout } from '../../layouts/PageLayout/PageLayout.tsx';
import { copyContents } from '../../test-support/copyContents/copyContents.ts';
import {
  installFakeAccounts,
  SAMPLE_ACCOUNTS,
} from '../../test-support/fakeAccounts/fakeAccounts.ts';
import { readTexts } from '../../test-support/readTexts/readTexts.ts';
import { ImportPage } from './ImportPage.tsx';

// ImportPage.dc.html's title and subtitle, verbatim.
const TITLE = 'Import';
const SUBTITLE =
  'Bring in a bank CSV. Duplicates are skipped, rows without a category never block the import.';

// Today in every Story: 26 Oct 2026, local midnight.
const TODAY = new Date(2026, 9, 26);

// The page still takes no props. Typecheck fails when one is added.
type ImportPageProps = ComponentProps<typeof ImportPage>;
const TAKES_NO_PROPS: [keyof ImportPageProps] extends [never] ? true : false =
  true;

// The page, and beside it, never shown, the PageLayout it should render: the
// title, the subtitle and the ImportWizard, all under the providers it reads.
function renderPage() {
  return (
    <SnackbarsProvider>
      <TodayProvider today={TODAY}>
        <AccountsProvider>
          <div data-testid="page">
            <ImportPage />
          </div>
          <div hidden data-testid="reference-page">
            <PageLayout title={TITLE} subtitle={SUBTITLE}>
              <ImportWizard />
            </PageLayout>
          </div>
        </AccountsProvider>
      </TodayProvider>
    </SnackbarsProvider>
  );
}

const meta = {
  title: 'Pages/ImportPage',
  component: ImportPage,
  render: renderPage,
  beforeEach: () => {
    installFakeAccounts(SAMPLE_ACCOUNTS);
  },
} satisfies Meta<typeof ImportPage>;

export default meta;

type Story = StoryObj<typeof meta>;

// The Import page: the heading, the subtitle, then the wizard with one tile per
// sample account.
export const Import: Story = {
  play: async ({ canvasElement }) => {
    await expect(TAKES_NO_PROPS).toBe(true);

    const page = within(canvasElement).getByTestId('page');
    await expect(
      within(page).getByRole('heading', { level: 1, name: TITLE }),
    ).toBeVisible();
    const subtitle = within(page).getByText(SUBTITLE);
    await expect(subtitle).toBeVisible();
    await expect(subtitle.textContent, 'the subtitle exactly').toBe(SUBTITLE);

    // The tiles are the only buttons that can be pressed.
    const listTiles = (): HTMLElement[] =>
      within(page)
        .queryAllByRole('button')
        .filter((button) => button.hasAttribute('aria-pressed'));
    await waitFor(async () => {
      await expect(
        listTiles().map((tile) => readTexts(tile)[0]),
        'one tile per account, in order',
      ).toEqual(SAMPLE_ACCOUNTS.map((account) => account.name));
    });
    const [first] = listTiles();
    await expect(
      first !== undefined &&
        first.getBoundingClientRect().top >=
          subtitle.getBoundingClientRect().bottom,
      'the wizard below the subtitle',
    ).toBe(true);

    // Ids included: a generated one would differ between the two wizards.
    const reference = within(canvasElement).getByTestId('reference-page');
    await expect(
      copyContents(page).isEqualNode(copyContents(reference)),
      'PageLayout with the title, the subtitle and the ImportWizard',
    ).toBe(true);
  },
};

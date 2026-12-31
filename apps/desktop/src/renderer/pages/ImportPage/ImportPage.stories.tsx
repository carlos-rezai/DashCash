import type { ComponentProps } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, mocked, userEvent, waitFor, within } from 'storybook/test';
import type { PageId } from '@dashcash/contract';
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
import {
  answerImport,
  createSampleFile,
} from '../../test-support/fakeImport/fakeImport.ts';
import { readTexts } from '../../test-support/readTexts/readTexts.ts';
import { ImportPage } from './ImportPage.tsx';

// ImportPage.dc.html's title and subtitle, verbatim.
const TITLE = 'Import';
const SUBTITLE =
  'Bring in a bank CSV. Duplicates are skipped, rows without a category never block the import.';

// Today in every Story: 26 Oct 2026, local midnight.
const TODAY = new Date(2026, 9, 26);

// The buttons that lead through the wizard to the done card, in order, and the
// one pressed on it.
const TO_THE_DONE_CARD = ['Preview', 'Summary', 'Import 20 rows'];
const REVIEW = 'Review uncategorised';

// The ticket's one prop, required, and no other. Typecheck fails at
// ONLY_THE_LISTED_PROPS when a prop is added, optional ones too, and at
// THE_LISTED_PROPS when onNavigate turns optional or changes its type.
type ImportPageProps = ComponentProps<typeof ImportPage>;
type ListedProps = { onNavigate: (page: PageId) => void };
type Exactly<Actual, Expected> = [Actual] extends [Expected]
  ? [Expected] extends [Actual]
    ? true
    : false
  : false;
const ONLY_THE_LISTED_PROPS: Exactly<keyof ImportPageProps, keyof ListedProps> =
  true;
const THE_LISTED_PROPS: Exactly<ImportPageProps, ListedProps> = true;

function noop(): void {
  // The reference wizard is never used.
}

// The page, and beside it, never shown, the PageLayout it should render: the
// title, the subtitle and the ImportWizard, all under the providers it reads.
function renderPage({ onNavigate }: ListedProps) {
  return (
    <SnackbarsProvider>
      <TodayProvider today={TODAY}>
        <AccountsProvider>
          <div data-testid="page">
            <ImportPage onNavigate={onNavigate} />
          </div>
          <div hidden data-testid="reference-page">
            <PageLayout title={TITLE} subtitle={SUBTITLE}>
              <ImportWizard onNavigate={noop} />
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
  args: { onNavigate: fn() },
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
    await expect(ONLY_THE_LISTED_PROPS).toBe(true);
    await expect(THE_LISTED_PROPS).toBe(true);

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

// The Page the wizard reports from its done card reaches the page's own
// onNavigate, once.
export const PageReported: Story = {
  beforeEach: () => {
    installFakeAccounts(SAMPLE_ACCOUNTS, { handlers: answerImport() });
  },
  play: async ({ args, canvasElement }) => {
    const page = within(canvasElement).getByTestId('page');
    // No role finds the file input: it is hidden.
    const input = await waitFor(() => {
      const found = page.querySelector<HTMLInputElement>('input[type="file"]');
      if (found === null) {
        throw new Error('no file input');
      }
      return found;
    });
    await userEvent.upload(input, createSampleFile());
    for (const name of TO_THE_DONE_CARD) {
      const button = await within(page).findByRole('button', { name });
      await waitFor(async () => {
        await expect(button, name).toBeEnabled();
      });
      await userEvent.click(button);
    }

    await userEvent.click(
      await within(page).findByRole('button', { name: REVIEW }),
    );

    await expect(
      mocked(args.onNavigate).mock.calls,
      'the Page, reported once',
    ).toEqual([['uncategorised']]);
  },
};

import type { ComponentProps } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import {
  CategoriesProvider,
  CategoryList,
  RuleList,
} from '../../features/categories/index.ts';
import { SnackbarsProvider } from '../../hooks/useSnackbars/useSnackbars.tsx';
import { PageLayout } from '../../layouts/PageLayout/PageLayout.tsx';
import { cloneWithoutIds } from '../../test-support/cloneWithoutIds/cloneWithoutIds.ts';
import { copyContents } from '../../test-support/copyContents/copyContents.ts';
import type { FakeBridge } from '../../test-support/fakeBridge/fakeBridge.ts';
import {
  installFakeCategories,
  SAMPLE_CATEGORIES,
  SAMPLE_RULES,
} from '../../test-support/fakeCategories/fakeCategories.ts';
import { readComputedColour } from '../../test-support/readComputedColour/readComputedColour.ts';
import { readTexts } from '../../test-support/readTexts/readTexts.ts';
import { setViewport } from '../../test-support/setViewport/setViewport.ts';
import { theme } from '../../tokens/index.ts';
import { CategoriesPage } from './CategoriesPage.tsx';

// CategoriesPage.dc.html's title and subtitle, verbatim.
const TITLE = 'Categories';
const SUBTITLE =
  'Categories with colour and usage, and the one rule list that fills them.';

// The two lists' titles for the samples.
const CATEGORIES_TITLE = '17 categories';
const RULES_TITLE = '13 rules · one list';

// A column header only the one table has.
const CATEGORIES_COLUMN = 'Kind';
const RULES_COLUMN = 'Pattern';

// CategoriesPage.dc.html's grid: the least width of a column, and --space-6
// between columns and between rows.
const COLUMN_MIN_TOKEN = '520px';
const GAP = 20.4;
// Below a card's table: its lg padding, 20.4 px, and its 1 px border.
const CARD_INSET = 21.4;

const WIDE = 1160;
// Tall enough that the page never scrolls while its columns are measured.
const TALL = 2400;
// Grid widths with two columns: just over the least width that holds them,
// 2 x 520 + 20.4 = 1060.4 px, and one that would hold a third column.
const TWO_COLUMN_WIDTHS = [1062, 1700];
// Grid widths with one column: a column's least width, and just under the least
// width of two.
const ONE_COLUMN_WIDTHS = [520, 1059];

// The rename: Groceries, which two rules fill, under an invented name in a
// Category colour the samples leave free.
const GROCERIES = 'Groceries';
const GROCERIES_ID = 'groceries';
const NEW_NAME = 'Invented Food';
const FREE_COLOUR = 'Colour 18';
const FREE_COLOUR_SHOWN = '#2bc4cf';
const RENAME = 'Rename';
const RENAME_TITLE = 'Rename category';
const NAME_LABEL = 'Name';
const SAVE = 'Save';

// The page still takes no props (Q27). Typecheck fails when one is added.
type CategoriesPageProps = ComponentProps<typeof CategoriesPage>;
const TAKES_NO_PROPS: [keyof CategoriesPageProps] extends [never]
  ? true
  : false = true;

// The Fake bridge of the running story.
let bridge: FakeBridge | undefined;

// The page, and beside it, never shown, what it should hold: the PageLayout
// with the title and the subtitle, the CategoryList and the RuleList, all under
// the categories' provider.
function renderPage() {
  return (
    <SnackbarsProvider>
      <CategoriesProvider>
        <div data-testid="page">
          <CategoriesPage />
        </div>
        <div hidden data-testid="reference-page">
          <PageLayout title={TITLE} subtitle={SUBTITLE}>
            {null}
          </PageLayout>
        </div>
        <div hidden data-testid="reference-lists">
          <div>
            <CategoryList />
          </div>
          <div>
            <RuleList />
          </div>
        </div>
      </CategoriesProvider>
    </SnackbarsProvider>
  );
}

function thePage(canvasElement: HTMLElement): HTMLElement {
  return within(canvasElement).getByTestId('page');
}

function box(element: Element): DOMRect {
  return element.getBoundingClientRect();
}

// The page's table with this column, once its list has been read.
async function findTableWith(
  canvasElement: HTMLElement,
  column: string,
): Promise<HTMLElement> {
  const heading = await within(thePage(canvasElement)).findByRole(
    'columnheader',
    { name: column },
  );
  const table = heading.closest('table');
  if (table === null) {
    throw new Error(`no table with the column ${column}`);
  }
  return table;
}

function bodyRowsOf(table: HTMLElement): HTMLElement[] {
  const [, ...rows] = within(table).getAllByRole('row');
  return rows;
}

type Column = { table: HTMLElement; card: Element };

// The grid, the innermost element that holds both tables, and its two columns,
// each with its table and the card around it.
async function findGrid(canvasElement: HTMLElement): Promise<{
  grid: Element;
  categories: Column;
  rules: Column;
}> {
  const categories = await findTableWith(canvasElement, CATEGORIES_COLUMN);
  const rules = await findTableWith(canvasElement, RULES_COLUMN);
  const grid = [...thePage(canvasElement).querySelectorAll('*')]
    .filter((element) => element.contains(categories))
    .filter((element) => element.contains(rules))
    .at(-1);
  const categoriesCard = categories.parentElement;
  const rulesCard = rules.parentElement;
  if (grid === undefined || categoriesCard === null || rulesCard === null) {
    throw new Error('no grid with two cards');
  }
  return {
    grid,
    categories: { table: categories, card: categoriesCard },
    rules: { table: rules, card: rulesCard },
  };
}

// Two animation frames: a render React scheduled at the time has painted.
async function waitTwoFrames(): Promise<void> {
  for (let frame = 0; frame < 2; frame += 1) {
    await new Promise((resolve) => {
      requestAnimationFrame(resolve);
    });
  }
}

// Sizes the window so the grid is this wide: the window first at the width,
// then wider by whatever the canvas keeps beside the grid.
async function sizeGridTo(grid: Element, width: number): Promise<void> {
  await setViewport(width, TALL);
  const beside = Math.round(window.innerWidth - box(grid).width);
  if (beside !== 0) {
    await setViewport(width + beside, TALL);
  }
  await waitTwoFrames();
  await expect(
    box(grid).width,
    `the grid ${String(width)} px wide`,
  ).toBeCloseTo(width, 1);
}

// The card ends where its own content does, however high the other one is.
async function expectOwnHeight(
  { table, card }: Column,
  name: string,
): Promise<void> {
  await expect(
    box(card).bottom - box(table).bottom,
    `${name}: the card ends below its table`,
  ).toBeCloseTo(CARD_INSET, 1);
}

// The Category column of a rule's row: the category's name and swatch colour.
function readCategory(row: HTMLElement): { name: string; colour: string } {
  const cell = within(row).getAllByRole('cell')[3];
  const swatch = cell?.querySelector('[aria-hidden="true"]');
  if (cell === undefined || !swatch) {
    throw new Error('no category with a swatch');
  }
  return {
    name: cell.textContent,
    colour: getComputedStyle(swatch).backgroundColor,
  };
}

// How many requests the Fake bridge recorded on this Channel.
function countRequests(channel: string): number {
  return (bridge?.requests ?? []).filter(
    (request) => request.channel === channel,
  ).length;
}

const meta = {
  title: 'Pages/CategoriesPage',
  component: CategoriesPage,
  render: renderPage,
  beforeEach: async () => {
    bridge = installFakeCategories(SAMPLE_CATEGORIES, { rules: SAMPLE_RULES });
    await setViewport(WIDE, TALL);
  },
} satisfies Meta<typeof CategoriesPage>;

export default meta;

type Story = StoryObj<typeof meta>;

// The Categories page: the heading, the subtitle, then the list with the 17
// sample categories and the one with the 13 sample rules.
export const Categories: Story = {
  play: async ({ canvasElement }) => {
    await expect(TAKES_NO_PROPS).toBe(true);

    const page = thePage(canvasElement);
    await expect(
      within(page).getByRole('heading', { level: 1, name: TITLE }),
    ).toBeVisible();
    const subtitle = within(page).getByText(SUBTITLE);
    await expect(subtitle).toBeVisible();
    await expect(subtitle.textContent, 'the subtitle exactly').toBe(SUBTITLE);

    // The lists under the subtitle: each title, then every row in order.
    const { grid, categories, rules } = await findGrid(canvasElement);
    await expect(within(page).getByText(CATEGORIES_TITLE)).toBeVisible();
    await expect(within(page).getByText(RULES_TITLE)).toBeVisible();
    await expect(
      box(grid).top,
      'the lists below the subtitle',
    ).toBeGreaterThanOrEqual(box(subtitle).bottom);
    await expect(
      bodyRowsOf(categories.table).map(
        (row) => row.firstElementChild?.textContent,
      ),
      'one row per category, in order',
    ).toEqual(SAMPLE_CATEGORIES.map((category) => category.name));
    await expect(
      bodyRowsOf(rules.table).map((row) => {
        const pattern = row.children[1];
        return pattern === undefined ? undefined : readTexts(pattern)[0];
      }),
      'one row per rule, in order',
    ).toEqual(SAMPLE_RULES.map((rule) => rule.pattern));

    // The page's grid has no reference, so the frame compares without it and
    // the grid's two items by their contents, all without ids.
    const frame = cloneWithoutIds(page);
    const gridCopy = frame.firstElementChild?.lastElementChild;
    await expect(
      gridCopy?.isEqualNode(cloneWithoutIds(grid)),
      'the grid last in the PageLayout',
    ).toBe(true);
    gridCopy?.remove();
    const reference = within(canvasElement).getByTestId('reference-page');
    await expect(
      copyContents(frame).isEqualNode(copyContents(cloneWithoutIds(reference))),
      'PageLayout with the title and the subtitle',
    ).toBe(true);
    const lists = within(canvasElement).getByTestId('reference-lists');
    await expect(grid.children, 'two lists').toHaveLength(2);
    for (const [index, name] of ['CategoryList', 'RuleList'].entries()) {
      const item = grid.children[index];
      const list = lists.children[index];
      await expect(
        item !== undefined &&
          list !== undefined &&
          copyContents(cloneWithoutIds(item)).isEqualNode(
            copyContents(cloneWithoutIds(list)),
          ),
        `the ${name}, item ${String(index)}`,
      ).toBe(true);
    }
  },
};

// Wide: CategoryList and RuleList in two columns that share the width alike,
// also where a third would fit, 20.4 px (--space-6) between them. Both cards
// start at the grid's top and each keeps its own height. The Token holds 520 px
// exactly.
export const TwoColumns: Story = {
  play: async ({ canvasElement }) => {
    const { grid, categories, rules } = await findGrid(canvasElement);
    await expect(theme.size.categoriesPageColumnMin, 'the Token').toBe(
      COLUMN_MIN_TOKEN,
    );
    for (const width of TWO_COLUMN_WIDTHS) {
      await sizeGridTo(grid, width);
      const at = `at ${String(width)} px`;
      const column = (width - GAP) / 2;
      const left = box(categories.card);
      const right = box(rules.card);
      await expect(left.width, `CategoryList's width ${at}`).toBeCloseTo(
        column,
        1,
      );
      await expect(right.width, `RuleList's width ${at}`).toBeCloseTo(
        column,
        1,
      );
      await expect(left.left, `CategoryList at the left ${at}`).toBeCloseTo(
        box(grid).left,
        1,
      );
      await expect(right.left - left.right, `the gap ${at}`).toBeCloseTo(
        GAP,
        1,
      );
      await expect(left.top, `CategoryList at the top ${at}`).toBeCloseTo(
        box(grid).top,
        1,
      );
      await expect(right.top, `RuleList at the top ${at}`).toBeCloseTo(
        box(grid).top,
        1,
      );
      await expectOwnHeight(categories, `CategoryList ${at}`);
      await expectOwnHeight(rules, `RuleList ${at}`);
    }
  },
};

// Narrow: RuleList below CategoryList, 20.4 px (--space-6) between them, both
// as wide as the grid.
export const OneColumn: Story = {
  play: async ({ canvasElement }) => {
    const { grid, categories, rules } = await findGrid(canvasElement);
    for (const width of ONE_COLUMN_WIDTHS) {
      await sizeGridTo(grid, width);
      const at = `at ${String(width)} px`;
      const above = box(categories.card);
      const below = box(rules.card);
      await expect(above.width, `CategoryList's width ${at}`).toBeCloseTo(
        width,
        1,
      );
      await expect(below.width, `RuleList's width ${at}`).toBeCloseTo(width, 1);
      await expect(below.left, `one left edge ${at}`).toBeCloseTo(
        above.left,
        1,
      );
      await expect(below.top - above.bottom, `the gap ${at}`).toBeCloseTo(
        GAP,
        1,
      );
    }
  },
};

// Groceries renamed and recoloured in CategoryList: the rows of its rules show
// the new name and swatch, every other rule's row is as it was, and the rules
// are not read again.
export const RenamingACategory: Story = {
  play: async ({ canvasElement }) => {
    const { categories, rules } = await findGrid(canvasElement);
    const before = bodyRowsOf(rules.table).map(readCategory);
    const row = bodyRowsOf(categories.table).find(
      (each) => each.firstElementChild?.textContent === GROCERIES,
    );
    if (row === undefined) {
      throw new Error(`no row ${GROCERIES}`);
    }

    await userEvent.click(within(row).getByRole('button', { name: RENAME }));
    const form = await within(canvasElement).findByRole('dialog', {
      name: RENAME_TITLE,
    });
    const name = within(form).getByLabelText(NAME_LABEL);
    await userEvent.clear(name);
    await userEvent.type(name, NEW_NAME);
    await userEvent.click(
      within(form).getByRole('button', { name: FREE_COLOUR }),
    );
    await userEvent.click(within(form).getByRole('button', { name: SAVE }));

    const renamed = {
      name: NEW_NAME,
      colour: readComputedColour(FREE_COLOUR_SHOWN),
    };
    await waitFor(async () => {
      await expect(
        bodyRowsOf(rules.table).map(readCategory),
        "the new name and colour in the rows of Groceries' rules alone",
      ).toEqual(
        SAMPLE_RULES.map((rule, index) =>
          rule.categoryId === GROCERIES_ID ? renamed : before[index],
        ),
      );
    });
    await expect(countRequests('rules:list'), 'the rules read once').toBe(1);
  },
};

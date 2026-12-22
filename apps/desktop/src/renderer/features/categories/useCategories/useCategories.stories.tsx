import type { Category } from '@dashcash/contract';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import type { FakeBridge } from '../../../test-support/fakeBridge/fakeBridge.ts';
import { installFakeCategories } from '../../../test-support/fakeCategories/fakeCategories.ts';
import { CategoriesProvider, useCategories } from './useCategories.tsx';

// The proof of the categories provider: a small consumer inside the provider
// shows the status and the categories' names, over the fake categories
// helper. The provider reads categories:list once at mount: loading until
// that read settles, then ready with the list, or failed when it rejects.

// Invented categories, in an order no sort would give.
const CATEGORIES: Category[] = [
  {
    id: 'c103',
    name: 'Invented Books',
    colour: 21,
    kind: 'variable',
    builtIn: false,
    transactionCount: 7,
    ruleCount: 2,
  },
  {
    id: 'c101',
    name: 'Invented Wages',
    colour: 5,
    kind: 'income',
    builtIn: false,
    transactionCount: 12,
    ruleCount: 0,
  },
  {
    id: 'c102',
    name: 'Invented Coins',
    colour: 33,
    kind: 'fixed',
    builtIn: true,
    transactionCount: 3,
    ruleCount: 1,
  },
];

// The names of CATEGORIES, written out again, in their order.
const EXPECTED_NAMES = ['Invented Books', 'Invented Wages', 'Invented Coins'];

const LIST_NAME = 'Categories';

// How long a story gives the page to answer before it checks that nothing
// more happened.
const SETTLE_MS = 50;

// The Fake bridge the story installed before the provider mounted.
let bridge: FakeBridge;

function pause(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

// A small consumer: the status, then the categories' names in a list.
function CategoriesReader() {
  const { status, categories } = useCategories();
  return (
    <div>
      <p>{`Status: ${status}`}</p>
      <ul aria-label={LIST_NAME}>
        {categories.map((category) => (
          <li key={category.id}>{category.name}</li>
        ))}
      </ul>
    </div>
  );
}

// The names the consumer lists, in order.
function listedNames(canvasElement: HTMLElement): (string | null)[] {
  const list = within(canvasElement).getByRole('list', { name: LIST_NAME });
  return within(list)
    .queryAllByRole('listitem')
    .map((item) => item.textContent);
}

const meta = {
  title: 'Features/useCategories',
  render: () => (
    <CategoriesProvider>
      <CategoriesReader />
    </CategoriesProvider>
  ),
  beforeEach: () => {
    bridge = installFakeCategories(CATEGORIES);
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

// While categories:list is pending the provider stays loading, with no
// categories.
export const Loading: Story = {
  beforeEach: () => {
    bridge = installFakeCategories(CATEGORIES, {
      pending: ['categories:list'],
    });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText('Status: loading')).toBeVisible();

    await pause(SETTLE_MS);

    await expect(canvas.getByText('Status: loading')).toBeVisible();
    await expect(listedNames(canvasElement)).toEqual([]);
  },
};

// Once categories:list answers, the provider is ready with the categories in
// the order the Bridge gave them.
export const Ready: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText('Status: ready')).toBeVisible();

    await expect(listedNames(canvasElement)).toEqual(EXPECTED_NAMES);
  },
};

// A rejecting categories:list leaves the provider failed, with no categories.
export const Failed: Story = {
  beforeEach: () => {
    bridge = installFakeCategories(CATEGORIES, {
      failing: ['categories:list'],
    });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText('Status: failed')).toBeVisible();

    await expect(listedNames(canvasElement)).toEqual([]);
  },
};

// The provider reads categories:list once at mount, with no request value,
// and not again once it is ready.
export const OneReadAtMount: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText('Status: ready')).toBeVisible();

    await pause(SETTLE_MS);

    await expect(bridge.requests).toEqual([
      { channel: 'categories:list', request: undefined },
    ]);
  },
};

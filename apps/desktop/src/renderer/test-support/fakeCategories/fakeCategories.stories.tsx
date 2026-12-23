import type {
  AppInfo,
  Category,
  CategoryDraft,
  DashCashBridge,
} from '@dashcash/contract';
import { CATEGORY_COLOURS } from '@dashcash/domain/categories/categoryColours/categoryColours';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import {
  ALL_COLOURS_TAKEN,
  installFakeCategories,
  SAMPLE_CATEGORIES,
} from './fakeCategories.ts';

// The proof of the fake categories helper: it renders nothing, and its Play
// functions install it and send requests through window.dashcash, as the
// Renderer does.

// Invented categories, in an order no sort would give. Each call writes them
// out afresh, so a change to one list cannot hide from the comparison with
// another.
function inventedCategories(): Category[] {
  return [
    {
      id: 'story-b',
      name: 'Invented Books',
      colour: 21,
      kind: 'variable',
      builtIn: false,
      transactionCount: 7,
      ruleCount: 2,
    },
    {
      id: 'story-c',
      name: 'Invented Wages',
      colour: 5,
      kind: 'income',
      builtIn: false,
      transactionCount: 12,
      ruleCount: 0,
    },
    {
      id: 'story-a',
      name: 'Invented Coins',
      colour: 33,
      kind: 'fixed',
      builtIn: true,
      transactionCount: 3,
      ruleCount: 1,
    },
  ];
}

// Invented categories:create requests, and the Categories they become:
// store.js's ids c101, c102, not built in, both counts 0.
const GARDEN_DRAFT: CategoryDraft = {
  name: 'Invented Garden',
  colour: 28,
  kind: 'fixed',
};

const BONUS_DRAFT: CategoryDraft = {
  name: 'Invented Bonus',
  colour: 40,
  kind: 'income',
};

const CREATED_GARDEN: Category = {
  id: 'c101',
  name: 'Invented Garden',
  colour: 28,
  kind: 'fixed',
  builtIn: false,
  transactionCount: 0,
  ruleCount: 0,
};

const CREATED_BONUS: Category = {
  id: 'c102',
  name: 'Invented Bonus',
  colour: 40,
  kind: 'income',
  builtIn: false,
  transactionCount: 0,
  ruleCount: 0,
};

// store.js's 17 categories: id, name, colour, kind, transactions, rules.
const SAMPLE_TABLE: [
  string,
  string,
  Category['colour'],
  Category['kind'],
  number,
  number,
][] = [
  ['groceries', 'Groceries', 1, 'variable', 214, 2],
  ['dining', 'Dining out', 2, 'variable', 61, 1],
  ['shopping', 'Shopping', 3, 'variable', 88, 1],
  ['leisure', 'Leisure', 4, 'variable', 47, 0],
  ['pets', 'Pets', 5, 'variable', 39, 1],
  ['transport', 'Transport', 6, 'variable', 72, 2],
  ['hobbies', 'Hobbies', 7, 'variable', 18, 1],
  ['health', 'Health', 8, 'variable', 26, 0],
  ['gifts', 'Gifts', 9, 'variable', 14, 0],
  ['cash', 'Cash', 10, 'variable', 21, 1],
  ['rent', 'Rent', 11, 'fixed', 34, 0],
  ['utilities', 'Utilities', 12, 'fixed', 34, 1],
  ['phone', 'Phone & internet', 13, 'fixed', 34, 1],
  ['insurance', 'Insurance', 14, 'fixed', 34, 1],
  ['subscriptions', 'Subscriptions', 15, 'fixed', 61, 1],
  ['salary', 'Salary', 16, 'income', 34, 0],
  ['wohngeld', 'Wohngeld', 17, 'income', 22, 0],
];

// The table as Categories, Cash alone built in.
const EXPECTED_SAMPLES: Category[] = SAMPLE_TABLE.map(
  ([id, name, colour, kind, transactionCount, ruleCount]) => ({
    id,
    name,
    colour,
    kind,
    builtIn: id === 'cash',
    transactionCount,
    ruleCount,
  }),
);

// An invented answer of the app:info Channel.
const INFO: AppInfo = { version: '4.5.6' };

// The Bridge the helper put on the page.
function bridge(): DashCashBridge {
  return (window as unknown as { dashcash: DashCashBridge }).dashcash;
}

// Whether a call has settled once the page has had time to answer it.
async function settles(call: Promise<unknown>): Promise<boolean> {
  const settled = call.then(
    () => true,
    () => true,
  );
  const pending = new Promise<boolean>((resolve) => {
    setTimeout(() => {
      resolve(false);
    }, 50);
  });
  return Promise.race([settled, pending]);
}

const meta = {
  title: 'Test support/fakeCategories',
  render: () => <div />,
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const AnswersTheCategoriesInOrder: Story = {
  play: async () => {
    installFakeCategories(inventedCategories());

    await expect(
      bridge().invoke('categories:list', undefined),
    ).resolves.toEqual(inventedCategories());
  },
};

export const AnswersACopy: Story = {
  play: async () => {
    installFakeCategories(inventedCategories());

    const call = bridge().invoke('categories:list', undefined);
    await expect(call).resolves.toEqual(inventedCategories());
    const first = await call;
    const [category] = first;
    if (category === undefined) {
      throw new Error('the first answer holds no category');
    }
    category.name = 'Changed by the story';
    first.reverse();
    first.pop();

    await expect(
      bridge().invoke('categories:list', undefined),
    ).resolves.toEqual(inventedCategories());
  },
};

// The helper keeps a copy of its own: a change to the categories passed in
// does not reach the next answer.
export const KeepsItsOwnCopy: Story = {
  play: async () => {
    const passed = inventedCategories();
    installFakeCategories(passed);

    for (const category of passed) {
      category.name = 'Changed by the story';
    }
    passed.pop();

    await expect(
      bridge().invoke('categories:list', undefined),
    ).resolves.toEqual(inventedCategories());
  },
};

// categories:create appends the category with the id c101, then c102, and the
// next categories:list answers with it.
export const AppendsACreatedCategory: Story = {
  play: async () => {
    installFakeCategories(inventedCategories());

    await expect(
      bridge().invoke('categories:create', GARDEN_DRAFT),
    ).resolves.toBeUndefined();
    await expect(
      bridge().invoke('categories:list', undefined),
    ).resolves.toEqual([...inventedCategories(), CREATED_GARDEN]);

    await expect(
      bridge().invoke('categories:create', BONUS_DRAFT),
    ).resolves.toBeUndefined();
    await expect(
      bridge().invoke('categories:list', undefined),
    ).resolves.toEqual([
      ...inventedCategories(),
      CREATED_GARDEN,
      CREATED_BONUS,
    ]);
  },
};

// A create through one install leaves the categories passed in unchanged: the
// next install answers with them alone, and its first create is c101 again.
export const LeavesThePassedCategoriesUnchanged: Story = {
  play: async () => {
    const passed = inventedCategories();
    installFakeCategories(passed);
    await expect(
      bridge().invoke('categories:create', BONUS_DRAFT),
    ).resolves.toBeUndefined();

    await expect(passed).toEqual(inventedCategories());

    installFakeCategories(passed);
    await expect(
      bridge().invoke('categories:create', GARDEN_DRAFT),
    ).resolves.toBeUndefined();
    await expect(
      bridge().invoke('categories:list', undefined),
    ).resolves.toEqual([...inventedCategories(), CREATED_GARDEN]);
  },
};

// categories:update replaces the name and the colour of the category in its
// place, the Built-in category included, and the next categories:list answers
// with them; everything else stays.
export const UpdatesACategoryInItsPlace: Story = {
  play: async () => {
    const [books, wages, coins] = inventedCategories();
    installFakeCategories(inventedCategories());

    await expect(
      bridge().invoke('categories:update', {
        id: 'story-c',
        name: 'Invented Pay',
        colour: 38,
      }),
    ).resolves.toBeUndefined();
    await expect(
      bridge().invoke('categories:list', undefined),
    ).resolves.toEqual([
      books,
      { ...wages, name: 'Invented Pay', colour: 38 },
      coins,
    ]);

    await expect(
      bridge().invoke('categories:update', {
        id: 'story-a',
        name: 'Invented Notes',
        colour: 12,
      }),
    ).resolves.toBeUndefined();
    await expect(
      bridge().invoke('categories:list', undefined),
    ).resolves.toEqual([
      books,
      { ...wages, name: 'Invented Pay', colour: 38 },
      { ...coins, name: 'Invented Notes', colour: 12 },
    ]);
  },
};

// categories:update rejects for an id that names no category, as main refuses
// it, and the next categories:list answers as before.
export const RefusesAnUpdateOfAnUnknownId: Story = {
  play: async () => {
    installFakeCategories(inventedCategories());

    await expect(
      bridge().invoke('categories:update', {
        id: 'story-unknown',
        name: 'Invented Pay',
        colour: 38,
      }),
    ).rejects.toThrow();
    await expect(
      bridge().invoke('categories:list', undefined),
    ).resolves.toEqual(inventedCategories());
  },
};

// An update through one install leaves the categories passed in unchanged.
export const LeavesThePassedCategoriesUnchangedByAnUpdate: Story = {
  play: async () => {
    const passed = inventedCategories();
    installFakeCategories(passed);

    await expect(
      bridge().invoke('categories:update', {
        id: 'story-b',
        name: 'Invented Comics',
        colour: 34,
      }),
    ).resolves.toBeUndefined();

    await expect(passed).toEqual(inventedCategories());
  },
};

// categories:merge removes the category and adds its two counts to the
// Replacement category, and the next categories:list answers so; everything
// else stays. A second merge adds to the counts of the first.
export const MergesACategoryIntoItsReplacement: Story = {
  play: async () => {
    const [books, wages, coins] = inventedCategories();
    installFakeCategories(inventedCategories());
    await expect(
      bridge().invoke('categories:list', undefined),
    ).resolves.toEqual([books, wages, coins]);

    await expect(
      bridge().invoke('categories:merge', {
        id: 'story-b',
        replacementId: 'story-a',
      }),
    ).resolves.toBeUndefined();
    await expect(
      bridge().invoke('categories:list', undefined),
    ).resolves.toEqual([
      wages,
      { ...coins, transactionCount: 10, ruleCount: 3 },
    ]);

    await expect(
      bridge().invoke('categories:merge', {
        id: 'story-c',
        replacementId: 'story-a',
      }),
    ).resolves.toBeUndefined();
    await expect(
      bridge().invoke('categories:list', undefined),
    ).resolves.toEqual([{ ...coins, transactionCount: 22, ruleCount: 3 }]);
  },
};

export const IgnoresAMergeOfAnUnknownId: Story = {
  play: async () => {
    installFakeCategories(inventedCategories());

    await expect(
      bridge().invoke('categories:merge', {
        id: 'story-unknown',
        replacementId: 'story-a',
      }),
    ).resolves.toBeUndefined();
    await expect(
      bridge().invoke('categories:list', undefined),
    ).resolves.toEqual(inventedCategories());
  },
};

export const IgnoresAMergeIntoAnUnknownId: Story = {
  play: async () => {
    installFakeCategories(inventedCategories());

    await expect(
      bridge().invoke('categories:merge', {
        id: 'story-b',
        replacementId: 'story-unknown',
      }),
    ).resolves.toBeUndefined();
    await expect(
      bridge().invoke('categories:list', undefined),
    ).resolves.toEqual(inventedCategories());
  },
};

// A merge through one install leaves the categories passed in unchanged.
export const LeavesThePassedCategoriesUnchangedByAMerge: Story = {
  play: async () => {
    const passed = inventedCategories();
    installFakeCategories(passed);

    await expect(
      bridge().invoke('categories:merge', {
        id: 'story-b',
        replacementId: 'story-c',
      }),
    ).resolves.toBeUndefined();

    await expect(passed).toEqual(inventedCategories());
  },
};

export const KeepsAPendingCategoriesList: Story = {
  play: async () => {
    installFakeCategories(inventedCategories(), {
      pending: ['categories:list'],
    });

    const call = bridge().invoke('categories:list', undefined);

    await expect(await settles(call)).toBe(false);
  },
};

// The same read answers without the option and rejects with it, so the
// rejection comes from the option and not from a Channel left unanswered.
export const RejectsAFailingCategoriesList: Story = {
  play: async () => {
    installFakeCategories(inventedCategories());
    await expect(
      bridge().invoke('categories:list', undefined),
    ).resolves.toEqual(inventedCategories());

    installFakeCategories(inventedCategories(), {
      failing: ['categories:list'],
    });

    await expect(
      bridge().invoke('categories:list', undefined),
    ).rejects.toThrow();
  },
};

export const AnswersAnotherChannelFromTheHandlers: Story = {
  play: async () => {
    installFakeCategories(inventedCategories(), {
      handlers: { 'app:info': () => INFO },
    });

    await expect(bridge().invoke('app:info', undefined)).resolves.toEqual(INFO);
  },
};

export const RecordsTheRequests: Story = {
  play: async () => {
    const fake = installFakeCategories(inventedCategories(), {
      handlers: { 'app:info': () => INFO },
    });

    await Promise.allSettled([
      bridge().invoke('categories:list', undefined),
      bridge().invoke('app:info', undefined),
      bridge().invoke('categories:list', undefined),
    ]);

    await expect(fake.requests).toEqual([
      { channel: 'categories:list', request: undefined },
      { channel: 'app:info', request: undefined },
      { channel: 'categories:list', request: undefined },
    ]);
  },
};

export const HoldsTheSampleCategories: Story = {
  play: async () => {
    await expect(SAMPLE_CATEGORIES).toEqual(EXPECTED_SAMPLES);
  },
};

// The 17 samples and 23 more take the 40 Category colours, one each, and
// Gifts alone has as few as 14 transactions.
export const TakesEveryColourOnce: Story = {
  play: async () => {
    const categories: Category[] = ALL_COLOURS_TAKEN;
    const colours = categories.map((category) => category.colour);
    const fewest = categories.filter(
      (category) => category.transactionCount <= 14,
    );

    await expect(colours.sort((a, b) => a - b)).toEqual(CATEGORY_COLOURS);
    await expect(categories.slice(0, 17)).toEqual(EXPECTED_SAMPLES);
    await expect(fewest.map((category) => category.id)).toEqual(['gifts']);
  },
};

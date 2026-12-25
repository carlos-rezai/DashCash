import type {
  AppInfo,
  Category,
  CategoryDraft,
  DashCashBridge,
  Rule,
} from '@dashcash/contract';
import { CATEGORY_COLOURS } from '@dashcash/domain/categories/categoryColours/categoryColours';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import {
  ALL_COLOURS_TAKEN,
  installFakeCategories,
  SAMPLE_CATEGORIES,
  SAMPLE_RULES,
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

// Invented rules on the invented categories, in an order no sort would give,
// written out afresh by each call. Invented Books has two of them, one built
// in; Invented Wages has one, though its ruleCount is 0, so a helper that
// counts its rules shows.
function inventedRules(): Rule[] {
  return [
    {
      id: 'rule-c',
      match: 'contains',
      pattern: 'invented novels',
      field: 'paypalPurpose',
      categoryId: 'story-b',
      builtIn: false,
      hits: 5,
    },
    {
      id: 'rule-a',
      match: 'exact',
      pattern: 'invented employer',
      field: 'merchant',
      categoryId: 'story-c',
      builtIn: false,
      hits: 12,
    },
    {
      id: 'rule-d',
      match: 'contains',
      pattern: 'Invented Comics',
      field: 'merchantAndPurpose',
      categoryId: 'story-b',
      builtIn: true,
      hits: 2,
    },
    {
      id: 'rule-b',
      match: 'exact',
      pattern: 'invented mint',
      field: 'klarnaPurpose',
      categoryId: 'story-a',
      builtIn: false,
      hits: 3,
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

// store.js's 13 rules, in its order: id, match, pattern, field, category, hits.
const SAMPLE_RULES_TABLE: [
  string,
  Rule['match'],
  string,
  Rule['field'],
  string,
  number,
][] = [
  [
    'u0',
    'contains',
    'Bargeld · Geldautomat · ATM',
    'merchantAndPurpose',
    'cash',
    21,
  ],
  ['u1', 'exact', 'rewe markt', 'merchant', 'groceries', 96],
  ['u2', 'contains', 'LIDL', 'merchant', 'groceries', 71],
  ['u3', 'contains', 'AMAZON', 'merchant', 'shopping', 64],
  ['u4', 'exact', 'zooplus', 'merchant', 'pets', 31],
  ['u5', 'contains', 'DB VERTRIEB', 'merchant', 'transport', 28],
  ['u6', 'contains', 'ARAL', 'merchant', 'transport', 19],
  ['u7', 'contains', 'spotify', 'paypalPurpose', 'subscriptions', 27],
  ['u8', 'contains', 'lieferando', 'klarnaPurpose', 'dining', 22],
  ['u9', 'exact', 'kickstarter', 'merchant', 'hobbies', 9],
  ['u10', 'exact', 'stadtwerke nord', 'merchant', 'utilities', 34],
  ['u11', 'exact', 'telefonica germany', 'merchant', 'phone', 34],
  ['u12', 'exact', 'petprotect', 'merchant', 'insurance', 34],
];

// The table as Rules, u0 alone built in.
const EXPECTED_SAMPLE_RULES: Rule[] = SAMPLE_RULES_TABLE.map(
  ([id, match, pattern, field, categoryId, hits]) => ({
    id,
    match,
    pattern,
    field,
    categoryId,
    builtIn: id === 'u0',
    hits,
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

export const AnswersNoRulesWithoutTheOption: Story = {
  play: async () => {
    installFakeCategories(inventedCategories());

    await expect(bridge().invoke('rules:list', undefined)).resolves.toEqual([]);
  },
};

export const AnswersTheSampleRulesInOrder: Story = {
  play: async () => {
    installFakeCategories(SAMPLE_CATEGORIES, { rules: SAMPLE_RULES });

    await expect(bridge().invoke('rules:list', undefined)).resolves.toEqual(
      EXPECTED_SAMPLE_RULES,
    );
  },
};

export const AnswersACopyOfTheRules: Story = {
  play: async () => {
    installFakeCategories(inventedCategories(), { rules: inventedRules() });

    const call = bridge().invoke('rules:list', undefined);
    await expect(call).resolves.toEqual(inventedRules());
    const first = await call;
    const [rule] = first;
    if (rule === undefined) {
      throw new Error('the first answer holds no rule');
    }
    rule.pattern = 'Changed by the story';
    first.reverse();
    first.pop();

    await expect(bridge().invoke('rules:list', undefined)).resolves.toEqual(
      inventedRules(),
    );
  },
};

// The helper keeps a copy of its own: a change to the rules passed in does not
// reach the next answer.
export const KeepsItsOwnCopyOfTheRules: Story = {
  play: async () => {
    const passed = inventedRules();
    installFakeCategories(inventedCategories(), { rules: passed });

    for (const rule of passed) {
      rule.pattern = 'Changed by the story';
    }
    passed.pop();

    await expect(bridge().invoke('rules:list', undefined)).resolves.toEqual(
      inventedRules(),
    );
  },
};

// A pending rules:list leaves categories:list ready, and answers with the
// rules once it is released.
export const KeepsAPendingRulesList: Story = {
  play: async () => {
    const fake = installFakeCategories(inventedCategories(), {
      rules: inventedRules(),
      pending: ['rules:list'],
    });

    const call = bridge().invoke('rules:list', undefined);

    await expect(await settles(call)).toBe(false);
    await expect(
      bridge().invoke('categories:list', undefined),
    ).resolves.toEqual(inventedCategories());

    fake.release('rules:list');
    await expect(call).resolves.toEqual(inventedRules());
  },
};

// The same read answers without the option and rejects with it, so the
// rejection comes from the option and not from a Channel left unanswered.
export const RejectsAFailingRulesList: Story = {
  play: async () => {
    installFakeCategories(inventedCategories(), { rules: inventedRules() });
    await expect(bridge().invoke('rules:list', undefined)).resolves.toEqual(
      inventedRules(),
    );

    installFakeCategories(inventedCategories(), {
      rules: inventedRules(),
      failing: ['rules:list'],
    });

    await expect(bridge().invoke('rules:list', undefined)).rejects.toThrow();
    await expect(
      bridge().invoke('categories:list', undefined),
    ).resolves.toEqual(inventedCategories());
  },
};

// categories:merge gives the category's rules, a built-in one included, to the
// Replacement category, each in its place. The ruleCounts stay the ones the
// Story gave, added up: Invented Wages keeps its 0 beside its one rule.
export const MergesTheRulesIntoTheReplacement: Story = {
  play: async () => {
    const [novels, employer, comics, mint] = inventedRules();
    const [, wages, coins] = inventedCategories();
    installFakeCategories(inventedCategories(), { rules: inventedRules() });

    await expect(
      bridge().invoke('categories:merge', {
        id: 'story-b',
        replacementId: 'story-a',
      }),
    ).resolves.toBeUndefined();

    await expect(bridge().invoke('rules:list', undefined)).resolves.toEqual([
      { ...novels, categoryId: 'story-a' },
      employer,
      { ...comics, categoryId: 'story-a' },
      mint,
    ]);
    await expect(
      bridge().invoke('categories:list', undefined),
    ).resolves.toEqual([
      wages,
      { ...coins, transactionCount: 10, ruleCount: 3 },
    ]);
  },
};

// A rule on the unknown id would show a move the helper makes without looking
// for the category.
export const MovesNoRuleInAMergeOfAnUnknownId: Story = {
  play: async () => {
    const rules = inventedRules().map((rule) =>
      rule.id === 'rule-a' ? { ...rule, categoryId: 'story-unknown' } : rule,
    );
    installFakeCategories(inventedCategories(), { rules });

    await expect(
      bridge().invoke('categories:merge', {
        id: 'story-unknown',
        replacementId: 'story-a',
      }),
    ).resolves.toBeUndefined();

    await expect(bridge().invoke('rules:list', undefined)).resolves.toEqual(
      rules,
    );
  },
};

export const MovesNoRuleInAMergeIntoAnUnknownId: Story = {
  play: async () => {
    installFakeCategories(inventedCategories(), { rules: inventedRules() });

    await expect(
      bridge().invoke('categories:merge', {
        id: 'story-b',
        replacementId: 'story-unknown',
      }),
    ).resolves.toBeUndefined();

    await expect(bridge().invoke('rules:list', undefined)).resolves.toEqual(
      inventedRules(),
    );
  },
};

// A merge through one install leaves the rules passed in unchanged: the next
// install answers with them.
export const LeavesThePassedRulesUnchangedByAMerge: Story = {
  play: async () => {
    const passed = inventedRules();
    installFakeCategories(inventedCategories(), { rules: passed });
    await expect(
      bridge().invoke('categories:merge', {
        id: 'story-b',
        replacementId: 'story-c',
      }),
    ).resolves.toBeUndefined();

    await expect(passed).toEqual(inventedRules());

    installFakeCategories(inventedCategories(), { rules: passed });
    await expect(bridge().invoke('rules:list', undefined)).resolves.toEqual(
      inventedRules(),
    );
  },
};

// rules:update replaces the match, the pattern, the field and the category of
// the rule in its place, a built-in one included, and the next rules:list
// answers with them; its hits and builtIn stay, as do the other rules.
export const UpdatesARuleInItsPlace: Story = {
  play: async () => {
    const [novels, employer, comics, mint] = inventedRules();
    installFakeCategories(inventedCategories(), { rules: inventedRules() });

    await expect(
      bridge().invoke('rules:update', {
        id: 'rule-a',
        match: 'contains',
        pattern: 'Invented Office',
        field: 'klarnaPurpose',
        categoryId: 'story-b',
      }),
    ).resolves.toBeUndefined();
    await expect(bridge().invoke('rules:list', undefined)).resolves.toEqual([
      novels,
      {
        ...employer,
        match: 'contains',
        pattern: 'Invented Office',
        field: 'klarnaPurpose',
        categoryId: 'story-b',
      },
      comics,
      mint,
    ]);

    await expect(
      bridge().invoke('rules:update', {
        id: 'rule-d',
        match: 'exact',
        pattern: 'invented mangas',
        field: 'merchant',
        categoryId: 'story-a',
      }),
    ).resolves.toBeUndefined();
    await expect(bridge().invoke('rules:list', undefined)).resolves.toEqual([
      novels,
      {
        ...employer,
        match: 'contains',
        pattern: 'Invented Office',
        field: 'klarnaPurpose',
        categoryId: 'story-b',
      },
      {
        ...comics,
        match: 'exact',
        pattern: 'invented mangas',
        field: 'merchant',
        categoryId: 'story-a',
      },
      mint,
    ]);
  },
};

// A change of category takes one off the ruleCount of the old category and
// adds one to the new one's. Invented Wages keeps its 0 beside its one rule, so
// a helper that counts the rules shows.
export const MovesARuleCountWithAChangeOfCategory: Story = {
  play: async () => {
    const [books, wages, coins] = inventedCategories();
    installFakeCategories(inventedCategories(), { rules: inventedRules() });

    await expect(
      bridge().invoke('rules:update', {
        id: 'rule-c',
        match: 'contains',
        pattern: 'invented novels',
        field: 'paypalPurpose',
        categoryId: 'story-a',
      }),
    ).resolves.toBeUndefined();

    await expect(
      bridge().invoke('categories:list', undefined),
    ).resolves.toEqual([
      { ...books, ruleCount: 1 },
      wages,
      { ...coins, ruleCount: 2 },
    ]);
  },
};

export const KeepsTheRuleCountsWithoutAChangeOfCategory: Story = {
  play: async () => {
    installFakeCategories(inventedCategories(), { rules: inventedRules() });

    await expect(
      bridge().invoke('rules:update', {
        id: 'rule-c',
        match: 'exact',
        pattern: 'invented poems',
        field: 'merchant',
        categoryId: 'story-b',
      }),
    ).resolves.toBeUndefined();

    await expect(
      bridge().invoke('categories:list', undefined),
    ).resolves.toEqual(inventedCategories());
  },
};

// The same update answers for a rule that exists and rejects for an id that
// names none, so the rejection comes from the id and not from a Channel left
// unanswered. Neither list changes.
export const RefusesARuleUpdateOfAnUnknownId: Story = {
  play: async () => {
    const values = {
      match: 'exact',
      pattern: 'invented poems',
      field: 'merchant',
      categoryId: 'story-a',
    } as const;
    installFakeCategories(inventedCategories(), { rules: inventedRules() });
    await expect(
      bridge().invoke('rules:update', { id: 'rule-c', ...values }),
    ).resolves.toBeUndefined();

    installFakeCategories(inventedCategories(), { rules: inventedRules() });

    await expect(
      bridge().invoke('rules:update', { id: 'rule-unknown', ...values }),
    ).rejects.toThrow();
    await expect(bridge().invoke('rules:list', undefined)).resolves.toEqual(
      inventedRules(),
    );
    await expect(
      bridge().invoke('categories:list', undefined),
    ).resolves.toEqual(inventedCategories());
  },
};

// The same update answers for a category that exists and rejects for one that
// does not, so the rejection comes from the category and not from a Channel
// left unanswered. Neither list changes.
export const RefusesARuleUpdateToAnUnknownCategory: Story = {
  play: async () => {
    const values = {
      id: 'rule-c',
      match: 'exact',
      pattern: 'invented poems',
      field: 'merchant',
    } as const;
    installFakeCategories(inventedCategories(), { rules: inventedRules() });
    await expect(
      bridge().invoke('rules:update', { ...values, categoryId: 'story-a' }),
    ).resolves.toBeUndefined();

    installFakeCategories(inventedCategories(), { rules: inventedRules() });

    await expect(
      bridge().invoke('rules:update', {
        ...values,
        categoryId: 'story-unknown',
      }),
    ).rejects.toThrow();
    await expect(bridge().invoke('rules:list', undefined)).resolves.toEqual(
      inventedRules(),
    );
    await expect(
      bridge().invoke('categories:list', undefined),
    ).resolves.toEqual(inventedCategories());
  },
};

// An update through one install leaves the rules and the categories passed in
// unchanged.
export const LeavesThePassedRulesUnchangedByAnUpdate: Story = {
  play: async () => {
    const passedCategories = inventedCategories();
    const passedRules = inventedRules();
    installFakeCategories(passedCategories, { rules: passedRules });

    await expect(
      bridge().invoke('rules:update', {
        id: 'rule-c',
        match: 'exact',
        pattern: 'invented poems',
        field: 'merchant',
        categoryId: 'story-a',
      }),
    ).resolves.toBeUndefined();

    await expect(passedRules).toEqual(inventedRules());
    await expect(passedCategories).toEqual(inventedCategories());
  },
};

// rules:delete removes the rule the id names, the first or the last alike, and
// the next rules:list answers without it, the others in order; the second rule
// of Invented Books stays when the first goes.
export const RemovesADeletedRule: Story = {
  play: async () => {
    const [, employer, comics, mint] = inventedRules();
    installFakeCategories(inventedCategories(), { rules: inventedRules() });

    await expect(
      bridge().invoke('rules:delete', { id: 'rule-c' }),
    ).resolves.toBeUndefined();
    await expect(bridge().invoke('rules:list', undefined)).resolves.toEqual([
      employer,
      comics,
      mint,
    ]);

    await expect(
      bridge().invoke('rules:delete', { id: 'rule-b' }),
    ).resolves.toBeUndefined();
    await expect(bridge().invoke('rules:list', undefined)).resolves.toEqual([
      employer,
      comics,
    ]);
  },
};

// A delete takes one off the ruleCount of the rule's own category. Invented
// Wages keeps its 0 beside its one rule, so a helper that counts the rules
// shows.
export const TakesADeletedRuleOffItsCategorysCount: Story = {
  play: async () => {
    const [books, wages, coins] = inventedCategories();
    installFakeCategories(inventedCategories(), { rules: inventedRules() });

    await expect(
      bridge().invoke('rules:delete', { id: 'rule-b' }),
    ).resolves.toBeUndefined();
    await expect(
      bridge().invoke('categories:list', undefined),
    ).resolves.toEqual([books, wages, { ...coins, ruleCount: 0 }]);

    await expect(
      bridge().invoke('rules:delete', { id: 'rule-c' }),
    ).resolves.toBeUndefined();
    await expect(
      bridge().invoke('categories:list', undefined),
    ).resolves.toEqual([
      { ...books, ruleCount: 1 },
      wages,
      { ...coins, ruleCount: 0 },
    ]);
  },
};

// The same delete answers for the same rule when it is not built in, so the
// rejection comes from builtIn alone and not from the rule's place, its values
// or a Channel left unanswered. Neither list changes.
export const RefusesADeleteOfTheBuiltInRule: Story = {
  play: async () => {
    installFakeCategories(inventedCategories(), {
      rules: inventedRules().map((rule) => ({ ...rule, builtIn: false })),
    });
    await expect(
      bridge().invoke('rules:delete', { id: 'rule-d' }),
    ).resolves.toBeUndefined();

    installFakeCategories(inventedCategories(), { rules: inventedRules() });

    await expect(
      bridge().invoke('rules:delete', { id: 'rule-d' }),
    ).rejects.toThrow();
    await expect(bridge().invoke('rules:list', undefined)).resolves.toEqual(
      inventedRules(),
    );
    await expect(
      bridge().invoke('categories:list', undefined),
    ).resolves.toEqual(inventedCategories());
  },
};

// An unknown id succeeds, as in main, and neither list changes.
export const IgnoresARuleDeleteOfAnUnknownId: Story = {
  play: async () => {
    installFakeCategories(inventedCategories(), { rules: inventedRules() });

    await expect(
      bridge().invoke('rules:delete', { id: 'rule-unknown' }),
    ).resolves.toBeUndefined();
    await expect(bridge().invoke('rules:list', undefined)).resolves.toEqual(
      inventedRules(),
    );
    await expect(
      bridge().invoke('categories:list', undefined),
    ).resolves.toEqual(inventedCategories());
  },
};

// A delete through one install leaves the rules and the categories passed in
// unchanged.
export const LeavesThePassedRulesUnchangedByADelete: Story = {
  play: async () => {
    const passedCategories = inventedCategories();
    const passedRules = inventedRules();
    installFakeCategories(passedCategories, { rules: passedRules });

    await expect(
      bridge().invoke('rules:delete', { id: 'rule-c' }),
    ).resolves.toBeUndefined();

    await expect(passedRules).toEqual(inventedRules());
    await expect(passedCategories).toEqual(inventedCategories());
  },
};

export const HoldsTheSampleRules: Story = {
  play: async () => {
    await expect(SAMPLE_RULES).toEqual(EXPECTED_SAMPLE_RULES);
  },
};

// Counted per category, the sample rules give the sample categories'
// ruleCounts.
export const MatchesTheRuleCountsOfTheSampleCategories: Story = {
  play: async () => {
    const rules: Rule[] = SAMPLE_RULES;
    const counted = SAMPLE_CATEGORIES.map(({ id }) => [
      id,
      rules.filter((rule) => rule.categoryId === id).length,
    ]);

    await expect(counted).toEqual(
      SAMPLE_CATEGORIES.map(({ id, ruleCount }) => [id, ruleCount]),
    );
  },
};

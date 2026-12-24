import type { Category } from '@dashcash/contract';
import { CATEGORY_COLOURS } from '@dashcash/domain/categories/categoryColours/categoryColours';
import {
  installFakeBridge,
  type FakeBridge,
  type FakeBridgeHandlers,
  type FakeBridgeOptions,
} from '../fakeBridge/fakeBridge.ts';

export type FakeCategoriesOptions = FakeBridgeOptions & {
  // The answers of every other Channel.
  handlers?: FakeBridgeHandlers;
};

// store.js's 17 categories, with store.js's ids: id, name, colour, kind,
// transactions, rules.
const SAMPLE_ROWS: [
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

export const SAMPLE_CATEGORIES: Category[] = SAMPLE_ROWS.map(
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

// The samples and one invented category for each Category colour they leave
// free, each with more transactions than Gifts.
export const ALL_COLOURS_TAKEN: Category[] = [
  ...SAMPLE_CATEGORIES,
  ...CATEGORY_COLOURS.slice(SAMPLE_CATEGORIES.length).map(
    (colour): Category => ({
      id: `invented-${String(colour)}`,
      name: `Invented ${String(colour)}`,
      colour,
      kind: 'variable',
      builtIn: false,
      transactionCount: 20,
      ruleCount: 0,
    }),
  ),
];

// store.js's first id for a created category; each next one counts up.
const FIRST_CREATED_ID = 101;

// Installs the Fake bridge with an in-memory copy of the categories that
// answers categories:list with a copy, in order, categories:create by
// appending the category (not built in, both counts 0) with the ids c101, c102
// and so on, categories:update by replacing the name and the colour of the
// category in its place (it rejects for an id that names no category, as main
// refuses it), and categories:merge by removing the category and adding its two
// counts to the Replacement category (an unknown id on either side changes
// nothing). The next categories:list returns the changes.
export function installFakeCategories(
  categories: Category[],
  options: FakeCategoriesOptions = {},
): FakeBridge {
  const store = categories.map((category) => ({ ...category }));
  let nextId = FIRST_CREATED_ID;
  const handlers: FakeBridgeHandlers = {
    ...options.handlers,
    'categories:list': () => store.map((category) => ({ ...category })),
    'categories:create': (request) => {
      store.push({
        id: `c${String(nextId)}`,
        name: request.name,
        colour: request.colour,
        kind: request.kind,
        builtIn: false,
        transactionCount: 0,
        ruleCount: 0,
      });
      nextId += 1;
      return undefined;
    },
    'categories:update': (request) => {
      const category = store.find(({ id }) => id === request.id);
      if (category === undefined) {
        throw new Error('Refused categories:update: no such category');
      }
      category.name = request.name;
      category.colour = request.colour;
      return undefined;
    },
    'categories:merge': (request) => {
      const index = store.findIndex(({ id }) => id === request.id);
      const category = store[index];
      const replacement = store.find(({ id }) => id === request.replacementId);
      if (category !== undefined && replacement !== undefined) {
        replacement.transactionCount += category.transactionCount;
        replacement.ruleCount += category.ruleCount;
        store.splice(index, 1);
      }
      return undefined;
    },
  };
  return installFakeBridge(handlers, options);
}

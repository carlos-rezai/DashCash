import { describe, expect, it } from 'vitest';
import {
  CATEGORY_COLOURS,
  type CategoryColour,
} from '../categoryColours/categoryColours.ts';
import {
  areAllColoursTaken,
  findColourOwner,
  pickNewColour,
} from './chooseColour.ts';

// Colour choice (design log Q8): who owns a Category colour, and which one a
// new Category gets, from store.js `colorOwner` and `freeColor` and the
// `create` and `allUsed` of CategoryList.dc.html.

type SampleCategory = {
  id: string;
  name: string;
  colour: CategoryColour;
  transactionCount: number;
};

const GROCERIES: SampleCategory = {
  id: 'groceries',
  name: 'Groceries',
  colour: 3,
  transactionCount: 41,
};
const RENT: SampleCategory = {
  id: 'rent',
  name: 'Rent',
  colour: 7,
  transactionCount: 12,
};
const HOBBIES: SampleCategory = {
  id: 'hobbies',
  name: 'Hobbies',
  colour: 7,
  transactionCount: 5,
};

/** One category per colour, in the order given: ids c1, c2 …, 20 each. */
function createCategories(
  colours: readonly CategoryColour[],
): readonly SampleCategory[] {
  return colours.map((colour, index) => ({
    id: `c${String(index + 1)}`,
    name: `Category ${String(index + 1)}`,
    colour,
    transactionCount: 20,
  }));
}

/** Every colour taken once, from 40 down to 1, with the counts given. */
function createFullPalette(
  counts: Partial<Record<CategoryColour, number>>,
): readonly SampleCategory[] {
  return createCategories([...CATEGORY_COLOURS].reverse()).map((category) => ({
    ...category,
    transactionCount: counts[category.colour] ?? category.transactionCount,
  }));
}

describe('findColourOwner', () => {
  it('gives the category with the colour, with all its fields', () => {
    expect(findColourOwner([GROCERIES, RENT], 7)).toEqual(RENT);
  });

  it('gives undefined when no category has the colour', () => {
    expect(findColourOwner([GROCERIES, RENT], 8)).toBeUndefined();
  });

  it('gives undefined when only the excepted category has the colour', () => {
    expect(findColourOwner([GROCERIES, RENT], 7, 'rent')).toBeUndefined();
  });

  it('gives the other owner when the excepted category shares the colour', () => {
    expect(findColourOwner([RENT, HOBBIES], 7, 'rent')).toEqual(HOBBIES);
  });

  it('gives the first of two categories that share the colour', () => {
    expect(findColourOwner([HOBBIES, RENT], 7)).toEqual(HOBBIES);
  });
});

describe('areAllColoursTaken', () => {
  it('is false when 40 categories take 39 colours', () => {
    const categories = createCategories([...CATEGORY_COLOURS.slice(0, 39), 1]);

    expect(areAllColoursTaken(categories)).toBe(false);
  });

  it('is true when all 40 colours are taken', () => {
    expect(areAllColoursTaken(createCategories(CATEGORY_COLOURS))).toBe(true);
  });

  it('is false when only the excepted category has the 40th colour', () => {
    expect(areAllColoursTaken(createCategories(CATEGORY_COLOURS), 'c5')).toBe(
      false,
    );
  });

  it('is true when another category shares the colour of the excepted one', () => {
    const categories = createCategories([...CATEGORY_COLOURS, 5]);

    expect(areAllColoursTaken(categories, 'c5')).toBe(true);
  });
});

describe('pickNewColour', () => {
  it('gives colour 1 when there is no category', () => {
    expect(pickNewColour([])).toBe(1);
  });

  it('gives the lowest Free colour, whatever the order of the list', () => {
    expect(pickNewColour(createCategories([6, 2, 4, 1]))).toBe(3);
  });

  it('gives the colour with the fewest transactions once all are taken', () => {
    expect(pickNewColour(createFullPalette({ 30: 4, 12: 3, 5: 9 }))).toBe(12);
  });

  it('gives the first in the list of those with equally few transactions', () => {
    expect(pickNewColour(createFullPalette({ 30: 3, 12: 3 }))).toBe(30);
  });

  it('leaves the list it is given unchanged', () => {
    const categories = createFullPalette({ 12: 3 });
    const before = structuredClone(categories);

    pickNewColour(categories);

    expect(categories).toEqual(before);
  });
});

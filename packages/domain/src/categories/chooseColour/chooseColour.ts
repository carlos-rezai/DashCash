import {
  CATEGORY_COLOURS,
  type CategoryColour,
} from '../categoryColours/categoryColours.ts';

type ColouredCategory = {
  id: string;
  colour: CategoryColour;
  transactionCount: number;
};

export function findColourOwner<Category extends ColouredCategory>(
  categories: readonly Category[],
  colour: CategoryColour,
  exceptId?: string,
): Category | undefined {
  return categories.find(
    (category) => category.colour === colour && category.id !== exceptId,
  );
}

export function areAllColoursTaken(
  categories: readonly ColouredCategory[],
  exceptId?: string,
): boolean {
  return CATEGORY_COLOURS.every(
    (colour) => findColourOwner(categories, colour, exceptId) !== undefined,
  );
}

export function pickNewColour(
  categories: readonly ColouredCategory[],
): CategoryColour {
  const freeColour = CATEGORY_COLOURS.find(
    (colour) => findColourOwner(categories, colour) === undefined,
  );
  if (freeColour !== undefined) return freeColour;
  // No Free colour means the list is not empty, so reduce needs no start value.
  return categories.reduce((fewest, category) =>
    category.transactionCount < fewest.transactionCount ? category : fewest,
  ).colour;
}

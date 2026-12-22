export const CATEGORY_COLOURS = [
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22,
  23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40,
] as const;

export type CategoryColour = (typeof CATEGORY_COLOURS)[number];

/** The order the Colour picker shows: by hue, in four rows of ten. */
export const COLOURS_BY_HUE: readonly CategoryColour[] = [
  27, 14, 35, 1, 22, 9, 30, 17, 38, 4, 25, 12, 33, 20, 7, 28, 15, 36, 2, 23, 10,
  31, 18, 39, 5, 26, 13, 34, 21, 8, 29, 16, 37, 3, 24, 11, 32, 19, 40, 6,
];

export function isCategoryColour(value: unknown): value is CategoryColour {
  return (CATEGORY_COLOURS as readonly unknown[]).includes(value);
}

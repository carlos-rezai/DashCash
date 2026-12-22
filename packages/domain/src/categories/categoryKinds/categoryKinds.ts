export const CATEGORY_KINDS = ['variable', 'fixed', 'income'] as const;

export type CategoryKind = (typeof CATEGORY_KINDS)[number];

export const CATEGORY_KIND_LABELS: Readonly<Record<CategoryKind, string>> = {
  variable: 'Variable',
  fixed: 'Fixed',
  income: 'Income',
};

export function isCategoryKind(value: unknown): value is CategoryKind {
  return (CATEGORY_KINDS as readonly unknown[]).includes(value);
}

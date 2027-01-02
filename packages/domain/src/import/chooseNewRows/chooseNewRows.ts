import type { ImportRow } from '../readImportRows/readImportRows.ts';

/**
 * The rows an Import brings: every row that is no Duplicate and every Kept
 * duplicate. Null when a place in `kept` names no Duplicate.
 */
export function chooseNewRows(
  rows: readonly ImportRow[],
  duplicates: readonly ImportRow[],
  kept: readonly number[],
): ImportRow[] | null {
  const duplicatePlaces = new Set(duplicates.map(({ place }) => place));
  if (!kept.every((place) => duplicatePlaces.has(place))) return null;

  const keptPlaces = new Set(kept);
  return rows.filter(
    ({ place }) => !duplicatePlaces.has(place) || keptPlaces.has(place),
  );
}

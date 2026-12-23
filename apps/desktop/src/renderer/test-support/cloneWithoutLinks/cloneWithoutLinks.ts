import { cloneWithoutIds } from '../cloneWithoutIds/cloneWithoutIds.ts';

// A deep copy without the ids that link a label with its control, which differ
// between two renders of the same field: no id, and no `for` on any label.
export function cloneWithoutLinks(field: Element): Element {
  const copy = cloneWithoutIds(field);
  for (const label of copy.querySelectorAll('label')) {
    label.removeAttribute('for');
  }
  return copy;
}

import { useContext } from 'react';
import { RulesContext } from '../useCategories/useCategories.tsx';

// The stored rules the nearest CategoriesProvider reads, with the status of
// that read and the writes that change and delete a rule.
export function useRules() {
  const state = useContext(RulesContext);
  if (state === null) {
    throw new Error('useRules must be used inside a CategoriesProvider');
  }
  return state;
}

import type {
  Category,
  CategoryDraft,
  CategoryMerge,
  CategoryUpdate,
  Rule,
  RuleUpdate,
} from '@dashcash/contract';
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useStoredList } from '../../../hooks/useStoredList/useStoredList.ts';
import { createCategory as sendCreate } from '../api/createCategory/createCategory.ts';
import { deleteRule as sendRuleDelete } from '../api/deleteRule/deleteRule.ts';
import { listCategories } from '../api/listCategories/listCategories.ts';
import { listRules } from '../api/listRules/listRules.ts';
import { mergeCategory as sendMerge } from '../api/mergeCategory/mergeCategory.ts';
import { updateCategory as sendUpdate } from '../api/updateCategory/updateCategory.ts';
import { updateRule as sendRuleUpdate } from '../api/updateRule/updateRule.ts';

type CategoriesRead = {
  status: 'loading' | 'ready' | 'failed';
  categories: Category[];
};

type CategoriesState = CategoriesRead & {
  // Stores the category, then re-reads the list. It resolves once both have
  // settled and rejects only when the write rejects; a failed re-read sets
  // the status to failed.
  createCategory: (draft: CategoryDraft) => Promise<void>;
  // Stores the rename, then re-reads the list, settling as createCategory does.
  updateCategory: (update: CategoryUpdate) => Promise<void>;
  // Merges a category into its replacement, then re-reads the rules and, once
  // that has settled, the list. It resolves once both have settled and rejects
  // only when the write rejects; a failed re-read sets the status of what it
  // read to failed.
  mergeCategory: (merge: CategoryMerge) => Promise<void>;
};

const CategoriesContext = createContext<CategoriesState | null>(null);

type RulesState = {
  status: 'loading' | 'ready' | 'failed';
  rules: Rule[];
  // Stores the changed rule, then re-reads and settles as mergeCategory does.
  updateRule: (update: RuleUpdate) => Promise<void>;
  // Deletes the rule, then re-reads and settles as mergeCategory does.
  deleteRule: (id: string) => Promise<void>;
};

// What useRules hands out: a context of its own, so that the categories' state
// and the rules' state stay apart.
export const RulesContext = createContext<RulesState | null>(null);

type CategoriesProviderProps = { children: ReactNode };

// Reads the categories at mount and again after each write: loading until the
// first read settles, then ready with the list, or failed. Also reads the rules
// at mount, without waiting for the categories, and again after a merge, which
// moves rules, and after a rule's update or delete.
export function CategoriesProvider({ children }: CategoriesProviderProps) {
  const { status, items, reRead } = useStoredList(listCategories);
  const {
    status: rulesStatus,
    items: rules,
    reRead: reReadRules,
  } = useStoredList(listRules);

  // The writes, apart from the read state, so that they keep their identity
  // when a list changes.
  const writes = useMemo(() => {
    // A rejected write rejects here, without a re-read.
    async function storeThenReRead(send: () => Promise<void>): Promise<void> {
      await send();
      await reRead();
    }

    // For a write that changes rules: the rules before the categories, so that
    // every rule's category is in the list at every moment.
    function storeThenReReadBoth(send: () => Promise<void>): Promise<void> {
      return storeThenReRead(async () => {
        await send();
        await reReadRules();
      });
    }

    return {
      categoryWrites: {
        createCategory: (draft: CategoryDraft) =>
          storeThenReRead(() => sendCreate(draft)),
        updateCategory: (update: CategoryUpdate) =>
          storeThenReRead(() => sendUpdate(update)),
        mergeCategory: (merge: CategoryMerge) =>
          storeThenReReadBoth(() => sendMerge(merge)),
      },
      ruleWrites: {
        updateRule: (update: RuleUpdate) =>
          storeThenReReadBoth(() => sendRuleUpdate(update)),
        deleteRule: (id: string) =>
          storeThenReReadBoth(() => sendRuleDelete(id)),
      },
    };
  }, [reRead, reReadRules]);

  const state = useMemo(
    () => ({ status, categories: items, ...writes.categoryWrites }),
    [status, items, writes],
  );

  const rulesState = useMemo(
    () => ({ status: rulesStatus, rules, ...writes.ruleWrites }),
    [rulesStatus, rules, writes],
  );

  return (
    <CategoriesContext.Provider value={state}>
      <RulesContext.Provider value={rulesState}>
        {children}
      </RulesContext.Provider>
    </CategoriesContext.Provider>
  );
}

// The categories from the nearest CategoriesProvider.
export function useCategories(): CategoriesState {
  const state = useContext(CategoriesContext);
  if (state === null) {
    throw new Error('useCategories must be used inside a CategoriesProvider');
  }
  return state;
}

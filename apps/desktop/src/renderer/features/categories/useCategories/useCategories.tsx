import type {
  Category,
  CategoryDraft,
  CategoryMerge,
  CategoryUpdate,
} from '@dashcash/contract';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { createCategory as sendCreate } from '../api/createCategory/createCategory.ts';
import { listCategories } from '../api/listCategories/listCategories.ts';
import { mergeCategory as sendMerge } from '../api/mergeCategory/mergeCategory.ts';
import { updateCategory as sendUpdate } from '../api/updateCategory/updateCategory.ts';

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
  // Merges a category into its replacement, then re-reads the list, settling as
  // createCategory does.
  mergeCategory: (merge: CategoryMerge) => Promise<void>;
};

const LOADING: CategoriesRead = { status: 'loading', categories: [] };
const FAILED: CategoriesRead = { status: 'failed', categories: [] };

const CategoriesContext = createContext<CategoriesState | null>(null);

type CategoriesProviderProps = { children: ReactNode };

// Reads the categories at mount and again after each write: loading until the
// first read settles, then ready with the list, or failed.
export function CategoriesProvider({ children }: CategoriesProviderProps) {
  const [read, setRead] = useState<CategoriesRead>(LOADING);

  // The read at mount and after a write: it never rejects, a failed read sets
  // failed.
  const readCategories = useCallback(async (): Promise<void> => {
    await listCategories().then(
      (categories) => {
        setRead({ status: 'ready', categories });
      },
      () => {
        setRead(FAILED);
      },
    );
  }, []);

  useEffect(() => {
    void readCategories();
  }, [readCategories]);

  // The three writes, apart from the read state, so that they keep their
  // identity when the list changes.
  const writes = useMemo(() => {
    // A rejected write rejects here, without a re-read.
    async function storeThenReRead(send: () => Promise<void>): Promise<void> {
      await send();
      await readCategories();
    }

    return {
      createCategory: (draft: CategoryDraft) =>
        storeThenReRead(() => sendCreate(draft)),
      updateCategory: (update: CategoryUpdate) =>
        storeThenReRead(() => sendUpdate(update)),
      mergeCategory: (merge: CategoryMerge) =>
        storeThenReRead(() => sendMerge(merge)),
    };
  }, [readCategories]);

  const state = useMemo(() => ({ ...read, ...writes }), [read, writes]);

  return (
    <CategoriesContext.Provider value={state}>
      {children}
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

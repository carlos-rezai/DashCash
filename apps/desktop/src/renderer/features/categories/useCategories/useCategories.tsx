import type { Category } from '@dashcash/contract';
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { listCategories } from '../api/listCategories/listCategories.ts';

type CategoriesState = {
  status: 'loading' | 'ready' | 'failed';
  categories: Category[];
};

const LOADING: CategoriesState = { status: 'loading', categories: [] };
const FAILED: CategoriesState = { status: 'failed', categories: [] };

const CategoriesContext = createContext<CategoriesState | null>(null);

type CategoriesProviderProps = { children: ReactNode };

// Reads the categories at mount: loading until that read settles, then ready
// with the list, or failed.
export function CategoriesProvider({ children }: CategoriesProviderProps) {
  const [state, setState] = useState<CategoriesState>(LOADING);

  useEffect(() => {
    void listCategories().then(
      (categories) => {
        setState({ status: 'ready', categories });
      },
      () => {
        setState(FAILED);
      },
    );
  }, []);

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

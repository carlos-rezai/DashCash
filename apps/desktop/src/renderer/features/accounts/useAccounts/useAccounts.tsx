import type { Account } from '@dashcash/contract';
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { listAccounts } from '../api/listAccounts/listAccounts.ts';

type AccountsState = {
  status: 'loading' | 'ready' | 'failed';
  accounts: Account[];
};

const LOADING: AccountsState = { status: 'loading', accounts: [] };
const FAILED: AccountsState = { status: 'failed', accounts: [] };

const AccountsContext = createContext<AccountsState | null>(null);

type AccountsProviderProps = { children: ReactNode };

// Reads the accounts once at mount: loading until that read settles, then
// ready with the list, or failed.
export function AccountsProvider({ children }: AccountsProviderProps) {
  const [state, setState] = useState<AccountsState>(LOADING);

  useEffect(() => {
    let current = true;
    listAccounts().then(
      (accounts) => {
        if (current) setState({ status: 'ready', accounts });
      },
      () => {
        if (current) setState(FAILED);
      },
    );
    return () => {
      current = false;
    };
  }, []);

  return (
    <AccountsContext.Provider value={state}>
      {children}
    </AccountsContext.Provider>
  );
}

// The accounts from the nearest AccountsProvider.
export function useAccounts(): AccountsState {
  const state = useContext(AccountsContext);
  if (state === null) {
    throw new Error('useAccounts must be used inside an AccountsProvider');
  }
  return state;
}

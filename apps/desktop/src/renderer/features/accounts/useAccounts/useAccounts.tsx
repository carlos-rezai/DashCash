import type { Account, AccountDraft, AccountUpdate } from '@dashcash/contract';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { createAccount as sendAccount } from '../api/createAccount/createAccount.ts';
import { deleteAccount as sendDelete } from '../api/deleteAccount/deleteAccount.ts';
import { listAccounts } from '../api/listAccounts/listAccounts.ts';
import { updateAccount as sendUpdate } from '../api/updateAccount/updateAccount.ts';

type AccountsRead = {
  status: 'loading' | 'ready' | 'failed';
  accounts: Account[];
};

type AccountsState = AccountsRead & {
  // Stores the account, then re-reads the list. It resolves once both have
  // settled and rejects only when the write rejects; a failed re-read sets
  // the status to failed.
  createAccount: (draft: AccountDraft) => Promise<void>;
  // The same for the changes to an account.
  updateAccount: (update: AccountUpdate) => Promise<void>;
  // The same for deleting the account with this id.
  deleteAccount: (id: string) => Promise<void>;
};

const LOADING: AccountsRead = { status: 'loading', accounts: [] };
const FAILED: AccountsRead = { status: 'failed', accounts: [] };

const AccountsContext = createContext<AccountsState | null>(null);

type AccountsProviderProps = { children: ReactNode };

// Reads the accounts once at mount: loading until that read settles, then
// ready with the list, or failed.
export function AccountsProvider({ children }: AccountsProviderProps) {
  const [read, setRead] = useState<AccountsRead>(LOADING);

  useEffect(() => {
    listAccounts().then(
      (accounts) => {
        setRead({ status: 'ready', accounts });
      },
      () => {
        setRead(FAILED);
      },
    );
  }, []);

  const createAccount = useCallback(
    async (draft: AccountDraft): Promise<void> => {
      await sendAccount(draft);
      await listAccounts().then(
        (accounts) => {
          setRead({ status: 'ready', accounts });
        },
        () => {
          setRead(FAILED);
        },
      );
    },
    [],
  );

  const updateAccount = useCallback(
    async (update: AccountUpdate): Promise<void> => {
      await sendUpdate(update);
      await listAccounts().then(
        (accounts) => {
          setRead({ status: 'ready', accounts });
        },
        () => {
          setRead(FAILED);
        },
      );
    },
    [],
  );

  const deleteAccount = useCallback(async (id: string): Promise<void> => {
    await sendDelete(id);
    await listAccounts().then(
      (accounts) => {
        setRead({ status: 'ready', accounts });
      },
      () => {
        setRead(FAILED);
      },
    );
  }, []);

  const state = useMemo(
    () => ({ ...read, createAccount, updateAccount, deleteAccount }),
    [read, createAccount, updateAccount, deleteAccount],
  );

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

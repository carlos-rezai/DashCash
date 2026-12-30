import type { Account, AccountDraft, AccountUpdate } from '@dashcash/contract';
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  type ReactNode,
} from 'react';
import { useStoredList } from '../../../hooks/useStoredList/useStoredList.ts';
import { createAccount as sendCreate } from '../api/createAccount/createAccount.ts';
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
  // Reads the list again with no write. It resolves once the read has settled
  // and never rejects; a failed read sets the status to failed.
  reReadAccounts: () => Promise<void>;
};

const AccountsContext = createContext<AccountsState | null>(null);

type AccountsProviderProps = { children: ReactNode };

// Reads the accounts at mount, again after each write and when asked: loading
// until the first read settles, then ready with the list, or failed.
export function AccountsProvider({ children }: AccountsProviderProps) {
  const { status, items, reRead } = useStoredList(listAccounts);

  const createAccount = useCallback(
    async (draft: AccountDraft): Promise<void> => {
      await sendCreate(draft);
      await reRead();
    },
    [reRead],
  );

  const updateAccount = useCallback(
    async (update: AccountUpdate): Promise<void> => {
      await sendUpdate(update);
      await reRead();
    },
    [reRead],
  );

  const deleteAccount = useCallback(
    async (id: string): Promise<void> => {
      await sendDelete(id);
      await reRead();
    },
    [reRead],
  );

  const state = useMemo(
    () => ({
      status,
      accounts: items,
      createAccount,
      updateAccount,
      deleteAccount,
      reReadAccounts: reRead,
    }),
    [status, items, createAccount, updateAccount, deleteAccount, reRead],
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

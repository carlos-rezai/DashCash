import type { ReactNode } from 'react';
import { AccountsProvider } from '../../features/accounts/index.ts';
import { CategoriesProvider } from '../../features/categories/index.ts';
import { SnackbarsProvider } from '../../hooks/useSnackbars/useSnackbars.tsx';
import { TodayProvider } from '../../hooks/useToday/useToday.ts';

// Every provider a Page may read. The data providers read at mount.
export function AppProviders({
  today,
  children,
}: {
  today: Date;
  children: ReactNode;
}) {
  return (
    <SnackbarsProvider>
      <TodayProvider today={today}>
        <AccountsProvider>
          <CategoriesProvider>{children}</CategoriesProvider>
        </AccountsProvider>
      </TodayProvider>
    </SnackbarsProvider>
  );
}

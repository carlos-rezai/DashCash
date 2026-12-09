import { useEffect, useState, type ReactNode } from 'react';
import { ThemeProvider } from 'styled-components';
import type { PageId, Route } from '@dashcash/contract';
import { readAppInfo } from '../../api/readAppInfo/readAppInfo.ts';
import { TodayProvider } from '../../hooks/useToday/useToday.ts';
import { AppShell } from '../../layouts/AppShell/AppShell.tsx';
import { AccountsPage } from '../../pages/AccountsPage/AccountsPage.tsx';
import { CategoriesPage } from '../../pages/CategoriesPage/CategoriesPage.tsx';
import { ComparePage } from '../../pages/ComparePage/ComparePage.tsx';
import { DashboardPage } from '../../pages/DashboardPage/DashboardPage.tsx';
import { ImportPage } from '../../pages/ImportPage/ImportPage.tsx';
import { SettingsPage } from '../../pages/SettingsPage/SettingsPage.tsx';
import { UncategorisedPage } from '../../pages/UncategorisedPage/UncategorisedPage.tsx';
import { GlobalStyle } from '../../styles/GlobalStyle/GlobalStyle.ts';
import { theme } from '../../tokens/index.ts';
import '../../types/styledTheme/styledTheme.ts';

const PAGES: Record<PageId, ReactNode> = {
  dashboard: <DashboardPage />,
  accounts: <AccountsPage />,
  import: <ImportPage />,
  compare: <ComparePage />,
  categories: <CategoriesPage />,
  uncategorised: <UncategorisedPage />,
  settings: <SettingsPage />,
};

const START: Route = { page: 'dashboard', accountId: '' };

function ignoreCompactChange(): void {
  // Nothing is stored yet.
}

// The app: the Theme, the global style and Today around the shell, which
// shows the Page of the Route.
export function App({ today }: { today: Date }) {
  const [route, setRoute] = useState<Route>(START);
  const [version, setVersion] = useState<string>();

  // Read once at mount; a rejected read leaves the version out.
  useEffect(() => {
    let mounted = true;
    readAppInfo().then(
      (info) => {
        if (mounted) {
          setVersion(info.version);
        }
      },
      () => {
        // No version line, and no error.
      },
    );
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <ThemeProvider theme={theme}>
      <GlobalStyle />
      <TodayProvider today={today}>
        <AppShell
          active={route.page}
          version={version}
          uncategorised={0}
          onNavigate={(page, accountId) => {
            setRoute({ page, accountId: accountId ?? '' });
          }}
          onSidebarCompactChange={ignoreCompactChange}
        >
          {PAGES[route.page]}
        </AppShell>
      </TodayProvider>
    </ThemeProvider>
  );
}

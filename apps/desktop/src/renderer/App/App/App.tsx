import { useEffect, useState, type ReactNode } from 'react';
import { ThemeProvider } from 'styled-components';
import type { PageId, Route, UserSettings } from '@dashcash/contract';
import { readAppInfo } from '../../api/readAppInfo/readAppInfo.ts';
import { readSettings } from '../../api/readSettings/readSettings.ts';
import { writeSettings } from '../../api/writeSettings/writeSettings.ts';
import { LoadingOverlay } from '../../components/LoadingOverlay/LoadingOverlay.tsx';
import { AccountsProvider } from '../../features/accounts/index.ts';
import { CategoriesProvider } from '../../features/categories/index.ts';
import { SnackbarsProvider } from '../../hooks/useSnackbars/useSnackbars.tsx';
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
import { AppSnackbars } from '../AppSnackbars/AppSnackbars.tsx';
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

// The Splash timer: one loader loop (design log Q31).
const SPLASH_MS = 1600;

// Stores User settings; a rejected write is ignored, with no error shown.
function storeSettings(settings: UserSettings): void {
  writeSettings(settings).catch(() => {
    // The write is lost, and nothing changes on screen.
  });
}

// The app: the Theme, the global style and Today around the shell, which
// shows the Page of the Route.
export function App({ today }: { today: Date }) {
  const [route, setRoute] = useState<Route>(START);
  const [version, setVersion] = useState<string>();
  const [timerRun, setTimerRun] = useState(false);
  // The stored Sidebar choice; undefined until the read has settled, and
  // after it when none is stored.
  const [sidebarCompact, setSidebarCompact] = useState<boolean>();
  const [settingsSettled, setSettingsSettled] = useState(false);

  // Read once at mount; a rejected read leaves the version out.
  useEffect(() => {
    readAppInfo().then(
      (info) => {
        setVersion(info.version);
      },
      () => {
        // No version line, and no error.
      },
    );
  }, []);

  // Read once at mount, with app:info; a rejected read leaves the defaults.
  useEffect(() => {
    readSettings().then(
      (settings) => {
        setRoute(settings.route ?? START);
        setSidebarCompact(settings.sidebarCompact);
        setSettingsSettled(true);
      },
      () => {
        setSettingsSettled(true);
      },
    );
  }, []);

  // The Splash stays for one loader loop, counted from mount.
  useEffect(() => {
    const timer = setTimeout(() => {
      setTimerRun(true);
    }, SPLASH_MS);
    return () => {
      clearTimeout(timer);
    };
  }, []);

  return (
    <ThemeProvider theme={theme}>
      <GlobalStyle />
      <SnackbarsProvider>
        <LoadingOverlay
          open={!(timerRun && settingsSettled)}
          variant="splash"
        />
        <AppSnackbars />
        {settingsSettled ? (
          <TodayProvider today={today}>
            <AccountsProvider>
              <CategoriesProvider>
                <AppShell
                  active={route.page}
                  version={version}
                  uncategorised={0}
                  onNavigate={(page, accountId) => {
                    const next: Route = { page, accountId: accountId ?? '' };
                    setRoute(next);
                    storeSettings({ route: next });
                  }}
                  sidebarCompact={sidebarCompact}
                  onSidebarCompactChange={(compact) => {
                    storeSettings({ sidebarCompact: compact });
                  }}
                >
                  {PAGES[route.page]}
                </AppShell>
              </CategoriesProvider>
            </AccountsProvider>
          </TodayProvider>
        ) : null}
      </SnackbarsProvider>
    </ThemeProvider>
  );
}

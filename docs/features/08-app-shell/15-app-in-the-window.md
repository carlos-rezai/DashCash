---
status: in-progress
---
# The App in the window

## Parent PRD

`prd.md`

## What to build

The thinnest end-to-end path of the shell: DashCash opens on a real screen
(plan Phase 15, without the version line, which is ticket 16; PRD "App",
Implementation Decisions "App and entry" and "Contract"; design log Q19,
Q21, Q30, Q33, Q39, A2, P1, P3, I1).

- `index.html` gains a root element and exactly one module script for the
  entry, and its **CSP** becomes `default-src 'none'; script-src 'self';
  style-src 'self' 'unsafe-inline'; img-src 'self'; font-src 'self';
  connect-src 'self'; base-uri 'none'; form-action 'none'` (Q39:
  styled-components writes its rules into a `<style>` element at run time).
- `renderer/renderer.tsx`, the entry beside `index.html`: imports the fonts
  and the styled-components theme type, reads the clock once to make
  **Today** (a `Date` at local midnight), and mounts `<App today={…} />`
  into the root element. It holds no other logic; only the **End-to-end
  tests** run it, so its lines count as uncovered **Changed lines**.
- **Contract**: `Route = { page: PageId; accountId: string }` (`''` = no
  account).
- `renderer/App/App/App.tsx` with `App.stories.tsx` (titled `App/App`):
  `App({ today }: { today: Date })`, nothing else. It renders the
  ThemeProvider with the **Theme**, `GlobalStyle`, `TodayProvider` with
  `today`, then AppShell with the **Route**'s **Page id** as `active`, the
  uncategorised count 0 (Q30), and the **Page** for the **Route**:
  `dashboard` DashboardPage, `accounts` AccountsPage, `import` ImportPage,
  `compare` ComparePage, `categories` CategoriesPage, `uncategorised`
  UncategorisedPage, `settings` SettingsPage. The **Route** is App state,
  starting at `{ page: 'dashboard', accountId: '' }`; `onNavigate(page,
  accountId?)` sets `{ page, accountId: accountId ?? '' }`. No version yet
  (ticket 16); no `sidebarCompact`, and nothing stored on
  `onSidebarCompactChange` (P3).
- Vite 8 compiles the TSX with the automatic runtime from
  `tsconfig.web.json`; no `@vitejs/plugin-react`, no router library (Q19).
- `e2e/start-app.spec.ts`, "Start the app", RED in this ticket: the page's
  **CSP** is exactly the policy above; exactly one script, of type module
  with a `src`; the Dashboard heading is shown; the **Sidebar** is styled
  (the `nav` labelled "Main" has the **Theme**'s sunken ground as its
  computed background). The check "no script in the page" goes; every
  other check stays, the eval check included.

Touches no gate file: a change that needs `tsconfig*.json`,
`playwright.config.*` or another gate file stops the builder, who reports
it. The issue-loop's agents write both the code and its tests (`CLAUDE.md`,
Tests).

## Acceptance criteria

- [x] A RED commit adds the App's **Stories** and the extended "Start the
      app", and fails on them.
- [x] App **Stories** (**Today** 26 Oct 2026): the Dashboard with its
      subtitle "Today · 26 Oct 2026 · balances include imported
      transactions only"; a click on each **Sidebar** link, Settings
      included, shows its **Page** and marks the link; no "To do" group.
- [x] `index.html` carries exactly the **CSP** above, a root element and
      one module script; no `@vitejs/plugin-react` and no router library.
- [x] End-to-end test for "Start the app" in `e2e/`: it checks the new
      **CSP**, the one module script, the Dashboard heading and the styled
      **Sidebar**, and passes against the **App build**; the eval check
      still holds.
- [x] `npm run verify:full` is green.

## Blocked by

- Blocked by `06-dashboard-page.md`
- Blocked by `07-accounts-page.md`
- Blocked by `08-import-page.md`
- Blocked by `09-compare-page.md`
- Blocked by `10-categories-page.md`
- Blocked by `11-uncategorised-page.md`
- Blocked by `12-settings-page.md`
- Blocked by `14-app-shell.md`

## User stories addressed

- User stories 25 (read once at start), 39 (the shell and the **Page**),
  40, 42, 43
- User story 64 (the **CSP**, one module script, the Dashboard)
- User story 68

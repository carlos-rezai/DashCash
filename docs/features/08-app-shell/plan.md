# Plan: 08 app-shell

> Source PRD: `prd.md`. Decisions: `design-log.md` (Q1–Q45, A1–A9,
> P1–P3). Terms in bold are defined in `docs/ubiquitous-language.md`.

## Architectural decisions

Durable decisions that apply across all phases:

- **Routes**: no URL routing and no router library (Q19). The **Route** is
  App state, `{ page: PageId; accountId: string }`, starting at
  `{ page: 'dashboard', accountId: '' }`; navigating sets
  `{ page, accountId: accountId ?? '' }`. The **App protocol** serves one
  `index.html`. Each **Page id** shows exactly one **Page**:
  `dashboard` DashboardPage, `accounts` AccountsPage, `import` ImportPage,
  `compare` ComparePage, `categories` CategoriesPage, `uncategorised`
  UncategorisedPage, `settings` SettingsPage (Q22, Q24). **Story** titles
  follow the **Layer**: `Layouts/<Name>`, `Components/<Name>`,
  `Pages/<Name>`, `App/App`, and `Test support/<name>` for the helpers.
- **IPC channels**: `app:info` (exists); `settings:read`
  (`{ request: undefined; response: UserSettings }`) and `settings:write`
  (`{ request: UserSettings; response: undefined }`), both added to
  `ChannelMap` and the runtime **Channel** list (Q36). The renderer calls
  each through one module in `renderer/api/` (`readAppInfo`,
  `readSettings`, `writeSettings`) that returns the **Bridge**'s promise;
  `renderer/types/` declares `window.dashcash: DashCashBridge` (Q38).
- **Schema**: `MIGRATIONS` gains version 1, `create the settings table`:
  `settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)`, one row per
  **User setting**, keyed by the `UserSettings` field name, its value JSON
  (Q35, A4). Values are checked in code, never in SQLite.
- **Key models** (all in `packages/contract`, Q22, Q36, A3):
  - `PAGE_IDS = ['dashboard', 'accounts', 'import', 'compare',
    'categories', 'uncategorised', 'settings'] as const`,
    `PageId = (typeof PAGE_IDS)[number]`;
  - `Route = { page: PageId; accountId: string }` (`''` = no account);
  - `UserSettings = { route?: Route; sidebarCompact?: boolean }`;
  - guards `isPageId`, `isRoute` (exactly the keys `page` and
    `accountId`), `isUserSettings` (keys only `route` and
    `sidebarCompact`, each absent, `undefined` or passing its guard).
  - Each arrives with its first user (P1): `PAGE_IDS` and `PageId` with
    the **Sidebar**, `Route` with the App in the window, the guards,
    `UserSettings` and the two **Channels** with the **User settings** in
    main.
- **Today**: a `Date` at local midnight, read once by the entry
  `renderer/renderer.tsx` and passed as `<App today={…} />`; the App
  hands it down through `TodayProvider` from `hooks/useToday/`;
  `useToday()` outside a provider throws, naming the provider. The label
  comes from `utils/formatDay/` ("26 Oct 2026", "3 Sep 2026", store.js's
  English short months, no `Intl`). **Stories** fix it at 26 Oct 2026 (Q33,
  A2).
- **Renderer placement** (Q21): `layouts/Sidebar/`, `layouts/AppShell/`,
  `layouts/PageLayout/` (no barrel); `components/SnackbarHost/`,
  `components/LoadingOverlay/` (both in `components/index.ts`);
  `pages/<Name>Page/` (no barrel); `App/App/App.tsx`; the entry
  `renderer/renderer.tsx` beside `index.html`; `hooks/useToday/`;
  `utils/formatDay/` (in `utils/index.ts`); `api/readAppInfo/`,
  `api/readSettings/`, `api/writeSettings/`; the helpers in
  `test-support/setViewport/` and `test-support/fakeBridge/`. Each
  component folder holds `Name.tsx`, `Name.styles.ts`, `Name.stories.tsx`
  (and `Name.test.tsx` only for a pure function it exports). The **Layer
  rules** stay as they are; layouts, pages and the App may import the
  **Contract**.
- **Props** (PRD, Layouts and components):
  - Sidebar: `active: PageId`, `version?`, `compact?`, `uncategorised`,
    `onNavigate(page)`, `onToggleCompact()`; a `nav` labelled "Main".
  - AppShell: `active`, `uncategorised`, `onNavigate(page, accountId?)`,
    `height?` (default `100vh`), `children`, `version?`, `sidebarCompact?`,
    `onSidebarCompactChange(compact)`; it owns the **Sidebar**'s form and
    seeds the **Sidebar choice** from `sidebarCompact` once, at mount (A1).
  - PageLayout: `title?`, `subtitle?`, `primaryAction?: { label, icon?,
    onClick }`, `children`.
  - SnackbarHost: `items: SnackbarItem[]`, `onDismiss(id)`, `inline?`.
  - LoadingOverlay: `open`, `variant?: 'overlay' | 'splash'`, `title?`,
    `message?`.
  - App: `{ today: Date }`, nothing else (A9). The seven **Pages** take no
    props in 08.
- **Styling**: every value from the **Theme**; a token the prototype uses
  and the **Theme** lacks is added with the token sheet's value. Every
  prototype class state (hover, focus-visible) is built and has a **Story**;
  a rule that changes nothing visible is left out and listed in the
  ticket's Notes (`CLAUDE.md`, Design). Copy is verbatim from the
  `.dc.html` files.
- **CSP** (Q39): from the App in the window on, `index.html` holds a root
  element, one module script for the entry, and `default-src 'none';
  script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self';
  font-src 'self'; connect-src 'self'; base-uri 'none'; form-action
  'none'`. Vite 8 compiles the TSX with the automatic runtime from
  `tsconfig.web.json`; no `@vitejs/plugin-react`.
- **Dependencies** (Q15, Q19): one new package, `chrome-devtools-mcp`, an
  exact root dev dependency, the newest release at least 14 days old on the
  day of building (1.14.0 on 2026-12-09), run from `node_modules/.bin`,
  never `npx`. No router library, no React plugin, no `.mcp.json`.
- **Test layers**:
  - **Story tests** for every layout, component, page, the App (with the
    **Fake bridge**, **Today** 26 Oct 2026, the real 1,6 s **Splash**) and
    both helpers. Hover read from the `:hover` rule, focus driven with
    `userEvent.tab()`, resting colours read inside a `pointer-events: none`
    container. A **Story** checks the visible result, never a computed
    keyword the browser may rename (phase 1's convention).
  - Vitest unit tests for the **Contract** guards and **Channel** list, the
    **Migration**, the settings modules in `main/db/` against in-memory
    `node:sqlite`, `startApp`'s wiring with the fake Electron, `formatDay`,
    `useToday` outside a provider, and the three `api/` modules against a
    stubbed **Bridge**.
  - Gate tests in `gates/renovate/` and the new `gates/devtoolsMcp/`; both
    run in **Verify** and the **Mutation run**; the Renovate gate module is
    mutated (**Break threshold** 83).
  - **End-to-end tests**: "Start the app" extended (phases 15 and 17); one
    new **User flow**, "Reopen on the last page" (phase 20). Phases that
    change a flow finish with `npm run verify:full`.
  - The entry `renderer.tsx` holds no logic; only the **End-to-end tests**
    run it, so its few lines count as uncovered **Changed lines**.
- **Gate files the phases name** (Q45): `gates/renovate/renovate.ts` and
  `gates/renovate/renovate.test.ts` (phase 2); the new
  `gates/devtoolsMcp/devtoolsMcp.test.ts` (phase 3). Not gate files:
  `renovate.json`, the `package.json` and `package-lock.json` pins, the
  stories, `docs/conventions.md`, `index.html`, `e2e/`. Phase 21 changes
  `.claude/` and is built by the human. So `/feature-pipeline` pauses for
  the human's `go` after planning (story 67).
- **Stop and report**: a licence outside the **License allowlist**, an open
  **Advisory**, a gate file no phase names, a change to `.claude/`, a
  prototype rule that seems to need styling it lacks, or a **Verify**
  failure outside the phase's files.
- The same agents write the code and its tests through the issue-loop's
  RED and GREEN steps; every phase says so in its ticket (story 68,
  `CLAUDE.md`, Tests).

---

## Phase 1: YearTable's label check on the layout

**User stories**: 1, 2, 3, 4, 5, 6, 68

### What to build

YearTable's header-label **Story** stops comparing the computed keyword
`justify-content` with `flex-end` / `flex-start`. With the story's
existing `box()` helper it measures the label and its header cell: for a
right-aligned column, the label's right edge equals the cell's content-box
right edge (its right edge minus its right border and padding); for a
left-aligned column, the left edges; within `toBeCloseTo(…, 1)`. The
label's other checks (`inline-flex`, centred items, the dot gap, the dot
first) stay as they are; no other story changes; `YearTable.styles.ts`
keeps both `justify-content` rules, 1:1 with `YearTable.dc.html`.

The ticket changes a test, not behaviour, so its RED is a removal run
(Q7, Q8): the tdd-writer commits the rewritten check, shows it failing with
every column's `$align` mapped to left (the `th`'s `text-align` and the
label's `justify-content`), reports that output, restores the code and
confirms `git status --porcelain` is empty. The GREEN commit adds the
convention to `docs/conventions.md`, Test layers, after the font check:
"A story checks the visible result, such as an element's position, size or
colour, never a computed CSS keyword the browser may rename: compare a
label's edge with its cell's, not `justify-content` with `flex-end`
(Chromium 159 reports `flow-end`)."

### Acceptance criteria

- [ ] No **Story** reads `justifyContent`; the label check compares the
      label's edge with its cell's content edge for every column.
- [ ] The removal run (both alignment rules mapped to left) fails the check
      for the right-aligned columns; its output is in the ticket's RED
      report; afterwards `git status --porcelain` is empty.
- [ ] `HeadLabel` keeps `justify-content: flex-end | flex-start`; the
      ticket's Notes say which rule alone the new check catches.
- [ ] The label's other assertions are unchanged; no other story changes.
- [ ] `docs/conventions.md` holds the convention line at the named place.
- [ ] Playwright stays at 1.64.1.
- [ ] `npm run verify` is green.

---

## Phase 2: Renovate group titles in lower case

**User stories**: 7, 8, 9, 10, 11, 67, 68

### What to build

Every group rule in `renovate.json` sets `commitMessageTopic` to exactly
its `groupName`: `npm dependencies`, `github actions`, `node`, so the
titles read `chore: [supply-chain] update npm dependencies`, `… update
github actions` and `… update node`, whichever topic Renovate takes.

`findRenovateViolations(config, commitConfig, nodeVersion)` keeps its
signature. The rule "a group rule sets no commitMessageTopic" goes; in its
place a group rule whose `commitMessageTopic` is missing, not a string or
different from its `groupName` fails with `a group rule sets
commitMessageTopic to its groupName`. The title assembly takes the rule's
own topic, and every group's assembled title (prefix, action, topic,
extra, suffix) is linted through `findTitleViolations` with the config
`loadCommitConfig` loads, the one `check:commits` uses. Lockfile
maintenance and vulnerability alerts stay as they are.

### Acceptance criteria

- [ ] A RED commit adds the gate tests and fails on them: the committed
      `renovate.json` has no group topics; a sample whose node group's topic
      is `Node.js` is not reported today.
- [ ] Each of the three group rules has `commitMessageTopic` equal to its
      lower-case `groupName`.
- [ ] The gate fails a group rule whose topic is missing, not a string or
      differs from its `groupName`, with the message above.
- [ ] A group whose topic is `Node.js` fails `subject-case` through the
      `check:commits` commitlint config; the committed config passes.
- [ ] The "no `commitMessageTopic`" test is gone; lockfile maintenance and
      vulnerability alert tests are unchanged.
- [ ] The ticket's Notes ask the human to check after the merge that
      Renovate retitles #15 to `chore: [supply-chain] update node`.
- [ ] The **Mutation score** stays at or above the **Break threshold** of
      83.
- [ ] `npm run verify` is green.

---

## Phase 3: The DevTools MCP, pinned and smoke-tested

**User stories**: 12, 13, 14, 15, 67, 68

### What to build

`chrome-devtools-mcp` joins the root as an exact dev dependency at the
newest release at least 14 days old on the day of building. The new gate
folder `gates/devtoolsMcp/` holds only its test: it starts
`node_modules/.bin/chrome-devtools-mcp --browser-url=http://127.0.0.1:9222
--no-usage-statistics` with `CHROME_DEVTOOLS_MCP_NO_USAGE_STATISTICS=1` and
`CHROME_DEVTOOLS_MCP_NO_UPDATE_CHECKS=1`, sends `initialize` and
`tools/list` over stdio, expects `take_snapshot`, `take_screenshot`,
`list_console_messages`, `evaluate_script`, `navigate_page`, `click` and
`resize_page` among the tools, and ends the process. No browser starts and
nothing leaves the machine. `README.md`'s debug-port line names the
**DevTools MCP**, run from `node_modules/.bin` with usage statistics and
update checks off.

### Acceptance criteria

- [ ] A RED commit adds the smoke test and fails on it (the package is not
      installed).
- [ ] `chrome-devtools-mcp` is pinned exactly in the root `package.json`;
      the version and its publish date are in the ticket's Notes; every
      licence the lockfile gains is on the **License allowlist**;
      `check:licenses` and `check:audit` pass.
- [ ] The smoke test passes, starts no browser, uses no network, and leaves
      no process behind; it never calls `npx`.
- [ ] No `.mcp.json` and no other new dependency.
- [ ] The README line names the **DevTools MCP** and its flags.
- [ ] `npm run verify` is green.

---

## Phase 4: Shared story helpers

**User stories**: 16, 17, 18, 68

### What to build

Two helpers in `renderer/test-support/`, each proved by its own **Story**,
as `readComputedColour` is:

- `setViewport(width, height): Promise<void>` sizes the story window and
  resolves once `window.innerWidth` and `innerHeight` follow. The mechanism
  is the builder's, provided the **Story tests** and the Storybook UI both
  still load.
- `installFakeBridge(handlers): FakeBridge` sets `window.dashcash` to a
  **Bridge** whose `invoke` calls the story's handler for the **Channel**
  with the request: a value or a promise answers (a promise that never
  settles keeps the request pending), a throw rejects, a **Channel** without
  a handler rejects naming it. `FakeBridge.requests` lists every
  `{ channel, request }` in order; each install replaces the previous one.
  It is typed by the **Contract**'s `ChannelMap`.

### Acceptance criteria

- [ ] A RED commit adds both helpers' **Stories** and fails on them.
- [ ] The `setViewport` **Story** shows `innerWidth` and `innerHeight`
      following two different sizes, one above and one below 1200 px.
- [ ] The **Fake bridge** **Story** shows an answer, a pending request, a
      handler that throws, a **Channel** without a handler (the rejection
      names it), the recorded requests in order, and a second install
      replacing the first.
- [ ] Neither helper is imported by **Shipping code** (`lint:deps`).
- [ ] `npm run verify` is green.

---

## Phase 5: PageLayout

**User stories**: 19, 20, 21, 68

### What to build

The PageLayout **Layout**, 1:1 with `PageLayout.dc.html`: a column with
`--space-6` gaps; the existing PageHeader with the title and subtitle only
when the title is non-empty, holding a primary Button (label, optional
icon, click handler) when `primaryAction` is given; then the children. An
empty title or subtitle counts as absent.

### Acceptance criteria

- [ ] A RED commit adds the **Stories** and fails on them.
- [ ] **Stories**: title and subtitle, title only, no title (no header), an
      empty title (no header), a primary action with and without icon (the
      click reaches the handler), the children below the header
      `--space-6` apart.
- [ ] Every value comes from the **Theme**; every prop and style rule has a
      **Story** that fails without it.
- [ ] `npm run verify` is green.

---

## Phase 6: DashboardPage and Today

**User stories**: 22, 23, 25 (the provider and the label), 68

### What to build

The first **Page** and **Today**. `hooks/useToday/` exports
`TodayProvider({ today, children })` and `useToday(): Date`, which throws
outside a provider, naming it. `utils/formatDay/` writes a day as "26 Oct
2026": the day of the month without a leading zero, store.js's English
short month, the year. DashboardPage renders PageLayout titled "Dashboard"
with the subtitle "Today · {formatDay(today)} · balances include imported
transactions only", nothing else. Its **Story** wraps it in a
`TodayProvider` fixed at 26 Oct 2026.

### Acceptance criteria

- [ ] A RED commit adds the unit tests and the **Story** and fails on them.
- [ ] `formatDay` unit tests: "26 Oct 2026", "3 Sep 2026" (no leading zero,
      "Sep", not "Sept"), every month's short name from store.js.
- [ ] `useToday` outside a provider throws an error naming
      `TodayProvider`.
- [ ] The **Story** shows the heading "Dashboard" and the subtitle exactly
      "Today · 26 Oct 2026 · balances include imported transactions only".
- [ ] `npm run verify` is green.

---

## Phase 7: AccountsPage

**User stories**: 24 (Accounts), 68

### What to build

AccountsPage renders PageLayout titled "Accounts" with the subtitle "Each
account has a balance today, a type that decides its projection, and an
optional monthly goal.", nothing else; its `accountId`, detail state and
`onNavigate` arrive with 09 and 17 and are listed in the ticket's Notes.

### Acceptance criteria

- [ ] A RED commit adds the **Story** and fails on it.
- [ ] The **Story** shows the title and subtitle verbatim from
      `AccountsPage.dc.html`.
- [ ] `npm run verify` is green.

---

## Phase 8: ImportPage

**User stories**: 24 (Import), 68

### What to build

ImportPage renders PageLayout titled "Import" with the subtitle "Bring in a
bank CSV. Duplicates are skipped, rows without a category never block the
import.", nothing else; `initialStep`, `initialAccount` and the wizard
arrive with 12–14 and are listed in the ticket's Notes.

### Acceptance criteria

- [ ] A RED commit adds the **Story** and fails on it.
- [ ] The **Story** shows the title and subtitle verbatim from
      `ImportPage.dc.html`.
- [ ] `npm run verify` is green.

---

## Phase 9: ComparePage

**User stories**: 24 (Compare), 68

### What to build

ComparePage renders PageLayout titled "Compare" with the subtitle
"Spending per category, side by side. Only variable spending can be saved
on.", nothing else; the CompareTable arrives with 20.

### Acceptance criteria

- [ ] A RED commit adds the **Story** and fails on it.
- [ ] The **Story** shows the title and subtitle verbatim from
      `ComparePage.dc.html`.
- [ ] `npm run verify` is green.

---

## Phase 10: CategoriesPage

**User stories**: 24 (Categories), 68

### What to build

CategoriesPage renders PageLayout titled "Categories" with the subtitle
"Categories with colour and usage, and the one rule list that fills
them.", nothing else; the column grid, CategoryList and RuleList arrive
with 10 and 11 and are listed in the ticket's Notes.

### Acceptance criteria

- [ ] A RED commit adds the **Story** and fails on it.
- [ ] The **Story** shows the title and subtitle verbatim from
      `CategoriesPage.dc.html`.
- [ ] `npm run verify` is green.

---

## Phase 11: UncategorisedPage

**User stories**: 24 (Uncategorised), 68

### What to build

UncategorisedPage renders PageLayout titled "Uncategorised" with the
subtitle "Rows saved without a category during import, across all
accounts.", nothing else; the UncategorisedList arrives with 15.

### Acceptance criteria

- [ ] A RED commit adds the **Story** and fails on it.
- [ ] The **Story** shows the title and subtitle verbatim from
      `UncategorisedPage.dc.html`.
- [ ] `npm run verify` is green.

---

## Phase 12: SettingsPage

**User stories**: 24 (Settings), 68

### What to build

SettingsPage renders PageLayout titled "Settings" with the subtitle
"Reminders, updates, bank profiles and your local data.", nothing else;
the grid and its settings cards arrive with 21, 23 and 24 and are listed in
the ticket's Notes.

### Acceptance criteria

- [ ] A RED commit adds the **Story** and fails on it.
- [ ] The **Story** shows the title and subtitle verbatim from
      `SettingsPage.dc.html`.
- [ ] `npm run verify` is green.

---

## Phase 13: Sidebar

**User stories**: 26, 27, 28, 29, 30, 31, 32, 33, 68

### What to build

The **Sidebar** **Layout**, 1:1 with `Sidebar.dc.html` and SPEC §3/§4,
built from Logo, NavItem (with its `compact`) and Icon. The **Contract**
gains `PAGE_IDS` and `PageId` (P1), which `active` and `onNavigate` use.

Expanded: 208 px on the sunken ground with a right hairline, the full Logo,
"Version x.y.z" under it aligned with the wordmark when a version is given;
a `nav` labelled "Main" with Dashboard (`dashboard`), Accounts (`wallet`),
Import (`upload`), Compare (`columns`), Categories (`tags`), the current one
marked; the "To do" group with Uncategorised (`inbox`) and its warning
badge only while `uncategorised` is above 0; at the bottom Settings, then
the 38 px icon-only toggle, `chevronLeft` "Collapse sidebar" as its title
and accessible name, with the prototype's hover fill and ink. The **Rail**
(`compact`): 64 px, the logo mark (28 px), icon-only links with their names
as tooltips, the count as a corner badge, the "To do" kicker hidden, the
toggle `chevronRight` "Expand sidebar"; Settings and the toggle keep their
place. The width animates in 180 ms. A click on a link calls
`onNavigate(page)`; the toggle calls `onToggleCompact()`.

### Acceptance criteria

- [ ] A RED commit adds the **Contract** test for `PAGE_IDS` and the
      **Stories**, and fails on them.
- [ ] `PAGE_IDS` holds exactly the seven **Page ids** in Q22's order;
      `PageId` is derived from it.
- [ ] **Stories**: expanded and **Rail**; with and without the version (an
      empty version counts as absent); with and without uncategorised rows;
      each link active and Settings active; the toggle's hover rule (read
      from `:hover`) and focus ring (driven by `userEvent.tab()`); every link
      and the toggle reachable by Tab; the toggle's name in both forms; the
      width transition.
- [ ] A click on each link reports its **Page id**; the toggle reports once.
- [ ] Every value comes from the **Theme**; every prop and style rule has a
      **Story** that fails without it.
- [ ] `npm run verify` is green.

---

## Phase 14: AppShell

**User stories**: 34, 35, 36, 37, 38, 68

### What to build

The **App shell** **Layout**, 1:1 with `AppShell.dc.html` and SPEC §3: a
grid that always reserves only the 64 px **Rail**; the **Sidebar**
absolutely positioned on top (z 20), 208 px with `--shadow-lg` when
expanded, so it overlays the content and never moves it; width and shadow
animate in 180 ms; the main column scrolls on its own with
`overflow-anchor: none`, its content column centred, at most 1320 px wide,
padding 24 / 24 / 48 px; `min-height` 600 px; height from `height`
(default `100vh`).

AppShell owns the **Sidebar**'s form (A1): without a **Sidebar choice** it
is a **Rail** below a 1200 px window and follows resizes; the choice is
seeded from `sidebarCompact` at mount; the toggle makes the opposite of the
form shown the choice, for good, and reports it through
`onSidebarCompactChange(compact)`. A change of `active` sets the main
column's `scrollTop` to 0. It passes `active`, `version`, `uncategorised`
and `onNavigate` to the **Sidebar**. Its **Stories** size the window with
`setViewport`.

### Acceptance criteria

- [ ] A RED commit adds the **Stories** and fails on them.
- [ ] **Stories**: above and below 1200 px without a choice; a resize across
      1200 px switches the form; a stored choice either way holds against
      the width; the toggle sets and reports the choice, which then holds
      across a resize; the expanded **Sidebar** overlays the content (the
      content's left edge does not move) with the shadow; the main column
      scrolls and resets to the top when `active` changes; the content
      column's width cap and padding; `overflow-anchor: none`.
- [ ] Every value comes from the **Theme**; every prop and style rule has a
      **Story** that fails without it.
- [ ] `npm run verify` is green.

---

## Phase 15: The App in the window

**User stories**: 25 (read once at start), 39, 40, 41, 42, 43, 64 (the
**CSP**, one module script, the Dashboard, the version line), 68

### What to build

The thinnest end-to-end path of the shell: DashCash opens on a real
screen. `index.html` gains a root element, one module script for
`renderer/renderer.tsx`, and the **CSP** with `style-src 'self'
'unsafe-inline'`. The entry imports the fonts and the theme type, reads
the clock once to make **Today**, and mounts `<App today={…} />`; it holds
no other logic. The **Contract** gains `Route` (P1); `renderer/types/`
declares `window.dashcash`; `api/readAppInfo/` calls `app:info`.

`App({ today })` renders the ThemeProvider with the **Theme**,
`GlobalStyle`, `TodayProvider`, then AppShell with the **App version**,
the **Route**'s **Page id**, the uncategorised count 0 and the **Page**
for the **Route**. The **Route** lives in App state, starting at the
Dashboard; a click on a link shows its **Page** and marks the link. A
failed `app:info` leaves the version out without an error. Until phase 20
the App passes no `sidebarCompact` and stores nothing on
`onSidebarCompactChange` (P3).

"Start the app" (RED in this phase) checks the new **CSP**, exactly one
script, of type module with a `src`, the Dashboard heading, the **Sidebar**
styled (its computed background is the **Theme**'s sunken ground) and,
with the **Sidebar** expanded (pressing "Expand sidebar" first if it starts
as a **Rail**, A6), "Version" with the desktop manifest's version. Every
other existing check stays; "no script in the page" goes.

### Acceptance criteria

- [ ] A RED commit adds the App's **Stories**, the `readAppInfo` unit test
      and the extended "Start the app", and fails on them.
- [ ] App **Stories** (with the **Fake bridge** and **Today** 26 Oct 2026):
      the Dashboard with its subtitle and the version line; a click on each
      link shows its **Page** and marks the link; a rejecting `app:info`
      shows no version line and no error; no "To do" group.
- [ ] `readAppInfo` returns the **Bridge**'s promise for `app:info`.
- [ ] `index.html` carries exactly the **CSP** above, a root element and one
      module script; no `@vitejs/plugin-react` and no router library.
- [ ] "Start the app" passes against the App build; the eval check still
      holds.
- [ ] `npm run verify:full` is green.

---

## Phase 16: LoadingOverlay

**User stories**: 44 (the splash variant), 46, 47, 48, 68

### What to build

The LoadingOverlay **Component**, 1:1 with `LoadingOverlay.dc.html` and
SPEC (Loaders), in `components/index.ts`. Nothing renders while `open` is
false. `splash`: a full-screen ground (z 80) with the 72 px draw Loader,
the "DashCash" wordmark (heading font, 28 px, 600) and the title (13 px,
muted), falling back to "Opening your accounts…". `overlay` (the default):
the backdrop (z 70) with a raised panel holding the 48 px Loader, the title
(14 px), falling back to "Working…", and the optional message (12 px,
faint). Both are `role="status"` named by their title; the Loader's
`delay` is 0; an empty title or message counts as absent.

### Acceptance criteria

- [ ] A RED commit adds the **Stories** and fails on them.
- [ ] **Stories**: closed (nothing rendered); overlay with and without
      message; overlay with a given title and with the fallback; splash
      with the fallback and with a given title; an empty title showing the
      fallback; an empty message leaving no message element; each announced
      as a status named by its title.
- [ ] Every value comes from the **Theme**; a z-index the **Theme** lacks
      is added with the token sheet's value; every prop and style rule has
      a **Story** that fails without it.
- [ ] `npm run verify` is green.

---

## Phase 17: The Splash at start

**User stories**: 44, 45 (one loader loop), 64 (after the **Splash**), 68

### What to build

The App shows the LoadingOverlay as the **Splash** at start: at mount it
starts a 1,6 s timer and closes the **Splash** when it has run;
`DashCash.dc.html`'s 4 s fallback is left out (Q31). The shell renders
under it from the start; the wait for the **User settings** arrives in
phase 20 (P2). "Start the app" waits for the **Splash**
(`role="status"` "Opening your accounts…") to go before its shell checks.

### Acceptance criteria

- [ ] A RED commit adds the App **Stories** and the "Start the app" change,
      and fails on them.
- [ ] App **Stories**: the **Splash** is shown at start with the wordmark
      and "Opening your accounts…", and is gone after the real 1,6 s (a
      find with a timeout above 1,6 s, A9); the App gets no prop for tests.
- [ ] "Start the app" passes against the App build.
- [ ] `npm run verify:full` is green.

---

## Phase 18: SnackbarHost

**User stories**: 49, 50, 51, 52, 53, 68

### What to build

The **Snackbar host** **Component**, 1:1 with `SnackbarHost.dc.html` and
SPEC §3, in `components/index.ts`, with `SnackbarItem` (`id`, `tone`,
`title`, `message?`, `icon?`, `loading?`, `actionLabel?`, `actionIcon?`,
`onAction?`, `secondaryLabel?`, `onSecondary?`, `dismissOnAction?`). Fixed
24 px from the bottom right (z 60), 400 px wide and at most `100vw − 48px`;
the last three items in list order, newest at the bottom, 10 px apart, each
the existing Snackbar in a wrapper that takes the pointer while the host
does not; `inline` places it in the flow. The action calls `onAction`, then
`onDismiss(id)` unless `dismissOnAction` is false; the secondary action
calls `onSecondary` and dismisses; close dismisses. The host is labelled
"Notifications". No store, no `notify`, and the App does not render it
(Q40).

### Acceptance criteria

- [ ] A RED commit adds the **Stories** and fails on them.
- [ ] **Stories**: empty; one; three; more than three (only the newest three,
      newest at the bottom); the action with and without `dismissOnAction:
      false`; the secondary action; close; `loading` passed on; inline; the
      width cap below 448 px (with `setViewport`); a click on the space
      around the stack reaching the page behind it; the "Notifications"
      label.
- [ ] Every value comes from the **Theme**; every prop and style rule has a
      **Story** that fails without it.
- [ ] `npm run verify` is green.

---

## Phase 19: User settings in main

**User stories**: 54, 55, 56, 57, 58, 59, 68

### What to build

The **User settings** from the **Contract** to the **Database**. The
**Contract** gains `UserSettings`, `isPageId`, `isRoute`,
`isUserSettings` and the **Channels** `settings:read` and `settings:write`
in `ChannelMap` and the runtime list. `MIGRATIONS` gains version 1, `create
the settings table`. `main/db/readUserSettings/` reads every row and keeps
those whose key is `route` or `sidebarCompact` and whose value parses as
JSON and passes that key's guard. `main/db/writeUserSettings/` throws,
writing nothing, unless the request passes `isUserSettings`; otherwise it
upserts each present key as JSON in one transaction. `startApp` keeps the
opened **Database** and registers both handlers beside `app:info`; a
handler that throws rejects the page's promise, as today.

### Acceptance criteria

- [ ] A RED commit adds the unit tests and fails on them.
- [ ] Guard tests: `isPageId` for each **Page id** and others; `isRoute`
      with exactly `page` and `accountId` (`''` accepted), extra or missing
      keys refused; `isUserSettings` with each key absent, `undefined`,
      valid or invalid, and an unknown key refused. The **Channel** list
      holds `app:info`, `settings:read`, `settings:write`.
- [ ] **Migration** tests: a new database has the settings table at version
      1; an existing version-0 database migrates.
- [ ] `readUserSettings` against in-memory `node:sqlite`: valid rows read;
      invalid, non-JSON and unknown rows left out; an empty table reads `{}`.
- [ ] `writeUserSettings`: a refused request writes nothing; only the given
      keys change; a key holding `undefined` writes nothing; the write is
      one transaction.
- [ ] `startApp` with the fake Electron registers the three handlers on the
      opened **Database**.
- [ ] `npm run verify` is green.

---

## Phase 20: Persisted Route and Sidebar choice

**User stories**: 45 (until the **User settings** are read), 60, 61, 62,
63, 68

### What to build

The App reads and writes its **User settings**: `api/readSettings/` and
`api/writeSettings/` call their **Channels**. At mount the App reads
`app:info` and `settings:read` at once; the shell renders once the read has
settled, under the **Splash**, with the stored **Route** and the stored
**Sidebar choice** as `sidebarCompact`; the **Splash** closes when its
timer has run and the read has settled (P2). A failed read leaves the
Dashboard and the automatic **Rail**. Navigating writes `{ route }`, the
toggle writes `{ sidebarCompact }`; a failed write is ignored.

The **App fixture** gains `relaunch(): Promise<{ app, window }>` (A7). The
new **User flow** `e2e/reopen-last-page.spec.ts`, "Reopen on the last
page": after the **Splash**, click Import, press the toggle once and note
the form it chose (A6), relaunch on the same **Data folder**, and expect the
Import heading, its link marked current, and the chosen form.

### Acceptance criteria

- [ ] A RED commit adds the App **Stories**, the two `api/` unit tests and
      the new **End-to-end test**, and fails on them.
- [ ] App **Stories** (with the **Fake bridge**): a stored **Route** opens
      its **Page**; a stored choice either way sets the form; the **Splash**
      stays while `settings:read` is pending past 1,6 s and nothing renders
      behind it; a rejecting read shows the Dashboard and the automatic
      form; navigation and the toggle record `settings:write` requests with
      exactly `{ route }` and `{ sidebarCompact }`; a rejecting write changes
      nothing visible.
- [ ] `relaunch` keeps the environment and **Data folder**; teardown closes
      the last app, then deletes the folder; "Start the app"'s closing
      checks still hold.
- [ ] "Reopen on the last page" and "Start the app" pass against the App
      build.
- [ ] `npm run verify:full` is green.

---

## Phase 21: The reviewer's DevTools MCP tools (built by the human)

**User stories**: 65, 66

### What to build

A `.claude/` change the human builds by hand, numbered last; no agent
builds it and no ticket approves it. `.claude/agents/reviewer.md` gains the
`chrome-devtools` tools; the review prompts say that the human starts `npm
run dev` before a run, that the reviewer uses the tools on the running app
when they are available and says so in one line when not, and that a
missing app never blocks a review. The wording and the server's flags (the
pinned binary from `node_modules/.bin`, usage statistics and update checks
off, `--browser-url` on the **Debug port**) are the human's.

### Acceptance criteria

- [ ] The reviewer's agent file lists the `chrome-devtools` tools the smoke
      test checks.
- [ ] The review prompts carry the three rules above.
- [ ] No `.mcp.json` is committed.
- [ ] The human marks the ticket `done`.

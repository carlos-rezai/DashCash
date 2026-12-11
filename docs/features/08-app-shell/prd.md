# PRD: 08 app-shell

> Source: `design-log.md` (Grill-me, 2026-12-09, Q1–Q45; Assumptions from
> write-a-prd, A1–A9). Terms in bold are defined in
> `docs/ubiquitous-language.md`.

## Problem Statement

Features 01 to 07 built the gates, the desktop shell and the design system,
yet the window still shows an empty page: no React renders in it. The
**Theme**, 13 **Primitives** and 12 **Components** exist only in
**Stories**; `App/`, `layouts/`, `pages/` and `features/` are empty. Every
later feature needs somewhere to put its screen: a **Page** to land on, a
**Sidebar** to reach it, and a **Route** that survives a restart.

Two breakages block the open **Renovate PRs** before anything else can
land on top of them:

- YearTable's label check compares the computed keyword
  `justify-content: flex-end`. Chromium 159, which Playwright 1.65 brings
  (Renovate PR #16), reports it as `flow-end`, so the **Story test** fails
  although nothing visible changed.
- `renovate.json`'s Node group produces the title `chore: [supply-chain]
  update Node.js` (PR #15). `check:commits` rejects it because the subject
  must be lower case, and the Renovate gate did not see it coming: it
  assumes a group's topic is its `groupName`, while Renovate took its own
  topic for the node dependency.

And the reviewer can look at **Stories** through the **Storybook MCP**, but
not at the running app.

## Solution

Row 08 of `docs/feature-checklist.md`, in this order (design log Q5,
Implementation Plan):

1. **YearTable's label check on the layout.** The check compares the
   label's edge with its header cell's content edge instead of a computed
   keyword, shown failing without the alignment; `docs/conventions.md`
   gains the rule that a **Story** checks the visible result, never a
   computed CSS keyword the browser may rename.
2. **Renovate group titles in lower case.** Every group rule sets its
   topic to its lower-case `groupName`; the Renovate gate requires it and
   lints every group's assembled commit message with the commitlint config
   of `check:commits`.
3. **The DevTools MCP**, `chrome-devtools-mcp`, pinned as a root dev
   dependency and smoke-tested without a browser or the network.
4. **Shared story helpers**: `setViewport` and the **Fake bridge**.
5. **The app-shell, one component per ticket**: PageLayout; the seven
   empty **Pages**; the **Sidebar**; the **App shell**; the App in the
   window; the LoadingOverlay; the **Splash**; the **Snackbar host**; the
   **User settings** in the **Main process**; the persisted **Route** and
   **Sidebar choice**.
6. **The reviewer's DevTools MCP tools**, a `.claude/` ticket the human
   builds, numbered last.

After this feature the app opens on a **Splash** for one loader loop, then
shows the **App shell** 1:1 with `DashCash.dc.html`: the **Sidebar** with
the logo, the App version, the five page links, Settings and the collapse
toggle, and an empty **Page** with its title and subtitle for every **Page
id**. The **Route** and the **Sidebar choice** are **User settings** in the
**Database**, so the app reopens where the user left it.

## User Stories

**YearTable's label check**

1. As the repository owner, I want YearTable's label check to compare where
   the label sits, its right edge at the right edge of the header cell's
   content box for a right-aligned column and its left edge at the left
   edge for a left-aligned one, so that the **Story test** passes on every
   Chromium that draws the same table.
2. As the repository owner, I want the label's other checks (`inline-flex`,
   centred items, the dot gap, the dot first) kept, so that only the
   renamed keyword's assertion changes.
3. As the repository owner, I want the new check shown failing with the
   header's alignment removed, then the change undone and the tree clean,
   so that I know it catches a misplaced label.
4. As the repository owner, I want `justify-content: flex-end` and
   `flex-start` kept in YearTable's styles, so that the header stays 1:1
   with `YearTable.dc.html`, and the ticket's Notes to say which rule alone
   the new check catches.
5. As a developer, I want `docs/conventions.md` to say that a **Story**
   checks the visible result, such as a position, size or colour, never a
   computed CSS keyword the browser may rename, so that no later story
   breaks on a browser upgrade the same way.
6. As the repository owner, I want no other **Story** rewritten in this
   feature, so that the change stays the one the description names.

**Renovate group titles**

7. As the repository owner, I want every group rule in `renovate.json` to
   set `commitMessageTopic` to exactly its `groupName`, both lower case, so
   that the titles read `chore: [supply-chain] update npm dependencies`,
   `… update github actions` and `… update node`, whichever topic Renovate
   takes.
8. As the repository owner, I want the Renovate gate to fail a group rule
   whose `commitMessageTopic` is missing, not a string or different from its
   `groupName`, so that a group can no longer fall back to Renovate's topic
   for one of its dependencies.
9. As the repository owner, I want the gate to assemble every group's
   commit message from the prefix, action, the rule's topic, extra and
   suffix and lint it with the config `check:commits` loads, so that a
   topic such as `Node.js` fails `subject-case` in **Verify**, not on the
   **Renovate PR**.
10. As the repository owner, I want the rule "a group rule sets no
    `commitMessageTopic`" removed and lockfile maintenance and vulnerability
    alerts left as they are, so that only the groups change.
11. As the repository owner, I want to check after the merge that Renovate
    retitles #15 to `chore: [supply-chain] update node`, so that I know the
    real title follows the config.

**The DevTools MCP**

12. As the repository owner, I want `chrome-devtools-mcp` pinned exactly as
    a root dev dependency at the newest release at least 14 days old on the
    day of building, so that it follows the **Release age** rule.
13. As the repository owner, I want a smoke test that starts the pinned
    server with usage statistics and update checks off, speaks MCP over
    stdio and finds the tools a reviewer needs, so that I know the package
    works before the reviewer relies on it.
14. As the user, I want the smoke test to start no browser and send nothing
    off the machine, so that nothing about the project leaves it.
15. As a developer, I want the README's debug-port line to name the
    **DevTools MCP**, run from `node_modules/.bin` with usage statistics and
    update checks off, so that I can attach it to `npm run dev`.

**Shared story helpers**

16. As a developer, I want `setViewport(width, height)` in `test-support/`,
    so that a **Story** can show the **App shell** above and below 1200 px
    and the **Snackbar host**'s width cap.
17. As a developer, I want a **Fake bridge** that answers each **Channel**
    from the story's handlers, records every request and rejects where
    told, so that the App's **Stories** and every later **Feature
    component** run without the **Main process**.
18. As a developer, I want each helper proved by its own **Story**, so that
    a broken helper fails where it lives and not in every story using it.

**PageLayout**

19. As the user, I want every **Page** to open with its title and subtitle
    in the PageHeader and its content below, `--space-6` apart, so that
    every screen reads the same way.
20. As the user, I want no header when a **Page** has no title, so that a
    **Page** can fill itself.
21. As a developer, I want PageLayout to show a primary Button in the header
    when given a `primaryAction` with label, optional icon and click
    handler, so that a later **Page** can offer one, as the inventory shows.

**Empty pages and Today**

22. As the user, I want the Dashboard titled "Dashboard" with the subtitle
    "Today · 26 Oct 2026 · balances include imported transactions only",
    showing **Today**, so that I know which day the numbers mean.
23. As the user, I want the date written in English with a short month,
    "26 Oct 2026", so that it matches every other date in the app.
24. As the user, I want Accounts, Import, Compare, Categories, Uncategorised
    and Settings each to show their title and subtitle verbatim from the
    prototype, so that every link leads somewhere real.
25. As a developer, I want **Today** read once at start and handed down by a
    provider, fixed at 26 Oct 2026 in **Stories**, so that no story depends
    on the day it runs.

**Sidebar**

26. As the user, I want the **Sidebar** on the sunken ground with a right
    hairline, 208 px wide with the full logo, so that the navigation stands
    apart from the content.
27. As the user, I want "Version x.y.z" under the logo, aligned with the
    wordmark, when the **Sidebar** is expanded and the version is known, so
    that I know which DashCash I run.
28. As the user, I want links to Dashboard, Accounts, Import, Compare and
    Categories with their icons, the current one marked, so that I can move
    between the main screens.
29. As the user, I want a "To do" group with Uncategorised and a warning
    badge only while the count is above 0, so that it shows only when there
    is something to do.
30. As the user, I want Settings at the bottom, then an icon-only toggle
    named "Collapse sidebar" or "Expand sidebar", so that I can make room
    for the content.
31. As the user, I want the **Rail** to show the logo mark and icon-only
    links with their names as tooltips and the count as a corner badge, so
    that I can still navigate when it is narrow.
32. As the user, I want Settings and the toggle to keep their place in both
    forms, and the width to animate in 180 ms, so that nothing jumps.
33. As a keyboard user, I want every link and the toggle reachable with Tab
    and shown with the focus ring, and the toggle's hover fill and ink as in
    the prototype, so that the **Sidebar** works without a mouse.

**App shell**

34. As the user, I want the **App shell** to reserve only the **Rail**'s
    64 px and lay the expanded **Sidebar** over the content with a shadow,
    so that expanding it never moves what I am reading.
35. As the user, I want the **Sidebar** to be a **Rail** automatically below
    a 1200 px window and to follow resizes, so that a small window keeps its
    content.
36. As the user, I want the toggle to make my choice stick from then on,
    whatever the window's width, so that the **Sidebar** stays as I left it.
37. As the user, I want the main column to scroll on its own, centred at
    most 1320 px wide with 24 / 24 / 48 px padding, and to start at the top
    whenever I change **Page**, so that a new **Page** never opens halfway
    down.
38. As the user, I want opening a row or accordion never to shove the rows
    above it (`overflow-anchor: none`), so that what I clicked stays put.

**App**

39. As the user, I want the app window to show the **App shell** with the
    **Page** of the current **Route** and the App version under the logo,
    so that DashCash finally opens on a real screen.
40. As the user, I want a click on a link to show its **Page** and mark the
    link, so that I always know where I am.
41. As the user, I want the version line left out when the version cannot
    be read, without an error, so that a failed read never blocks the app.
42. As the user, I want the **Sidebar**'s "To do" group hidden until there
    are uncategorised rows, so that 08 shows nothing to do while there are
    no transactions.
43. As the user, I want the shell styled although the window's **CSP**
    holds, with styles allowed inline and scripts still only from the app,
    so that the app looks like the design and still cannot run injected
    code.

**LoadingOverlay and Splash**

44. As the user, I want a full-screen **Splash** at start with the 72 px
    drawing loader, the "DashCash" wordmark and "Opening your accounts…",
    so that the start looks deliberate.
45. As the user, I want the **Splash** to stay for one loader loop (1,6 s)
    and until my **User settings** are read, so that the first **Page** I
    see is the one I left, never the Dashboard first.
46. As a developer, I want the **Loading overlay**: a backdrop with a raised
    panel, the 48 px loader, a title ("Working…" when none is given) and an
    optional message, so that a long task later can block the app clearly.
47. As a screen-reader user, I want both variants announced as a status
    named by their title, so that I know the app is busy.
48. As a developer, I want nothing rendered while the overlay is closed and
    an empty title treated as absent, so that the fallback text always
    shows.

**Snackbar host**

49. As the user, I want snackbars stacked 24 px from the bottom right,
    400 px wide and never wider than the window minus 48 px, 10 px apart, so
    that they never cover the whole screen.
50. As the user, I want at most the three newest snackbars shown, the newest
    at the bottom, so that the stack stays short.
51. As the user, I want the action to do its job and then close the
    snackbar unless it says otherwise, the secondary action and the close
    button always to close it, so that every snackbar ends with one click.
52. As the user, I want the space around the snackbars to let my clicks
    through, so that the stack never blocks the page behind it.
53. As a developer, I want an inline form of the host for the component
    inventory and **Stories**, and the host labelled "Notifications", so
    that it can be shown and found in isolation.

**User settings in main**

54. As the user, I want my **Route** and **Sidebar choice** kept in the
    **Database** in my **Data folder**, so that they move, back up and
    restore with the rest of my data.
55. As a developer, I want one key-value settings table created by the first
    **Migration**, so that a later **User setting** needs no **Migration**.
56. As a developer, I want `settings:read` and `settings:write` in the
    **Contract** with the types `PageId`, `Route` and `UserSettings` and a
    guard for each, so that both processes agree on every value.
57. As the user, I want a write that fails its guard refused and nothing
    stored, so that the page can never put a malformed value in my data.
58. As the user, I want a stored value that fails its guard, or is no JSON,
    read as unset, so that a damaged setting falls back to the default
    instead of breaking the start.
59. As a developer, I want a write to store only the keys it is given, in
    one transaction, so that saving the **Route** never touches the
    **Sidebar choice**.

**Persisted Route and Sidebar choice**

60. As the user, I want the app to reopen on the **Page** I last opened, so
    that I continue where I left off.
61. As the user, I want the app to reopen with the **Sidebar** in the form I
    last chose, so that my choice outlasts a restart.
62. As the user, I want the Dashboard and the automatic **Rail** when the
    settings cannot be read, and a failed write ignored, so that a lost
    preference never stops the app.
63. As the repository owner, I want one **End-to-end test**, "Reopen on the
    last page", that navigates to Import, toggles the **Sidebar**, closes
    the app, starts it again on the same **Data folder** and finds both, so
    that the whole path through pages, IPC and the **Database** is proved.
64. As the repository owner, I want "Start the app" to check the new
    **CSP**, exactly one module script, the Dashboard and the version line
    after the **Splash**, so that the first flow covers the shell.

**Reviewer tools and process**

65. As the reviewer, I want the `chrome-devtools` tools in my agent file and
    review prompts that say when to use them on the running app, so that I
    can check a change where the user sees it.
66. As the repository owner, I want that `.claude/` ticket built by me and
    numbered last, so that no ticket approves a change to `.claude/`.
67. As the repository owner, I want the tickets that name a gate file (02
    and the DevTools MCP ticket) listed, so that `/feature-pipeline` pauses
    for my `go`.
68. As the repository owner, I want to be told that the same agents write
    the code and its tests, so that I review the tests with that in mind.

## Implementation Decisions

Paths and the change per path are in the design log's Design table; this
section names the modules, their interfaces and the order of the work.

**YearTable's label check** (Q6–Q11)

- The **Story**'s existing `box()` helper measures the label and the header
  cell; the cell's content edge is its border box minus its border and
  padding on that side; equal within `toBeCloseTo(…, 1)`.
- The `justifyContent` assertion goes; nothing else in the story changes.
- RED is a removal run (Q7, Q8): the tdd-writer commits the
  rewritten check, shows it failing with `$align` mapped to left for every
  column (the `th`'s `text-align` and the label's `justify-content`),
  reports that output, restores the code and confirms `git status
  --porcelain` is empty. The ticket says so, or the tdd-writer cannot finish
  unattended. The GREEN commit adds the conventions line.
- The convention goes into `docs/conventions.md`, Test layers, after the
  font check: "A story checks the visible result, such as an element's
  position, size or colour, never a computed CSS keyword the browser may
  rename: compare a label's edge with its cell's, not `justify-content`
  with `flex-end` (Chromium 159 reports `flow-end`)."
- Playwright stays at 1.64.1; Renovate PR #16 brings 1.65 after the merge.

**Renovate** (Q12–Q14)

- `renovate.json`: the three group rules gain `commitMessageTopic` equal to
  their `groupName` (`npm dependencies`, `github actions`, `node`).
- `findRenovateViolations(config, commitConfig, nodeVersion)` keeps its
  signature. In its part checks, "a group rule sets no
  `commitMessageTopic`" becomes "a group rule sets `commitMessageTopic` to
  its `groupName`" (missing, not a string or different all fail). The title
  assembly takes the rule's own topic; every group's title goes through
  `findTitleViolations` as today, so the commitlint config of
  `check:commits` judges it.
- This supersedes 05's "a group rule sets no `commitMessageTopic`"; that
  log stays as written.

**DevTools MCP** (Q15–Q19)

- `chrome-devtools-mcp`, exact pin (`.npmrc` `save-exact`), 1.14.0 if
  built on 2026-12-09, otherwise the newest release then at least 14 days
  old. No other new dependency: no router library, no
  `@vitejs/plugin-react`.
- A new gate folder holding only its test, `gates/devtoolsMcp/`: it runs the
  installed server with `--browser-url=http://127.0.0.1:9222
  --no-usage-statistics` and the two environment variables that turn off
  usage statistics and update checks, sends `initialize` and `tools/list`
  over stdio, expects `take_snapshot`, `take_screenshot`,
  `list_console_messages`, `evaluate_script`, `navigate_page`, `click` and
  `resize_page` among the tools, and ends the process. Never `npx`.
- No `.mcp.json`; the human's own `chrome-devtools` registration stays.

**Shared story helpers** (Q20, A5)

- `setViewport(width, height): Promise<void>` sizes the story window and
  resolves once `window.innerWidth` and `innerHeight` follow. The mechanism
  is the builder's, provided the **Story tests** and the Storybook UI both
  still load.
- `installFakeBridge(handlers): FakeBridge` sets `window.dashcash` to a
  **Bridge** whose `invoke` calls the story's handler for the **Channel**
  with the request; a handler may return a value or a promise (a promise
  that never settles keeps a request pending) or throw (the call rejects);
  a **Channel** without a handler rejects, naming it. `FakeBridge.requests`
  lists every `{ channel, request }` in order. Each install replaces the
  previous one.
- Both live in `renderer/test-support/`, each with a **Story** that proves
  it, as `readComputedColour` has.

**Layouts and components** (Q21–Q29, A1)

- Folders per `docs/conventions.md`: `layouts/Sidebar/`,
  `layouts/AppShell/`, `layouts/PageLayout/`; `components/SnackbarHost/`
  and `components/LoadingOverlay/`, both added to `components/index.ts`;
  `layouts/` and `pages/` get no barrel.
- Every value comes from the **Theme**; the shell's tokens exist already
  (`sidebarWidth`, `sidebarWidthCompact`, `pagePad`, `zIndex.sidebar`, the
  shadows). A token the prototype uses and the **Theme** lacks is added,
  valued as the token sheet gives it.
- Sidebar: `active: PageId`, `version?`, `compact?`, `uncategorised`,
  `onNavigate(page)`, `onToggleCompact()`. Built from Logo, NavItem (with
  its `compact`) and Icon, as `Sidebar.dc.html` and SPEC §3/§4 (design log
  Q25); a `nav` labelled "Main".
- AppShell: `active`, `uncategorised`, `onNavigate(page, accountId?)`,
  `height?` (default `100vh`), `children`, `version?`, `sidebarCompact?`
  and `onSidebarCompactChange(compact)`. It owns the **Sidebar**'s form:
  automatic below 1200 px through a resize listener, unless a choice
  exists; the choice starts from `sidebarCompact` when AppShell mounts, and
  the toggle sets it to the opposite of the form shown and reports it (A1).
  A change of `active` sets the main column's `scrollTop` to 0.
- PageLayout: `title?`, `subtitle?`, `primaryAction?: { label, icon?,
  onClick }`, `children`; the PageHeader (with the primary Button as its
  child) only when the title is non-empty.
- SnackbarHost: `items: SnackbarItem[]`, `onDismiss(id)`, `inline?`;
  `SnackbarItem` is `id`, `tone`, `title`, `message?`, `icon?`, `loading?`,
  `actionLabel?`, `actionIcon?`, `onAction?`, `secondaryLabel?`,
  `onSecondary?`, `dismissOnAction?`. It renders the last three items in
  list order, each a Snackbar in a wrapper that takes the pointer; the host
  itself does not.
- LoadingOverlay: `open`, `variant?: 'overlay' | 'splash'` (default
  `overlay`), `title?`, `message?`; the Loader at `delay` 0; empty title and
  message count as absent.

**Pages** (Q24)

- `pages/<Name>Page/` for Dashboard, Accounts, Import, Compare, Categories,
  Uncategorised and Settings; each renders PageLayout with its title and
  subtitle verbatim from its `.dc.html` and takes no props in 08:
  - Dashboard: "Dashboard", "Today · {day} · balances include imported
    transactions only", the day from `useToday()` through `formatDay`.
  - Accounts: "Accounts", "Each account has a balance today, a type that
    decides its projection, and an optional monthly goal."
  - Import: "Import", "Bring in a bank CSV. Duplicates are skipped, rows
    without a category never block the import."
  - Compare: "Compare", "Spending per category, side by side. Only variable
    spending can be saved on."
  - Categories: "Categories", "Categories with colour and usage, and the one
    rule list that fills them."
  - Uncategorised: "Uncategorised", "Rows saved without a category during
    import, across all accounts."
  - Settings: "Settings", "Reminders, updates, bank profiles and your local
    data."
- What fills them, their `onNavigate`, `accountId`, `initialStep` and the
  column grids arrive with the features that fill them; each ticket's
  Notes list what it leaves out.

**Today** (Q33, A2)

- **Today** is a `Date` at local midnight of the day. `hooks/useToday/`
  exports `TodayProvider({ today, children })` and `useToday(): Date`;
  `useToday` outside a provider throws, naming the provider.
- `utils/formatDay/`: `formatDay(day: Date): string`, the day of the month
  without a leading zero, store.js's English short month, the year: "26 Oct
  2026", "3 Sep 2026". No `Intl`.

**App and entry** (Q30–Q32, Q39, A2)

- `App/App/App.tsx`: `App({ today }: { today: Date })`. It renders the
  ThemeProvider with the **Theme**, `GlobalStyle`, `TodayProvider`, then
  AppShell with the App version, the **Route**'s **Page id**, the
  uncategorised count 0 and the **Sidebar choice**, the **Page** for the
  **Route**, and the LoadingOverlay as the **Splash**.
- **Route** state starts at `{ page: 'dashboard', accountId: '' }`;
  navigating sets `{ page, accountId: accountId ?? '' }`.
- At mount the App starts the 1,6 s **Splash** timer and reads `app:info`
  and `settings:read` at once. The **Splash** closes when the timer has run
  and the read has settled; the shell renders once the read has settled,
  under the **Splash**. A failed `app:info` leaves the version out; a failed
  `settings:read` leaves the defaults.
- Navigating writes `{ route }`, the toggle writes `{ sidebarCompact }`,
  each through `settings:write`; a failed write is ignored.
- `renderer/renderer.tsx`, the entry beside `index.html`: imports the fonts
  and the styled-components theme type, reads the clock once to make
  **Today**, and mounts `<App today={…} />` into the root element. It holds
  no other logic.
- `index.html`: a root element and one module script for the entry; the
  **CSP** becomes `default-src 'none'; script-src 'self'; style-src 'self'
  'unsafe-inline'; img-src 'self'; font-src 'self'; connect-src 'self';
  base-uri 'none'; form-action 'none'`.
- Vite 8 compiles the TSX with the automatic runtime from
  `tsconfig.web.json`; `npm run dev` reloads the page on a change.

**Renderer IPC** (Q38)

- `renderer/api/readSettings/`, `writeSettings/`, `readAppInfo/`: each
  calls `window.dashcash.invoke` on its **Channel** and returns its
  promise; the caller handles a rejection.
- `renderer/types/` declares `window.dashcash: DashCashBridge` from the
  **Contract**.

**Contract** (Q22, Q36, A3)

- `PAGE_IDS`, `PageId`, `Route = { page: PageId; accountId: string }`,
  `UserSettings = { route?: Route; sidebarCompact?: boolean }`.
- `ChannelMap` gains `'settings:read': { request: undefined; response:
  UserSettings }` and `'settings:write': { request: UserSettings; response:
  undefined }`; the runtime list of **Channels** gains both.
- Guards: `isPageId`, `isRoute` (an object with exactly `page` and
  `accountId`, a **Page id** and a string), `isUserSettings` (an object
  whose keys are only `route` and `sidebarCompact`, each absent, undefined
  or passing its guard). A key holding `undefined` counts as absent.

**User settings in main** (Q34–Q37, A4)

- `MIGRATIONS` gains version 1, `create the settings table`: `settings (key
  TEXT PRIMARY KEY, value TEXT NOT NULL)`.
- `main/db/readUserSettings/`: `readUserSettings(db): UserSettings` reads
  every row; a row whose key is `route` or `sidebarCompact` and whose value
  parses as JSON and passes that key's guard enters the result; every other
  row is left out.
- `main/db/writeUserSettings/`: `writeUserSettings(db, request: unknown):
  void` throws, writing nothing, unless `isUserSettings(request)`; otherwise
  it upserts each present key with its value as JSON, in one transaction.
- `startApp` keeps the opened **Database** and registers `'settings:read':
  () => readUserSettings(database)` and `'settings:write': (request) =>
  writeUserSettings(database, request)` beside `app:info`. A handler that
  throws rejects the page's promise, as today.

**End-to-end** (Q41, A6–A8)

- "Start the app": the **CSP** above, exactly one script, of type module
  with a `src`; after the **Splash** (`role="status"` "Opening your
  accounts…") has gone, the Dashboard heading, the **Sidebar** styled (its
  computed background is the **Theme**'s sunken ground), and, with the
  **Sidebar** expanded (pressing "Expand sidebar" first if it starts as a
  **Rail**), "Version" with the desktop manifest's version. Every existing
  check stays except "no script in the page".
- "Reopen on the last page" (`e2e/reopen-last-page.spec.ts`): after the
  **Splash**, click Import, press the toggle once and note the form it
  chose, relaunch on the same **Data folder**, and expect the Import
  heading and the link marked current, and the chosen form.
- The **App fixture** gains `relaunch(): Promise<{ app, window }>`: it
  closes the running app and launches the App build again with the same
  environment and **Data folder**. Teardown closes whichever app runs last,
  then deletes the folder.
- The app reads the real clock in the end-to-end tests; neither asserts a
  date.

**Reviewer tools** (Q44)

- Built by the human, last: `.claude/agents/reviewer.md` gains the
  `chrome-devtools` tools; the review prompts say the human starts `npm run
  dev` before a run, the reviewer uses the tools on the running app when
  they are available and says so in one line when not, and a missing app
  never blocks a review. The wording and the server's flags are the
  human's.

**Gate files the tickets name** (Q45)

- Ticket 02: `gates/renovate/renovate.ts`, `gates/renovate/renovate.test.ts`.
- The DevTools MCP ticket: the new `gates/devtoolsMcp/devtoolsMcp.test.ts`.
- Not gate files: `renovate.json`, the dependency pins, the stories,
  `docs/conventions.md`, `index.html`, `e2e/`.
- With the `.claude/` ticket, `/feature-pipeline` pauses for the human's
  `go`.

**Ticket order** (Q5, Implementation Plan)

1. YearTable label check and the conventions line.
2. Renovate group titles and the gate.
3. DevTools MCP: pin and smoke test.
4. Shared story helpers: `setViewport`, **Fake bridge**.
5. PageLayout.
6. The seven **Pages**, one ticket each, Dashboard first with `useToday`
   and `formatDay`.
7. Sidebar.
8. AppShell.
9. App in the window: entry, root and script, **CSP**, App with an
   in-memory **Route**, **Today**, the version; "Start the app" sees the
   styled shell.
10. LoadingOverlay.
11. **Splash** in the App.
12. SnackbarHost.
13. **User settings** in main: **Migration**, read and write, **Channels**
    and guards, handlers.
14. Persisted **Route** and **Sidebar choice** in the App; "Reopen on the
    last page" with `relaunch`.
15. Reviewer DevTools tools (the human).

## Testing Decisions

- A good test asserts what the user or a caller sees: a label's edge, a
  colour, a size, an accessible name, the requests the **Fake bridge**
  recorded, the rows in the settings table, the violations a gate returns.
  It never asserts on internals or computed CSS keywords the browser may
  rename (the new convention).
- Every prop and every style rule has a **Story** that fails without it;
  every state the prototype shows is a **Story**: Sidebar expanded and
  **Rail**, with and without the version, with and without uncategorised
  rows, each link active, Settings active, toggle hover and focus; AppShell
  above and below 1200 px, a stored choice either way, the toggle, the
  overlay over the content, the scroll reset; PageLayout with and without a
  title, with a primary action with and without icon; each **Page**;
  SnackbarHost empty, one, three and more than three items, each action,
  `dismissOnAction` false, inline, the width cap; LoadingOverlay closed,
  overlay with and without message, splash, the fallback titles, an empty
  title; App on the Dashboard, after navigation, with the **Splash** before
  and after it closes, with a stored **Route** and choice, with failing
  reads and a failing write.
- Hover is checked by reading the `:hover` rule, focus driven with
  `userEvent.tab()`, resting colours read inside a container with
  `pointer-events: none` (`CLAUDE.md`, `docs/conventions.md`).
- **Story tests** (Storybook, `play`): every layout, component, page, the
  App (with the **Fake bridge** and **Today** 26 Oct 2026), and the two
  helpers. The App's stories wait out the real 1,6 s **Splash**; no prop
  exists only for tests (A9).
- Vitest unit tests: the **Contract** guards and **Channel** list; the
  **Migration** (the table exists at version 1, an existing database
  migrates); `readUserSettings` and `writeUserSettings` against an
  in-memory `node:sqlite` database (valid, invalid, non-JSON and unknown
  rows; rejected requests write nothing; only given keys change);
  `startApp`'s handler wiring with the fake Electron; `formatDay`; the
  three `api/` modules against a stubbed bridge; `useToday` outside a
  provider.
- Gate tests (Vitest): `gates/renovate/` (the committed config's group
  topics; a sample whose node topic is `Node.js` fails `subject-case`; a
  group rule with a missing, non-string or differing topic fails; the old
  "no topic" case goes); `gates/devtoolsMcp/` (the smoke test). Both run in
  **Verify** and the **Mutation run**; the Renovate gate module is mutated.
- **End-to-end tests** (Playwright): "Start the app" extended; one new
  **User flow**, "Reopen on the last page". Nothing inside one component
  becomes an **End-to-end test**.
- Ticket 01's RED is a removal run, reported and restored (Q8).
- Every new assertion is shown failing without its change before it is
  kept (`CLAUDE.md`, Tests).
- Deterministic: **Today** fixed in **Stories** and unit tests, invented
  data only, no network (the smoke test starts no browser), no order
  dependence.
- The same agents write the code and its tests through the issue-loop's RED
  and GREEN steps (`CLAUDE.md`, Tests).
- Prior art: `YearTable.stories.tsx` (`box()` and layout checks);
  `readComputedColour.stories.tsx` (a helper proved by its story);
  `NavItem.stories.tsx`, `Snackbar.stories.tsx`, `Loader.stories.tsx` (the
  pieces reused); `gates/renovate/renovate.test.ts`;
  `gates/electronInstall/` (a dependency check in `gates/`);
  `migrateDatabase.test.ts` and `openDatabase.test.ts` (in-memory
  databases); `startApp.test.ts` with `fakeElectron`;
  `e2e/start-app.spec.ts` and the **App fixture**.

## Out of Scope

- Every page's feature content (09–24) and what `DashCash.dc.html` does at
  start beyond the **Splash**: the import reminder (21) and the update check
  (23) (Q3).
- The snackbar store, `notify` and `dismiss`, and the App rendering the
  **Snackbar host** (Q40).
- The uncategorised count (15); 0 until then (Q30).
- The start page setting (24) (Q3).
- The prototype tweaks `headroomScenario`, `chartRange`, `demoSnackbar` and
  `cardFill` (06 Q3).
- Upgrading Playwright to 1.65 (Q11); rewriting other stories' keyword
  checks (Q10).
- A router library, `@vitejs/plugin-react`, a `.mcp.json` (Q17, Q19).
- A clock override in the app (A8).
- Changes to `CLAUDE.md` (Q43).

## Further Notes

- The **CSP** gains `'unsafe-inline'` for styles only; `script-src` stays
  `'self'` and the eval check of "Start the app" still holds (Q39).
- The **Splash** adds 1,6 s to every start and every **End-to-end test**.
- A failed settings write is silent, as in the prototype; the settings
  table checks values only in code, never in SQLite.
- The **DevTools MCP** is one more root dependency Renovate moves.
- Manual checks after the merge: Renovate retitles #15 to `chore:
  [supply-chain] update node`; PR #16 (Playwright 1.65, Chromium 159) passes
  its **Required check** with the rewritten YearTable check.
- A PR description lists the design log's assumptions under "Assumptions"
  (`docs/conventions.md`).

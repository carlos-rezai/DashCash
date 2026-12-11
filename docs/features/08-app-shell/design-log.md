# 08 app-shell: design log

## Grill-me, 2026-12-09

### Background

Features 01 to 07 are merged; 07 is `done`, 01 to 06 are refactored. The
renderer holds the **Theme**, 13 **Primitives**, 12 **Components** and the
`useRevealOnExpand` hook, all with **Stories**; `App/`, `layouts/`,
`pages/` and `features/` hold only `.gitkeep`. The window still shows an
empty `index.html`: no React renders in it yet.

Row 08 of `docs/feature-checklist.md`: "AppShell, Sidebar with collapse,
PageLayout, routing with persisted route, empty pages, SnackbarHost, splash,
LoadingOverlay, reviewer gets the DevTools MCP tools". The human's
description adds two tickets that come first, before any component, and
three rules for cutting the rest:

1. YearTable's label check compares the computed keyword
   `justify-content: flex-end`, which Chromium 159 (Playwright 1.65)
   reports as `flow-end`; rewrite it to check the layout (the label's right
   edge sits at the cell's right edge), shown to fail without the
   alignment, and add to `docs/conventions.md` that stories check the
   visible result, not computed CSS keywords the browser may rename.
2. `renovate.json`'s Node group writes "update Node.js", which
   `check:commits` rejects (the subject must be lower case); make every
   group's text lower case, and have the Renovate gate run every group's
   commit message through the commitlint config `check:commits` uses.
3. Then the app-shell: one component per ticket; shared story or test
   helpers in their own ticket before the first component that needs them;
   a ticket that installs and smoke-tests any new dependency (the DevTools
   MCP included) before anything builds on it; the reviewer's DevTools MCP
   tools are a `.claude/` ticket built by the human, numbered last.

Source text (planner brief): `lib/store.js`, `docs/design/SPEC.md`, the
`.dc.html` files with `Component Inventory.dc.html`, `docs/concept.md`.
Target language: `CLAUDE.md`, `docs/conventions.md`,
`docs/ubiquitous-language.md`, `docs/quality-gates.md`, the code in `apps/`,
`packages/`, `scripts/` and `gates/`.

State on 2026-12-09 (checked):

- Open **Renovate PRs**: #15 `chore: [supply-chain] update Node.js`
  (branch `renovate/node`) and #16 `chore: [supply-chain] update npm
  dependencies`. `@playwright/test` is 1.64.1; 1.65.1 was published
  2026-11-13, so it is past its **Release age**.
- `YearTable.stories.tsx` line 797 is the only story that reads
  `justifyContent`; `YearTable.styles.ts` `HeadLabel` sets
  `justify-content: flex-end | flex-start` on an `inline-flex` span inside a
  `th` with `text-align` right or left (as `YearTable.dc.html` line 22).
- `gates/renovate/renovate.ts` already assembles each PR-opening scope's
  title from the **Commit-message parts** and lints it with
  `loadCommitConfig` (the same `commitlint.config.js` as `check:commits`).
  It models a group's topic as its `groupName` and forbids
  `commitMessageTopic` on a group rule (05 design log, Q13 and Q14; 05
  ticket 03).
  The Node rule's `groupName` is `node`, yet Renovate titled #15 with
  "Node.js", its own topic for the node dependency, so the model missed it.
- `chrome-devtools-mcp` on npm: 1.15.0 (2026-12-02), 1.14.0 (2026-11-24),
  Apache-2.0 (on the **License allowlist**), no `dependencies`, no install
  script, engines `^20.19.0 || ^22.12.0 || >=23`, bins `chrome-devtools-mcp`
  and `chrome-devtools`. Its README: usage statistics are sent to Google by
  default (off with `--no-usage-statistics`, or the env variables
  `CHROME_DEVTOOLS_MCP_NO_USAGE_STATISTICS` or `CI`); it checks npm for
  updates unless `CHROME_DEVTOOLS_MCP_NO_UPDATE_CHECKS` is set. This
  session's Claude Code already has an MCP server `chrome-devtools`
  configured outside the repository.
- The **Contract** has one **Channel**, `app:info`; `MIGRATIONS` is empty;
  `startApp` opens the **Database** but hands it to no handler.
- `index.html` carries the **CSP** `style-src 'self'` and no script;
  `e2e/start-app.spec.ts` pins exactly that policy and "no script in the
  page". 06 Q38 left the `style-src` source styled-components needs to
  this feature.
- The **Theme** already holds the shell's tokens (`sidebarWidth` 208 px,
  `sidebarWidthCompact` 64 px, `pagePad` 24 px, `zIndex.sidebar` 20, …):
  06 ticket 26 took over every variable of the token sheet.
- Vite 8.3.5 maps a tsconfig `jsx: "react-jsx"` to the automatic JSX
  runtime in its Oxc transform (`node_modules/vite/dist/node/chunks/node.js`),
  and `tsconfig.web.json` sets it (06 Q28).

### Problem

Render the app in its window for the first time, 1:1 with
`DashCash.dc.html`: the AppShell with its collapsible Sidebar, the
PageLayout, an empty page per **Page id**, the splash at start, and the
LoadingOverlay and SnackbarHost components; keep the last **Route** and the
**Sidebar choice** across restarts. Before that, fix the two breakages that
block the open **Renovate PRs**, and make the DevTools MCP available for the
reviewer.

### Questions and Answers

**Scope and naming**

1. *Feature name and number?* `app-shell`, row 08 of
   `docs/feature-checklist.md`; folder `docs/features/08-app-shell/`, branch
   `feat/08-app-shell`; row status `in-progress`. The row's Contents gain the
   description's two fixes and the DevTools MCP dependency (planner brief: a
   description adds to the scope).
2. *What is in?*
   - the YearTable label check and the conventions line (description, 1);
   - lower-case Renovate group titles and their gate (description, 2);
   - `chrome-devtools-mcp`, installed and smoke-tested (description, 3);
   - shared story helpers (Q20);
   - layouts: Sidebar, AppShell, PageLayout (SPEC §1 layouts;
     `Component Inventory.dc.html` section 05);
   - components: SnackbarHost and LoadingOverlay (SPEC §3 "SnackbarHost
     (component)", "LoadingOverlay (component)");
   - pages: DashboardPage, AccountsPage, ImportPage, ComparePage,
     CategoriesPage, UncategorisedPage, SettingsPage, empty (Q24);
   - the App: router, splash, **Today**, the **App version** under the logo
     (SPEC §1 "app", `DashCash.dc.html`);
   - **User settings** in the **Database** for the **Route** and the
     **Sidebar choice** (Q34 to Q38);
   - the reviewer's DevTools MCP tools (`.claude/`, the human; Q44).
3. *What is out, and where does it go?*
   - Every page's feature content: BalanceChart, SavingPanel, BalanceTable
     (18, 19), AccountList (09), AccountDetail (17), ImportWizard (12, 13,
     14), ImportedFiles (16), CompareTable (20), CategoryList (10),
     RuleList (11), UncategorisedList and the sidebar counter (15), the
     Settings grid with ReminderSettings (21), DataSettings and BankProfiles
     (24), UpdateSettings (23).
   - What `DashCash.dc.html` does at start beyond the splash: the import
     reminder snackbar (21) and the update check (23).
   - The snackbar store, `notify` and `dismiss` (Q40).
   - The prototype tweaks `headroomScenario`, `chartRange`, `demoSnackbar`
     and `cardFill` (06 Q3: tweaks, not product behaviour).
   - The start page setting (24), which decides later how the stored
     **Route** and a fixed start page combine.
   - Upgrading Playwright to 1.65 (Q11).
4. *Which test layers?* **Story tests** for every layout, component, page
   and the App (with a **Fake bridge**); Vitest for the **Contract** guards,
   the **Migration**, the settings modules in `main/db/`, the IPC wiring, the
   date label and the two gates; **End-to-end tests**: "Start the app" gains
   the shell's facts, and one new **User flow**, reopening on the last page
   (Q41). The issue-loop's agents write both the code and its tests; the PRD
   says so (`CLAUDE.md`, Tests).
5. *How are the tickets cut and ordered?* As the description says: 01 the
   YearTable check, 02 Renovate, then the dependency ticket, the shared
   helpers before the first component that uses them, one component per
   ticket, and the `.claude/` ticket last. The App grows over several
   tickets (in the window, splash, persistence), and the **User settings**
   in main get a ticket of their own before the App uses them; each such
   ticket adds no second new component. The Implementation Plan gives the
   order; prd-to-issues fixes it.

**1. YearTable's label check**

6. *What does the check compare instead?* The layout: for a right-aligned
   column, the label's right edge equals the right edge of its header
   cell's content box (the cell's right edge minus its right border and
   padding); for a left-aligned column, the left edges; within the 1 px the
   story's other box checks allow (`toBeCloseTo(…, 1)`). The other
   assertions on the label (`display`, `align-items`, gap, dot first) stay.
   Source: the description; the story's existing `box()` helper measures it.
7. *What is "the alignment" the check must fail without?* **Assumption:**
   the header's alignment as a whole: with the column's `$align` mapped to
   left for every column (both the `th`'s `text-align` and the label's
   `justify-content`), the check fails for the right-aligned columns; the
   change is undone and `git status --porcelain` is empty afterwards
   (`CLAUDE.md`, Tests). The ticket names `justify-content: flex-end` and
   `flex-start` explicitly, so the rule stays even if removing it alone
   moves nothing (`CLAUDE.md`, Design: "A rule the ticket names explicitly
   stays"); the ticket's Notes record which rule alone the check catches.
   Reason: the label is an `inline-flex` span sized to its content, so
   `text-align` alone already places it; the prototype has both rules
   (`YearTable.dc.html` line 22), and 1:1 keeps them.
8. *What is ticket 01's RED?* **Assumption:** the RED commit holds the
   rewritten check; it is shown RED by the run with the alignment removed
   (Q7), whose failure output the tdd-writer reports, then restored, so the
   commit itself passes. The GREEN commit adds the conventions line (Q9).
   Reason: the ticket changes a test, not behaviour, so no test can fail on
   today's code for the right reason; the bug shows only on Chromium 159,
   which this branch does not install (Q11), and the builder may never edit
   the test. The ticket must say so, or the tdd-writer cannot finish
   unattended. Overturn by moving the Playwright upgrade into ticket 01 and
   writing the check against Chromium 159.
9. *Where and how does the convention read?* In `docs/conventions.md`,
   Test layers, after the font check: "A story checks the visible result,
   such as an element's position, size or colour, never a computed CSS
   keyword the browser may rename: compare a label's edge with its cell's,
   not `justify-content` with `flex-end` (Chromium 159 reports
   `flow-end`)." The PRD may tighten the words.
10. *Are other stories rewritten?* **Assumption:** no. Other stories read
    computed keywords (`display`, `text-align`, `align-items: center`), and
    none is known to be renamed; the new convention applies to every check
    written from now on, and a renamed keyword found later gets its own
    ticket. Reason: the description names YearTable's label check only.
11. *Does ticket 01 upgrade Playwright?* **Assumption:** no. Renovate PR
    #16 brings Playwright 1.65 (and with it Chromium 159) once this feature
    is merged and its branch is rebased; its **Required check** is the proof
    on Chromium 159. Reason: the description asks for the rewritten check,
    not the upgrade; Renovate owns version bumps past their **Release age**.

**2. Renovate group titles in lower case**

12. *Where does "Node.js" come from, and what makes it lower case?*
    Renovate's own default topic for the node dependency; for a group it may
    use the group's `{{{groupName}}}` or the update's own topic, so the
    gate's "topic = `groupName`" model (05) cannot see which.
    **Assumption:** every group rule sets `commitMessageTopic` to exactly its
    `groupName`, both lower case: `npm dependencies`, `github actions`,
    `node`. The titles read `chore: [supply-chain] update npm dependencies`,
    `… update github actions`, `… update node`. Reason: a rule's own topic
    overrides Renovate's default for the dependency, and the group's topic
    is the same text, so the title is the same whichever Renovate takes.
    This supersedes 05's "a group rule sets no `commitMessageTopic`" (05
    design log, Q13 and Q14; 05 ticket 03); that log stays as written.
13. *What does the gate check?* `gates/renovate/` fails a group rule whose
    `commitMessageTopic` is missing, not a string, or differs from its
    `groupName`; it assembles every group's commit message from the prefix,
    action, the rule's topic, extra and suffix, and lints it with the
    config `loadCommitConfig` loads, the one `check:commits` uses, so a
    topic such as `Node.js` fails `subject-case`. The rule "a group rule
    sets no `commitMessageTopic`" goes; lockfile maintenance and
    vulnerability alerts stay as they are. RED: the committed
    `renovate.json` has no group topics, and a sample config whose node
    group's topic is `Node.js` is not reported today.
14. *Manual step?* After the merge the human checks that Renovate retitles
    #15 to `chore: [supply-chain] update node` (02, A12: no Renovate
    validator runs in CI).

**3. The DevTools MCP**

15. *Which package?* `chrome-devtools-mcp`, the DevTools MCP server, as an
    exact root dev dependency (`.npmrc` `save-exact`), the newest release at
    least 14 days old on the day of building (1.14.0 on 2026-12-09), run
    from `node_modules/.bin`, never `npx` (`CLAUDE.md`, Commands). Apache-2.0
    is on the **License allowlist**; the package has no dependencies and no
    install script, so it downloads no browser.
16. *What does its smoke test prove?* **Assumption:**
    `gates/devtoolsMcp/devtoolsMcp.test.ts` starts
    `node_modules/.bin/chrome-devtools-mcp --browser-url=http://127.0.0.1:9222
    --no-usage-statistics` with `CHROME_DEVTOOLS_MCP_NO_UPDATE_CHECKS=1` and
    `CHROME_DEVTOOLS_MCP_NO_USAGE_STATISTICS=1`, speaks MCP over stdio
    (initialize, then `tools/list`), and checks that the tools a reviewer
    uses on the running app are listed: `take_snapshot`, `take_screenshot`,
    `list_console_messages`, `evaluate_script`, `navigate_page`, `click`
    and `resize_page`; then it ends the process. No browser starts and
    nothing leaves the machine. Reason: the description asks for a smoke
    test before anything builds on the package; listing tools needs no
    browser; the **Debug port** (04 Q36, 05 Q28) is what the server attaches
    to later; tests use no network (`CLAUDE.md`, Tests) and nothing about the
    project leaves the machine (06 Q21). Its place follows the dependency
    checks already in `gates/` (`advisoryFixes`, `electronInstall`).
17. *Is a `.mcp.json` committed?* **Assumption:** no; the human's existing
    `chrome-devtools` registration stays, and the `.claude/` ticket (Q44)
    says how it runs the pinned binary with the flags of Q16. Reason: 06
    Q36 decided the same for the **Storybook MCP**; a second, project-scoped
    entry of the same name would duplicate it.
18. *Does the dependency ticket come before the components?* Yes, third,
    right after the two fixes: only the `.claude/` ticket builds on it, but
    installing it early keeps one `package-lock.json` change away from the
    component tickets.
19. *Any other new dependency?* **Assumption:** none. No router library:
    the **Route** is App state, as in `DashCash.dc.html`, and the
    **App protocol** serves one `index.html`. No `@vitejs/plugin-react`:
    Vite 8 compiles TSX with the automatic runtime from `tsconfig.web.json`
    (Background), and without Fast Refresh there is no inline preamble
    script for the **CSP** to admit, so `npm run dev` reloads the page on a
    change. Reason: nothing in the prototype needs either; each would add a
    package and, for the plugin, a script source.

**Shared story helpers**

20. *Which helpers, and where?* **Assumption:** in
    `apps/desktop/src/renderer/test-support/`, each with a **Story** that
    proves it (as `readComputedColour` has), in one ticket before AppShell:
    - `setViewport`: sets the story window's width and height and waits
      for the resize, so `window.innerWidth` and `100vw` follow; AppShell
      (rail below 1200 px, expanded above), SnackbarHost (`max-width:
      calc(100vw - 48px)`) and the App use it. The mechanism (Vitest's
      `page.viewport` or Storybook's viewport globals) is the builder's,
      provided the **Story tests** and the Storybook UI both still load.
    - `fakeBridge`: installs `window.dashcash` for a **Story**, answering
      each **Channel** from given values, recording every request, and
      rejecting where told; the App's stories use it, and every later
      **Feature component** that reads data (`docs/conventions.md`, Test
      layers: "with a fake bridge").
    Reason: the description puts shared helpers in their own ticket; story
    tests start at Vitest's small default viewport, so the 1200 px rule
    cannot be shown without one.

**Files and Layers**

21. *Where does each piece go?* `docs/conventions.md` Module filing, not
    SPEC §1's flat suggestions (as 06 Q5):
    - `renderer/layouts/Sidebar/`, `layouts/AppShell/`,
      `layouts/PageLayout/` (`Component Inventory.dc.html` 05 Layouts);
    - `renderer/components/SnackbarHost/`, `components/LoadingOverlay/`,
      both added to `components/index.ts`;
    - `renderer/pages/<Name>Page/`;
    - `renderer/App/App/App.tsx` (conventions: `App/` holds the router and
      providers);
    - the entry `renderer/renderer.tsx`, beside `index.html`, following
      `main/main.ts` and `preload/preload.ts`; `index.html` gains a root
      element and the module script.
    **Assumption:** `layouts/` and `pages/` get no barrel. Reason:
    conventions name the category folders with a barrel (`primitives/`,
    `components/`, `utils/`, `tokens/`), and these two are not among them.
22. *What is a Page id?* `'dashboard' | 'accounts' | 'import' | 'compare' |
    'categories' | 'uncategorised' | 'settings'`. SPEC §1's `PageId` lacks
    `settings`, but SPEC §3 (Sidebar: "The bottom always holds Settings")
    and §4, `Sidebar.dc.html` (`goSettings`) and `DashCash.dc.html`
    (`isSettings`) have it; where SPEC contradicts itself, the side the
    prototype shares wins (06 Q7). `PAGE_IDS`, `PageId` and **Route** live
    in the **Contract**, because the **Route** is stored (Q36).
23. *Whose props?* SPEC §3, plus what the prototype needs to reach the
    screen:
    - Sidebar: `active`, `version?`, `compact?`, `uncategorised`,
      `onNavigate(page)`, `onToggleCompact()`.
    - AppShell: `active`, `uncategorised`, `onNavigate(page, accountId?)`,
      `height?` (default `100vh`), `children`, and `version?`, which
      `AppShell.dc.html` takes and SPEC omits: without it the Sidebar's
      version line ("Version sits under the logo", SPEC §4) has no way in.
      **Assumption:** the stored **Sidebar choice** enters as
      `sidebarCompact?: boolean` (absent: automatic) and leaves through
      `onSidebarCompactChange(compact: boolean)`. Reason: SPEC §3 makes the
      choice "in code a user setting", and a layout holds no data
      (`Component Inventory.dc.html`: "Page chrome without data"), so the
      App reads and writes it; AppShell still owns the automatic rail and
      the toggle, as SPEC §3 says.
    - PageLayout: `title?`, `subtitle?`, `primaryAction?: {label, icon?,
      onClick}`, `children`. No page passes `primaryAction`; the inventory
      tile shows it, so it is built with its **Story**.
    - SnackbarHost: `items`, `onDismiss(id)`, `inline?`; an item is
      `SnackbarHost.dc.html`'s shape without the store's `autoHide`: `id`,
      `tone`, `title`, `message?`, `icon?`, `loading?`, `actionLabel?`,
      `actionIcon?`, `onAction?`, `secondaryLabel?`, `onSecondary?`,
      `dismissOnAction?`. `loading` is passed on to the Snackbar as the
      prototype passes it (store.js `installUpdate`).
    - LoadingOverlay: `open`, `variant?: 'overlay' | 'splash'` (default
      `overlay`), `title?`, `message?`; an absent or empty title falls back
      to "Opening your accounts…" (splash) or "Working…" (overlay)
      (`LoadingOverlay.dc.html`; `CLAUDE.md`: an empty string is absent).
24. *What is an empty page?* **Assumption:** each page renders its
    PageLayout with the title and subtitle of its `.dc.html` file,
    verbatim, and nothing else; the pages take no props in 08. The Dashboard
    subtitle reads "Today · 26 Oct 2026 · balances include imported
    transactions only", with **Today** (Q33). AccountsPage is its list
    state ("Accounts" with its subtitle); its `accountId` and detail state,
    every page's `onNavigate`, ImportPage's `initialStep` and
    `initialAccount`, and the column grids of CategoriesPage and
    SettingsPage arrive with the feature that fills them. Reason: SPEC §3
    "Pages … compose only PageLayout + features"; a grid without its cards
    and a prop no feature reads change nothing the user can see
    (`CLAUDE.md`, Design: such rules are left out and listed in the ticket's
    Notes). All seven pages are built now, UncategorisedPage and
    SettingsPage included, because the App must show a page for every
    **Page id** a stored **Route** can hold.

**Behaviour**

25. *Sidebar?* As `Sidebar.dc.html` and SPEC §3/§4: 208 px or the 64 px
    rail on `--sb-ground-sunken` with a right hairline; the full Logo or the
    mark (28 px); "Version x.y.z" under the logo, aligned with the wordmark,
    only when expanded and a version is known; five NavItems (Dashboard
    `dashboard`, Accounts `wallet`, Import `upload`, Compare `columns`,
    Categories `tags`); the "To do" group with Uncategorised (`inbox`,
    warning badge) only while the count is above 0, its kicker hidden in the
    rail; at the bottom Settings, then the 38 px icon-only toggle
    (`chevronLeft` "Collapse sidebar" / `chevronRight` "Expand sidebar", as
    title and accessible name, hover fill and ink); width transition 180 ms.
26. *AppShell?* As `AppShell.dc.html` and SPEC §3: a grid that always
    reserves only the 64 px rail; the Sidebar absolutely positioned on top
    (z 20), 208 px with `--shadow-lg` when expanded, so it overlays the
    content and never moves it; width and shadow animate 180 ms; the main
    column scrolls (`overflow-anchor: none`), and its content column (max
    1320 px, padding 24 / 24 / 48) is centred; `min-height` 600 px. Compact
    is automatic below a 1200 px window, following resizes, unless a
    **Sidebar choice** is stored; the toggle makes the opposite of what is
    shown the choice, from then on for good. A change of `active` scrolls the
    main column back to the top.
27. *PageLayout?* As `PageLayout.dc.html`: a column with `--space-6` gaps;
    the PageHeader only when a title is given, holding the primary Button
    when `primaryAction` is given; then the children.
28. *SnackbarHost?* As `SnackbarHost.dc.html` and SPEC §3: fixed 24 px
    from the bottom right (z 60), 400 px wide and at most `100vw − 48px`, the
    newest three items stacked 10 px apart, the host transparent to the
    pointer and each snackbar not; `inline` places it in the flow instead.
    The action calls the item's `onAction`, then dismisses it unless
    `dismissOnAction` is false; the secondary action calls `onSecondary` and
    dismisses; close dismisses. The host is labelled "Notifications".
29. *LoadingOverlay?* As `LoadingOverlay.dc.html` and SPEC (Loaders):
    nothing while closed; `splash` is a full-screen ground (z 80) with the
    72 px draw Loader, the "DashCash" wordmark (heading font, 28 px, 600)
    and the title (13 px, muted); `overlay` is the backdrop (z 70) with a
    raised panel: the 48 px Loader, the title (14 px) and the message
    (12 px, faint). Both are `role="status"` named by the title; the
    Loader's `delay` is 0.
30. *App?* As `DashCash.dc.html`: AppShell with the **App version**, the
    active **Page id** and the uncategorised count, one page per **Route**,
    and the splash. Navigating sets the **Route** (`accountId` defaults to
    `''`) and stores it. **Assumption:** the uncategorised count is 0 until
    15 brings the counter. Reason: there are no transactions yet; 0 hides
    the "To do" group, as the prototype does at 0.
31. *When does the splash close?* **Assumption:** 1,6 s after the App's
    first commit, and not before the stored **User settings** have been read;
    `DashCash.dc.html`'s 4 s fallback is left out. Reason: SPEC (LoadingOverlay)
    counts "one full loop (1,6 s) … from the moment the mark has mounted";
    React runs the overlay's mount before the App's effect in the same
    commit, so the fallback for a mark that never mounts cannot fire; the
    prototype reads its **Route** synchronously before its first paint, so
    waiting for the read keeps the first page the stored one, never a jump
    from the Dashboard.
32. *What sits behind the splash while it waits?* Nothing until the
    **User settings** are read; then the shell, so the page under the splash
    is already the stored one when it closes.
33. *Where does Today come from?* **Assumption:** the App reads the clock
    once, when it mounts, and passes the day down through a provider:
    `hooks/useToday/` exports `TodayProvider` and `useToday()`; **Stories**
    wrap in a provider fixed at 26 Oct 2026. The label "26 Oct 2026" comes
    from `utils/formatDay/` with store.js's fixed English month names
    (`MONTHS`), not `Intl`, whose English short month for September is
    "Sept" in some locales. Reason: `docs/quality-gates.md` ("the renderer
    and Playwright use a fixed clock"); every later feature that shows
    headroom, streaks or import age needs the same day; SPEC §2: "Dates are
    English (`26 Oct 2026`)". An app left open past midnight keeps its start
    day until restarted. Overturn by moving the date label into the domain
    when the projection (17) needs month labels.

**Persistence**

34. *Where are the Route and the Sidebar choice kept?* **Assumption:** as
    **User settings** in the **Database**, not `localStorage`. Reason: SPEC
    §3 makes the Sidebar choice "in code a user setting", as it does for the
    BalanceChart and BalanceTable views (SPEC §3, §4); one store for all of
    them keeps them in the **Data folder**, which data settings (24) move,
    back up and restore, while `localStorage` stays in Chromium's profile
    and differs between `npm run dev` and the **App build**. SPEC §4's
    `localStorage['dashcash-route']` describes the prototype. store.js keeps
    them the same way: one `state.settings`, written by `setSetting(k, v)`.
35. *Which schema?* **Assumption:** the first **Migration**, `create the
    settings table`: `settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)`,
    one row per **User setting**, its value JSON. Reason: store.js's
    settings are a flat map of unlike values (a route, a flag, per-account
    reminder maps later), so a key-value table lets later features add a
    setting without a **Migration**; the **Main process** validates each
    value (Q36).
36. *Which Channels and types?* **Assumption:** in the **Contract**:
    ```ts
    export const PAGE_IDS = ['dashboard', 'accounts', 'import', 'compare',
      'categories', 'uncategorised', 'settings'] as const;
    export type PageId = (typeof PAGE_IDS)[number];
    export type Route = { page: PageId; accountId: string }; // '' = none
    export type UserSettings = { route?: Route; sidebarCompact?: boolean };
    // 'settings:read':  { request: undefined;    response: UserSettings }
    // 'settings:write': { request: UserSettings; response: undefined }
    ```
    with a guard for each value, which main uses on every write (04 Q23: a
    handler narrows the page's request with its Contract guard; a request
    that fails it rejects) and on every read (a stored value that fails its
    guard, or is no JSON, is left out, as if unset). `settings:write` writes
    only the keys it is given, in one transaction. Reason: `<area>:<action>`
    (conventions, Naming); `accountId` keeps the prototype's `''` for "no
    account" (`DashCash.dc.html` `go`); one pair of **Channels** serves every
    later **User setting**.
37. *What if reading or writing fails?* **Assumption:** a failed
    `settings:read` leaves the defaults (Dashboard, automatic rail), a failed
    `settings:write` is ignored, and a failed `app:info` leaves out the
    version line; none shows an error. Reason: the prototype wraps every
    `localStorage` access in `try … catch` and carries on; a lost view
    preference must never block the app.
38. *Where does the renderer call them?* `renderer/api/` (`readSettings`,
    `writeSettings`, `readAppInfo`), through the **Bridge**, typed by a
    `window.dashcash` declaration in `types/`. Reason: conventions keep an
    IPC call in a feature's `api/` until a second caller needs it; the App
    is no feature, and BalanceChart, BalanceTable and the Settings page will
    read the same **Channels**.

**Engineering**

39. *What happens to the CSP?* **Assumption:** `style-src 'self'
    'unsafe-inline'`; every other directive stays. Reason: styled-components
    writes its rules into a `<style>` element at run time, which
    `style-src 'self'` blocks; a meta **CSP** cannot carry a per-load nonce,
    and a nonce fixed at build time protects nothing; inline styles cannot
    run code, and `script-src` stays `'self'`, so the eval check of "Start
    the app" still holds (04 Q18: each feature adds exactly the source it
    needs, with its reason; 06 Q38). "Start the app" then pins the new
    policy, exactly one module script, and that the shell is styled and
    shown.
40. *Is the snackbar store built now?* **Assumption:** no. 08 builds the
    SnackbarHost with **Stories** for every state; `notify` (the same key
    replaces, `autoHide`) and `dismiss` (store.js), and the App rendering
    the host, come with the first feature that posts a snackbar (12, 21 or
    23). Reason: no part of 08 posts one, so the host would always be empty,
    and where the store lives is that feature's question: its item type
    names `IconName`, which `hooks/` may not import (**Layer rules**), so it
    belongs beside the host in the components **Layer** or in the feature.
    Overturn by adding a provider beside SnackbarHost in 08.
41. *Which end-to-end tests?* "Start the app" gains: the **CSP** of Q39, one
    module script, the Dashboard page and the Sidebar's version line
    ("Version" and the desktop manifest's version) once the splash has
    closed. **Assumption:** one new **User flow**,
    `e2e/reopen-last-page.spec.ts`: navigate to Import through the Sidebar,
    collapse the Sidebar, close the app, start it again on the same **Data
    folder**, and find the Import page and the rail. The **App fixture**
    gains a way to relaunch the app on the test's **Data folder**, deleting
    it only after the last close. Reason: "routing with persisted route"
    crosses pages, IPC and the **Database** (conventions, Test layers); one
    flow covers both **User settings**.
42. *Accessibility the prototype does not show?* As 06 Q10: attributes no
    one sees, which the **Accessibility check** needs, are added without
    changing anything visible (for example a role for the labelled
    SnackbarHost, if axe asks for one).
43. *What changes in the docs?* `docs/conventions.md` (Q9); `README.md`'s
    debug-port line names the DevTools MCP, run from `node_modules/.bin`
    with usage statistics and update checks off; the glossary gains this
    session's terms. `CLAUDE.md` is unchanged.

**Reviewer tools and gates**

44. *How does the reviewer get the DevTools MCP tools?* A ticket built by
    the human, numbered last (`CLAUDE.md`: a ticket never approves
    `.claude/`): `.claude/agents/reviewer.md` gains the `chrome-devtools`
    tools, and the review prompts say, as for Storybook (06 D15), that the
    human starts `npm run dev` before a run, that the reviewer uses the
    tools on the running app when they are available and says so in one
    line when not, and that a missing app never blocks a review. The human
    decides the wording and the server's flags (Q16, Q17).
45. *Which tickets name a gate file?* 02 (`gates/renovate/renovate.ts`,
    `renovate.test.ts`) and the dependency ticket (the new
    `gates/devtoolsMcp/devtoolsMcp.test.ts`). Not gate files:
    `renovate.json`, the `package.json` dependency pins, the stories,
    `docs/conventions.md`, `index.html`, `e2e/`. With the `.claude/`
    ticket, `/feature-pipeline` pauses for the human's `go`.

### Design

```mermaid
flowchart TB
  subgraph main["Main process"]
    mig["db/migrations: 1 create the settings table"]
    rs["db: read and write User settings"]
    ipc["ipc: settings:read, settings:write, app:info"]
  end
  subgraph contract["packages/contract"]
    types["PageId, Route, UserSettings, guards"]
  end
  subgraph renderer["Renderer"]
    entry["renderer.tsx"] --> app["App/App"]
    app --> api["api/: readSettings, writeSettings, readAppInfo"]
    app --> today["hooks/useToday"]
    app --> shell["layouts/AppShell"]
    shell --> side["layouts/Sidebar"]
    app --> pages["pages/*Page"]
    pages --> pl["layouts/PageLayout"]
    app --> lo["components/LoadingOverlay (splash)"]
    sh["components/SnackbarHost"]
  end
  api -->|Bridge| ipc
  ipc --> rs --> mig
  ipc --> types
  api --> types
```

| Path | Change |
| --- | --- |
| `components/YearTable/YearTable.stories.tsx` | label check on the layout ✅ |
| `docs/conventions.md` | stories check the visible result ✅ |
| `renovate.json`, `gates/renovate/` | group topics = lower-case `groupName`; group messages linted ✅ |
| `package.json`, `gates/devtoolsMcp/` | `chrome-devtools-mcp` pinned; smoke test ✅ |
| `renderer/test-support/setViewport/`, `fakeBridge/` | shared story helpers ✅ |
| `renderer/layouts/Sidebar/`, `AppShell/`, `PageLayout/` | layouts ✅ |
| `renderer/components/SnackbarHost/`, `LoadingOverlay/` | components ✅ |
| `renderer/pages/<Name>Page/` | seven empty pages ✅ |
| `renderer/App/App/`, `renderer/renderer.tsx`, `index.html` | router, splash, Today, version; entry; root, script, **CSP** ✅ |
| `renderer/hooks/useToday/`, `utils/formatDay/` | **Today** and its label ✅ |
| `renderer/api/`, `renderer/types/` | settings and app info calls; `window.dashcash` type ✅ |
| `packages/contract/src/channels/` | `settings:read`, `settings:write`, `PageId`, `Route`, `UserSettings`, guards ✅ |
| `main/db/migrations/`, `main/db/<settings modules>/`, `main/startApp/` | settings table, read and write, handlers ✅ |
| `e2e/start-app.spec.ts`, `e2e/reopen-last-page.spec.ts`, `e2e/test-support/appFixture/` | shell facts, new flow, relaunch ✅ |
| `README.md`, `docs/ubiquitous-language.md` | DevTools MCP line; terms ✅ |
| `.claude/agents/reviewer.md`, review prompts | DevTools MCP tools (human) ✅ |

Alternatives:

- ✅ **User settings** in the **Database**. ❌ `localStorage` for the
  **Route** (SPEC §4's prototype wording): two stores for one kind of
  preference, outside the **Data folder**.
- ✅ One key-value settings table. ❌ A column per setting: a **Migration**
  for every later preference.
- ✅ The **Route** as App state. ❌ A router library: URL routing the **App
  protocol** does not serve, and nothing the prototype shows.
- ✅ `'unsafe-inline'` for styles only. ❌ A build-time nonce: no
  protection. ❌ Static CSS extraction: styled-components 6 has none.
- ✅ No React plugin. ❌ `@vitejs/plugin-react`: an inline preamble script
  in dev that the **CSP** would have to admit.
- ✅ Snackbar store with its first caller. ❌ Now: always empty in 08.
- ✅ The rewritten check shown RED by removal. ❌ The Playwright upgrade in
  ticket 01: Renovate's job, and #16 proves it anyway.

### Implementation Plan

1. **YearTable label check** (description, 1): the layout check, shown
   failing without the alignment; the conventions line.
2. **Renovate group titles** (description, 2): group topics, the gate.
3. **DevTools MCP**: the pinned package and its smoke test.
4. **Shared story helpers**: `setViewport`, `fakeBridge`.
5. **PageLayout**.
6. **Pages**, one ticket each: Dashboard (with `useToday` and `formatDay`),
   Accounts, Import, Compare, Categories, Uncategorised, Settings.
7. **Sidebar**.
8. **AppShell**: rail, overlay, automatic compact, toggle, scroll reset.
9. **App in the window** (thinnest end-to-end path of the shell): entry,
   root and script, **CSP**, App with in-memory **Route**, **Today**, the
   version; "Start the app" sees the styled shell.
10. **LoadingOverlay**.
11. **Splash**: the App shows the splash at start for one loop.
12. **SnackbarHost**.
13. **User settings in main**: **Migration**, read and write, **Channels**
    and guards, handlers.
14. **Persisted Route and Sidebar choice**: the App reads and writes them;
    "Reopen on the last page" with the relaunching **App fixture**.
15. **Reviewer DevTools tools** (built by the human).

### Trade-offs

- Easier: the app finally shows its shell; every later feature drops its
  component into an existing page and reads **User settings** through the
  same two **Channels**; stories can size the window and fake the **Bridge**;
  Renovate's titles pass the commit gate; the reviewer can look at the
  running app.
- Harder: `'unsafe-inline'` widens the **CSP** for styles; the splash adds
  1,6 s to every start and to every **End-to-end test**; a failed settings
  write is silent, as in the prototype; the key-value table checks values
  only in code, never in SQLite; the first ticket proves its check by a
  removal run, not by a RED commit; the DevTools MCP is one more root
  dependency Renovate keeps moving.
- Out of scope: page content of later features, the snackbar store, start
  reminders and update checks, the start page setting, the Playwright
  upgrade, a `.mcp.json`.

### Assumptions from write-a-prd

- **A1. AppShell holds the Sidebar choice it starts from.** **Assumption:**
  AppShell keeps the **Sidebar choice** in its own state, seeded from
  `sidebarCompact` when it mounts; a later change of the prop does not move
  it. The toggle sets the choice to the opposite of the form shown and
  reports it through `onSidebarCompactChange(compact)`; without a choice the
  form follows the 1200 px rule. Reason: SPEC §3 says AppShell "owns the
  sidebar state", and `AppShell.dc.html` reads the stored choice once, when
  it is created; the App renders the shell only after the **User settings**
  are read (Q32), so the seed is already the stored one. Overturn by making
  AppShell controlled by the App.
- **A2. Today is a Date, read by the entry and passed to the App.**
  **Assumption:** **Today** is a `Date` at local midnight of the day. The
  entry `renderer.tsx` reads the clock once at start and renders
  `<App today={…} />`; the App renders `TodayProvider` (and the
  ThemeProvider and `GlobalStyle`), so its **Stories** pass 26 Oct 2026 and
  the page **Stories** wrap in a `TodayProvider` fixed at that day.
  `useToday()` outside a provider throws, naming the provider.
  `formatDay(day)` writes the day of the month without a leading zero ("3
  Sep 2026"). Reason: Q33 has **Stories** fix the day through a provider,
  which works only if the clock is read outside what a story renders; a
  silent fallback to the real clock would make a story depend on the day it
  runs; store.js writes days without padding (`importAge`). A `Date` adds no
  domain type before the projection (17) needs one. Overturn by giving the
  domain a calendar-day type and passing that instead.
- **A3. The Contract guards are strict, and a write is all or nothing.**
  **Assumption:** `isRoute` accepts exactly the keys `page` (a **Page id**)
  and `accountId` (any string, `''` included); `isUserSettings` accepts an
  object whose keys are only `route` and `sidebarCompact`, each absent,
  `undefined` or passing its guard. A `settings:write` request that fails
  `isUserSettings` is refused whole and writes nothing; a key holding
  `undefined` is absent and writes nothing. No **User setting** can be
  cleared in 08. Reason: Q36 gives each value a guard and refuses a request
  that fails it, but not what an extra key or a partly valid request means;
  a write is one transaction (Q36), so refusing it whole keeps the stored
  settings exactly as the page sent them or unchanged; no part of 08 clears
  a setting.
- **A4. The settings modules in main.** **Assumption:**
  `readUserSettings(db): UserSettings` and `writeUserSettings(db, request:
  unknown): void`, each in its own folder in `main/db/`; the table's keys
  are the `UserSettings` field names (`route`, `sidebarCompact`); a stored
  row with another key is left out on read; a write upserts each present key
  in one transaction. `writeUserSettings` narrows the request itself with
  `isUserSettings` and throws when it fails, so the handler is one line.
  `startApp` keeps the **Database** the Data-folder step opened and hands it
  to both handlers. Reason: Q36 and Q38 fix the **Channels** and the
  behaviour, not the modules; SQLite access stays in `main/db/` (`CLAUDE.md`,
  Architecture); a module that takes the unchecked request is the one place
  that can be tested for every malformed input.
- **A5. The helper interfaces.** **Assumption:** `setViewport(width,
  height): Promise<void>` resolves once `window.innerWidth` and
  `innerHeight` follow. `installFakeBridge(handlers): FakeBridge` sets
  `window.dashcash` to a **Bridge** whose `invoke` calls the story's handler
  for the **Channel** with the request: a value or promise answers (a
  promise that never settles keeps the request pending, for the **Splash**
  story), a throw rejects, a **Channel** without a handler rejects naming
  it; `requests` lists every `{ channel, request }` in order; each install
  replaces the previous one. Reason: Q20 names what the helpers do, not
  their shape; one handler per **Channel** covers answering, rejecting and
  waiting without a separate option for each.
- **A6. The end-to-end tests do not depend on the screen's width.**
  **Assumption:** "Start the app" presses "Expand sidebar" when the
  **Sidebar** starts as a **Rail**, before it reads the version line;
  "Reopen on the last page" presses the toggle once, whichever form it shows
  first, notes the form it chose and expects that form after the relaunch.
  Reason: the window is capped at the work area (04), so on a screen
  narrower than 1200 px the **Sidebar** starts as a **Rail**, hides the
  version and has nothing to collapse; Q41's "collapse" assumes a wide
  screen.
- **A7. The App fixture's relaunch.** **Assumption:** the **App fixture**
  gains `relaunch(): Promise<{ app, window }>`, which closes the running app
  and launches the App build again with the same environment and **Data
  folder**; teardown closes whichever app runs last, then deletes the
  folder, so "Start the app"'s closing checks still hold. It stays in the
  persistence ticket, its one caller's. Reason: Q41 asks for a way to
  relaunch without fixing its shape; returning both handles lets the test
  keep the fixture's names for the first launch.
- **A8. No clock override in the app.** **Assumption:** the app reads the
  real clock in the **End-to-end tests**, and neither test asserts a date;
  the first flow that needs **Today** (an import age, 16 or 21) brings a
  way to fix it. Reason: `docs/quality-gates.md` asks for a fixed clock so
  that tests never depend on the day they run; a test that reads no date
  does not, and an override such as an environment variable would be
  shipping code only tests use.
- **A9. App stories wait out the Splash.** **Assumption:** the App's
  **Stories** let the real 1,6 s timer run and wait for the **Splash** to
  go (a find with a timeout above 1,6 s); the App gets no prop that only
  tests use. Reason: Q31 fixes the duration in the App; a timer's length
  does not depend on the day, so the stories stay deterministic, and a
  prop only tests set is no part of the prototype's App (`DashCash.dc.html`).

### Assumptions from prd-to-plan

- **P1. Each Contract type arrives with its first user.** **Assumption:**
  `PAGE_IDS` and `PageId` enter the **Contract** with the **Sidebar** phase
  (its `active` and `onNavigate`), `Route` with the App in the window (its
  **Route** state), and `UserSettings`, the guards `isPageId`, `isRoute`,
  `isUserSettings` and the **Channels** `settings:read` and
  `settings:write` with the **User settings** in main. Reason: Q22 and Q36
  put them in the **Contract**, and the ticket order (Q5, PRD) builds the
  **Sidebar** and the App before the settings ticket; a type without a
  user would be dead code in its ticket. Overturn by moving every type
  into the **Sidebar** ticket.
- **P2. The Splash waits for the User settings only from the persistence
  phase.** **Assumption:** the **Splash** phase closes the **Splash** on
  its 1,6 s timer alone and renders the shell under it from the start; the
  persistence phase adds Q31's "and not before the **User settings** have
  been read" and Q32's "nothing until they are read". Reason:
  `settings:read` exists only from the **User settings** in main, which the
  PRD orders after the **Splash**; Q31 and Q32 hold once the feature is
  complete. Overturn by moving the **Splash** after the persistence phase.
- **P3. Until the persistence phase the App keeps no Sidebar choice.**
  **Assumption:** in the App-in-the-window phase the App passes no
  `sidebarCompact` and stores nothing on `onSidebarCompactChange`; AppShell
  keeps the choice in its own state for the session (A1). Reason: the
  **Sidebar choice** is a **User setting** (Q34), which has no **Channel**
  before the persistence phase, and A1 already makes AppShell hold the
  choice after the toggle. Overturn by keeping the choice in App state from
  the start.

### Assumptions from prd-to-issues

- **I1. The App in the window and its version line are two tickets.**
  **Assumption:** plan phase 15 is cut in two. Ticket 15 brings
  `index.html` (root element, one module script, the **CSP**), the entry,
  `Route` in the **Contract** and the App with **Today**, the **Route**
  state, AppShell and the seven **Pages**; "Start the app" checks the
  **CSP**, the one module script, the Dashboard heading and the styled
  **Sidebar**. Ticket 16 brings `api/readAppInfo/`, the `window.dashcash`
  declaration in `renderer/types/`, the App reading `app:info` (a failure
  leaves the version out) and "Start the app"'s version line. Reason: phase
  15 crosses the HTML, the entry, the App, the **Contract**, the renderer
  `api/` and the **End-to-end tests**; each half is a vertical slice of its
  own, and the version line is the only part that needs the **Bridge** and
  the **Fake bridge**, so each step stays inside its 100k budget. Overturn
  by merging tickets 15 and 16.
- **I2. Reading and writing the User settings in main are two tickets.**
  **Assumption:** plan phase 19 is cut in two. Ticket 20 brings
  `UserSettings`, `isPageId`, `isRoute` and `settings:read` in the
  **Contract**, the **Migration** `create the settings table`,
  `main/db/readUserSettings/` and its handler in `startApp`. Ticket 21
  brings `isUserSettings`, `settings:write`, `main/db/writeUserSettings/`
  and its handler. Reason: each half runs through the **Contract**, the
  **Database** and the IPC wiring on its own; `readUserSettings` checks each
  row with its key's guard (`isRoute`, a boolean), not with
  `isUserSettings`, so the read needs nothing from the write. This refines
  P1's "the guards and the two **Channels** with the **User settings** in
  main". Overturn by merging tickets 20 and 21.
- **I3. Opening on the stored settings and storing them are two
  tickets.** **Assumption:** plan phase 20 is cut in two. Ticket 22 brings
  `api/readSettings/` and the App reading `settings:read` at mount: the
  **Splash** waits for the read, the shell opens on the stored **Route** and
  **Sidebar choice**, a failed read leaves the defaults. Ticket 23 brings
  `api/writeSettings/`, the writes on navigation and toggle (a failed write
  ignored), the **App fixture**'s `relaunch` and "Reopen on the last page".
  Reason: thinness; the **User flow** is complete only when the App also
  writes, so its **End-to-end test** is RED in ticket 23, the ticket that
  completes it (`docs/conventions.md`, Test layers). Overturn by merging
  tickets 22 and 23.

## Implementation Results

Deviations the human set before the build, 2026-12-09. They supersede the
answers named; those answers stay as they were written.

- **D1. The CSP allows inline styles, set by the human** (confirms Q39 as a
  decision, no longer an assumption). `style-src 'self' 'unsafe-inline'` is
  needed because styled-components injects its styles at run time, and a
  static **CSP** cannot carry a nonce. `script-src` stays strict, so no
  inline script can run.
- **D2. The main column takes keyboard focus, set by the human** (ticket 14,
  a deviation from `AppShell.dc.html`). The AppShell's `<main>` carries
  `tabIndex={0}`: a scrollable main column must be reachable by keyboard
  (axe `scrollable-region-focusable`). The global `:focus-visible` ring
  shows only on keyboard focus; the prototype is mouse-only.
- **D3. The reviewer's DevTools tools, set by the human** (ticket 24,
  2026-12-11). The reviewer gets the seven `chrome-devtools` tools the smoke
  test of ticket 03 checks (`take_snapshot`, `take_screenshot`,
  `list_console_messages`, `evaluate_script`, `navigate_page`, `click`,
  `resize_page`) plus `list_pages`, `select_page`, `get_css_styles`,
  `get_console_message`, `hover` and `press_key`. Tools that write files or
  change more than the page are left out. The human starts `npm run dev`
  before a run, as with Storybook (06 D15).
- **D4. `setViewport` leaves the window as it is outside Vitest** (ticket 04,
  review). `prd.md` and `plan.md` say `setViewport` resolves once
  `window.innerWidth` and `innerHeight` follow the given size. That holds
  under the **Story tests**. In the Storybook UI, `import('vitest/browser')`
  throws ("can be imported only inside the Browser Mode"), which stopped 55
  **Stories** (`App`, `AppShell`, `SnackbarHost`, `Test support/setViewport`)
  from rendering, since their `beforeEach` waits for it. The call now catches
  that error and returns at once, so the window keeps the Storybook UI's own
  size and the **Stories** render. Reason: Q20 and A5 require the Storybook
  UI to still load.
- **D5. The hook tests get a 15 s timeout, set by the human** (ticket 18,
  commit 2867237). `gates/claudeFolderGuard/claudeFolderGuard.test.ts` and
  `gates/dangerousGitGuard/dangerousGitGuard.test.ts` each gain
  `SPAWNS_HOOK = { timeout: 15_000 }`, passed to the tests that spawn the
  hook. The hook tests time out under load at the default timeout. These
  are gate files, which the ticket did not name; the human approved the
  change.
- **D6. Two shared story helpers were built inside component tickets**
  (tickets 13 and 14, review). The design log (item 3 of the planner's
  brief) says shared story or test helpers get their own ticket before the
  first component that needs them, and `prd.md` and `plan.md` name only `setViewport` and the Fake
  bridge. Two more helpers exist in `renderer/test-support/`:
  `takeElementAt` (ticket 13, commit f8613db as `elementAt`, renamed in
  77f1883), which returns the item at an index or throws, naming the index,
  and `stripIds` (ticket 14, commit 45a44d2), which removes ids and `url(#…)`
  references so two renders of the Logo compare equal. The **Stories** of
  tickets 13, 14, 15, 17 and 19 use them. Reason: both were found necessary
  while writing those **Stories** (the index lookups needed a typed guard
  under `noUncheckedIndexedAccess`; `useId` makes each Logo render's clip-path
  id unique), after the plan was fixed, and no ticket was added. Tickets 13
  and 14 now name them.

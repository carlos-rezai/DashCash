# Feature Checklist

Every feature, shipped and planned, in build order. The number is the feature folder's number in `docs/features/` and the order it is built in. Gates are features too: each arrives with the first feature that needs it.

Status: `planned` → `in-progress` (feature branch open) → `done` (merged into `main`) → `refactored` (refactor merged).

| No | Feature | Contents | Status |
| --- | --- | --- | --- |
| 01 | quality-gates | Workspace, pinned Node, `.npmrc`, TypeScript strict, ESLint, Prettier, Vitest, `npm run verify`, CI on push and PR, branch protection, commitlint (with the `@` and `#` rule), ticket check, data-file check, dependency-cruiser, CODEOWNERS, docs-drift check | refactored |
| 02 | supply-chain | Audit with an exceptions file and expiry, license allowlist, gitleaks and push protection, Renovate, actions pinned by SHA, daily scheduled run, the pull-request job in its own workflow, local commit-msg hook, Claude folder guard for `~/.claude/settings.json` | refactored |
| 03 | mutation-testing | StrykerJS on `packages/domain`, `scripts/` and `gates/`, informative first, then a break threshold that only goes up; the licence check fails closed on a malformed lockfile | refactored |
| 04 | desktop-shell | Electron main and preload with secure defaults and CSP, typed IPC bridge, SQLite and migrations, data folder, single instance, dev-only debug port, Playwright harness with the first end-to-end test, flaky quarantine | refactored |
| 05 | gate-maintenance | App protocol serves only the host dashcash; quarantined tests left out also when tagged or in a subfolder of `e2e/`, on Linux and Windows; Renovate titles from commit-message parts, `@types/node` capped at the Node major, TypeScript and Node majors held; gate wiring test split by what it checks, each problem finder a mutated module; shared date rules and today as a parameter in the audit and quarantine checks; Playwright config through the shared quarantine reader; `npm ci` installs the Electron binary; configurable debug port; break threshold raised to the measured score; dangerous-git hook blocks chained pushes (built by the human) | refactored |
| 06 | design-system | Theme and tokens, primitives, components, Storybook with story tests, accessibility check and MCP, every component has a story check, coverage on changed lines, reviewer gets the Storybook MCP tools | refactored |
| 07 | dependency-maintenance | Open advisories resolved: a targeted update by package name brings cross-spawn to 7.1.x and, with eslint 10.15.0 and typescript-eslint 8.74.0 (the newest 14 days old; Renovate brings 10.16.0 and 8.75.0 later), minimatch to 11.0.8 or later on the lint paths, the rest of the lockfile unchanged, 90-day audit exceptions for what no upgrade reaches, the stale glob exception removed, no overrides; Renovate without a schedule for its groups and lockfile maintenance, throttled by the 14-day release age | refactored |
| 08 | app-shell | First: YearTable's label check on the layout, not a computed keyword, and stories check the visible result (conventions); Renovate group titles in lower case, every group's commit message linted by the commitlint config. Then: the DevTools MCP installed and smoke-tested, AppShell, Sidebar with collapse, PageLayout, routing with persisted route and sidebar choice as user settings, empty pages, SnackbarHost, splash, LoadingOverlay, reviewer gets the DevTools MCP tools (built by the human) | refactored |
| 09 | security-maintenance | Main's red Daily run fixed: vite 8.4.1 (GHSA-p4f5-76q4-ffq7), dependency-cruiser 18.9.0 with semver 7.8.6 (GHSA-rfgr-cjwv-66j6), commitlint 21.3.0, which ignores only merge commits whose first line starts with Merge; a targeted lockfile update, no audit exceptions, no overrides | refactored |
| 10 | storybook-11 | Renovate's Storybook 11.0.2 (storybook, react-vite, addon-a11y, addon-mcp, addon-vitest, eslint-plugin-storybook), a targeted lockfile update; the glob audit exceptions removed and its Fixed version checked, the minimatch exceptions narrowed to the paths left; `skipLibCheck` dropped from the two Storybook projects if 11 fixes 06 D8's misplaced `@ts-expect-error`; the reviewer's Storybook MCP tool names checked | refactored |
| 11 | accounts | Five account types, anchor, AccountList, AccountCard, AccountFormModal, delete; the `Cents` lint rule | refactored |
| 12 | maintenance | The original error of a failed write reaches the caller, through one shared `runInTransaction`; exact heading checks in the Import and Dashboard end-to-end tests; `lint:deps` fails on an import it cannot resolve; npm's install-script allowlist, strict; `engines.node` a range within the Node major; stories compare rendered DOM with `isEqualNode` | done |
| 13 | categories | Kinds, 40 category colours, built-in Cash category, CategoryList, create, rename, delete-as-merge | refactored |
| 14 | maintenance-2 | Main refuses to change an account or a category that no longer exists, and an edit form closes once its account is gone; Buttons without an icon at the prototype's width; the formatting tree test, a second run of `format:check`, removed; `lint:deps` covers `gates/` and refuses import cycles; the coverage gate leaves out thin entry blocks; the advisory-fix logic a mutated module; Renovate's npm group split in four; shared readers and finders in the gates; stories for what the category provider and the Fake bridge keep; copied story helpers and table styles shared | done |
| 15 | hook-speed | The dangerous-git hook matches with bash's own `[[ =~ ]]` instead of a pipe into `grep` per pattern, so its tests stay under their time limit; it lets through a single file whose name starts with a dot, blocks `:/` as the whole tree, and wants `git commit` as its own command (built by the human) | done |
| 16 | rules | Merchant normalisation, exact and contains rules, PayPal and Klarna purpose matching, RuleList | in-progress |
| 17 | csv-import | Import wizard steps 1, 2 and 5: file, bank profile detection, column mapping, preview, duplicates, balance check, summary, commit | planned |
| 18 | import-categorising | Import wizard step 3: rule application, manual change creates and propagates a rule, reset, built-in cash rule | planned |
| 19 | recurring-and-transfers | Import wizard step 4: recurring and transfer detection, transfer linking, credit card settlement, recurring items on the account detail | planned |
| 20 | uncategorised | UncategorisedPage, sidebar counter, save as exact rule | planned |
| 21 | imported-files | Archive of original CSVs: download, edit and move, delete file only or file and transactions | planned |
| 22 | projection | Typical spending (median), mortgage plan, credit card reset, AccountDetail with YearTable and projection assumptions, sparkline | planned |
| 23 | dashboard | BalanceChart with ranges, toggles and payoff, BalanceTable with edit mode, both persisted; projected values marked by a cue other than colour strength, since contrast blocks (06 design log, D2; the chart's dashed projection line is one) | planned |
| 24 | saving | Streak rule, goals, StreakStrip, HeadroomMeter, SavingPanel, goal card | planned |
| 25 | compare | CompareTable with months and years, like-for-like comparison | planned |
| 26 | import-reminders | Last import per account, stale state, reminder snackbar, Settings page, ReminderSettings | planned |
| 27 | release-pipeline | electron-builder NSIS installer, release from a version tag, SBOM, installer smoke test, visual regression | planned |
| 28 | auto-update | UpdateSettings, update check, update snackbars | planned |
| 29 | data-settings | Database folder move, backup and restore, export, start page, BankProfiles | planned |

**Release 1.0:** every feature through 29 merged.

## Later

| Feature | Contents |
| --- | --- |
| manual-entry | Add a transaction by hand, reconciled with the matching CSV row on the next import |
| gate-maintenance-2 | "report verify's exit code" and "write files with the Write tool, never a heredoc" in the build, refactor and planner prompts (built by the human); the `.npmrc` gates ask npm itself (`npm config get ignore-scripts` in the project folder) instead of parsing `.npmrc`, so they can't drift from npm's own reading (14 ticket 14); the whole-tree forms the dangerous-git hook has never blocked (15 ticket 01; hook built by the human): a quoted `"."`, `'./'` or `":/"`, `*`, `:`, `:.`, `:(top)`, `src/..`, `"$PWD"`, a tab before the dot, two spaces after `git`, a backslash and a line break directly before the dot, options before the subcommand (`git -C <dir>`, `git --no-pager`, `git -c a.b=c`), `git checkout -f` without a path and `git switch --discard-changes` |

# Ubiquitous Language

## Delivery: features, tickets, commits

| Term | Definition | Aliases to avoid |
| --- | --- | --- |
| **Feature** (new) | One row of `docs/feature-checklist.md`, built on one branch and merged in one pull request. | Epic, story, item |
| **Feature folder** (new) | The folder `docs/features/<NN>-<feature>/` holding a feature's design log, PRD, plan, tickets and refactor plan. | Feature dir, spec folder |
| **Feature status** (new) | A feature's place in the checklist: `planned`, `in-progress`, `done` or `refactored`. | Phase, state |
| **Ticket** (new) | One numbered file `<nn>-<name>.md` in a feature folder, describing one vertical slice. | Issue, task, card |
| **Ticket number** (new) | The two-digit number `<nn>` that names a ticket and gives its build order. | Ticket id, issue number |
| **Ticket status** (new) | A ticket's front-matter field: `open`, `in-progress` or `done`. | State |
| **Refactor step** (new) | One numbered checklist line `- [ ] <nn> <description>` in a feature's `refactor-plan.md`. | Refactor ticket, refactor task |
| **Ticket commit** (new) | A commit that carries a ticket number; every `feat`, `fix` and `test` commit is one. | Work commit |
| **Planning commit** (new) | A `docs:` commit of the planning chain that carries no ticket number, such as `docs: [<feature>] add prd`. | Doc commit |
| **Commit header** (new) | The one-line commit message `<type>: [<feature>] <nn> <description>`. | Commit title, subject line |
| **Assumption** (new) | A planning answer no source settles, recorded as `**Assumption:**` in the design log for the human to confirm or overturn. | Guess, default, TBD |

## Gates and checks

| Term | Definition | Aliases to avoid |
| --- | --- | --- |
| **Gate** (new) | A check that must pass before a change can reach `main`. | Guard, hook, policy |
| **Verify** (new) | `npm run verify`: the one entry point that runs every gate except end-to-end tests, the same locally, for agents and in CI. | Check-all, CI script, precommit |
| **Verify full** (updated) | `npm run verify:full`: **Verify**, then the **App build**, then every **End-to-end test** and the **Render comparison**'s test against a built Storybook, run on every pull request into `main`. | Full CI, e2e run |
| **Branch range** (new) | The commits of the current branch not yet on `main`: `origin/main..HEAD`. | Diff, PR commits |
| **Ticket check** (new) | The gate that every commit in the branch range names an existing feature folder, ticket or refactor step. | Issue check, reference check |
| **Pull-request check** (new) | The gate, run only on pull requests into `main`, that every ticket is `done` or every refactor step is ticked, and that the PR title follows the commit header. | Merge check, done check |
| **Data file** (new) | A tracked `*.db`, `*.sqlite` or `*.csv` file outside `fixtures/`, or any `.env` file but `.env.example`, which the data-file check rejects. | Dump, export, real data |
| **Fixture** (new) | Invented test data in `fixtures/`; the only place a CSV may be committed. | Sample data, test dump, real export |
| **Docs drift** (new) | A path named in `README.md`, `CLAUDE.md` or `docs/*.md` that no longer exists in the repository. | Dead link, stale doc |
| **Ruleset** (new) | The GitHub rules on `main`, kept as code in `.github/rulesets/main.json`: pull request required, the `pull-request` check green and up to date, merge commits only. | Branch protection settings |
| **Required check** (updated) | The CI job the ruleset waits for before a merge: `pull-request`, the one job of the pull-request workflow, which runs on pull requests only. | Status, build badge |

## Supply chain

| Term | Definition | Aliases to avoid |
| --- | --- | --- |
| **Advisory** (new) | A published vulnerability report for an npm package, identified by its GHSA id. | CVE, vuln, alert |
| **Audit** (new) | The gate that fails on every advisory of any severity in the dependency tree that has no valid audit exception. | Security scan, npm check |
| **Audit exception** (new) | An entry in the audit exceptions file in `quality/` that accepts one advisory, with a reason, the date it was added and an expiry date at most 90 days later. | Ignore, waiver, suppression |
| **Expiry date** (updated) | The last day an **Audit exception** or a **Quarantine entry** is valid; from the day after, the **Audit** or the **Quarantine check** fails. | Deadline, TTL |
| **License allowlist** (new) | The SPDX licence ids in `quality/` that every package in the lockfile must carry. | Whitelist, licence policy |
| **Install-script allowlist** (new) | `allowScripts` in the root `package.json`: the packages, by name, whose install scripts npm may run; with `strict-allow-scripts` in `.npmrc`, `npm ci` fails on any other package that has one. | Script whitelist, trusted dependencies |
| **Secret scan** (new) | gitleaks in CI over the pushed commits, the pull request's commits or, in the daily run, the whole history. | Leak check, credential scan |
| **Push protection** (new) | GitHub's repository setting that refuses a push containing a known secret pattern. | Secret blocking |
| **Pinned action** (new) | A workflow `uses:` that names a full commit SHA, with its release as a trailing comment. | Locked action, tagged action |
| **Daily run** (updated) | The scheduled workflow on `main` whose jobs run the audit, the **Quarantine check**, a full-history secret scan and the **Mutation run**. | Nightly, cron job |
| **Renovate PR** (new) | A pull request from a `renovate/*` branch that updates dependencies, its commits naming the feature `supply-chain`. | Bot PR, dependency PR |
| **Commit-message parts** (updated) | Renovate's prefix, action, topic, extra and suffix, from which it assembles every commit message and **Renovate PR** title; `renovate.json` sets only these, never the whole message or title, and each group rule sets its topic to its lower-case `groupName`. | Commit template, PR title setting |
| **Hold rule** (new) | A Renovate rule that keeps a dependency back: Node and TypeScript majors disabled, `@types/node` capped at the major in `.nvmrc`; a human lifts it in a ticket. | Pin, freeze, ignore rule |
| **Release age** (new) | The days since a dependency version was published; Renovate proposes, and a ticket pins, only versions at least 14 days old. | Cooldown, quarantine, waiting period |
| **Lockfile refresh** (new) | Re-resolving every transitive dependency in `package-lock.json` to the newest version its range allows, the exact pins in `package.json` unchanged; Renovate's lockfile maintenance does it, titled "refresh the lockfile". | Lockfile maintenance, npm update, reinstall |
| **Targeted update** (new) | Updating in `package-lock.json`, by package name, only the packages that carry an **Advisory** and what a pin upgrade requires; every other entry keeps its committed version, and the **Release age** does not apply to the packages named. | Partial refresh, single-package update, npm update |
| **Dependency path** (new) | The chain of dependents through which the lockfile reaches a package, such as `eslint` → `@eslint/config-array` → `minimatch`. | Chain, route, dependency tree |
| **Fixed version** (new) | The lowest version of a package that an **Advisory** no longer affects, such as minimatch 11.0.8 for GHSA-c859-jr93-m5j4. | Patched version, safe version |
| **Stale audit exception** (new) | An **Audit exception** whose **Advisory** `npm audit` no longer reports; the **Audit** fails until it is removed. | Obsolete exception, dead exception |

## Mutation testing

| Term | Definition | Aliases to avoid |
| --- | --- | --- |
| **Mutation testing** (new) | The gate that changes **Shipping code** in `packages/domain`, `scripts/` and `gates/` one small edit at a time with StrykerJS and checks that the tests notice. | Test-quality check, fuzzing |
| **Mutant** (new) | One such edit of the code, such as a flipped condition or a removed statement. | Mutation, variant |
| **Killed mutant** (new) | A **Mutant** that makes at least one test fail or time out. | Detected, caught |
| **Surviving mutant** (new) | A **Mutant** that every test covering it still passes, or that no test covers: a gap in the tests. | Survivor, escaped mutant |
| **Mutation score** (new) | The share of **Mutants** killed, in percent of all **Mutants**. | Coverage, kill rate |
| **Mutation run** (new) | One run of `npm run test:mutation`: by hand, in the `pull-request` job of the **Required check**, or nightly as the `mutation` job of the **Daily run**. | Stryker job, mutation build |
| **Mutation report** (new) | The HTML report of a **Mutation run**, listing every **Surviving mutant**; the nightly run keeps it as a CI artifact. | Stryker output, dashboard |
| **Break threshold** (new) | The lowest **Mutation score** a **Mutation run** passes with; it is only ever raised, and lowering it needs a written decision. | Minimum score, ratchet value |
| **Informative gate** (new) | A gate that reports its result without failing, as **Mutation testing** does before its **Break threshold** is set. | Soft gate, warning mode |
| **Gate wiring** (new) | The npm scripts and CI workflow jobs that run the gates, each part pinned by the gate test of its own folder under `gates/`. | CI setup, pipeline config |
| **Problem finder** (new) | A function in a gate module that names, one line each, what a configuration lacks or holds beyond its **Gate wiring**; **Shipping code**, so **Mutation testing** mutates it. | Helper, matcher, validator |
| **Fail closed** (new) | What a gate does with input it cannot judge, such as a malformed lockfile or exceptions file: it fails instead of passing. | Strict mode, defensive check |

## Local feedback and agent guards

| Term | Definition | Aliases to avoid |
| --- | --- | --- |
| **Commit-msg hook** (new) | The local git hook that lints the message being committed with the commitlint config; feedback before the push, not a gate. | Pre-commit hook, local gate |
| **Dangerous-git hook** (updated) | The Claude Code hook that refuses an agent's destructive git commands; a `git push` that is chained with another command, that pushes to `main`, or that runs on a branch other than `feat/*` or `refactor/*`; and a `git commit` that is chained with another command or runs on `main`. | Git guard, push blocker |
| **Claude folder guard** (new) | The Claude Code hook that refuses an agent's change under the project's `.claude/` or to the home settings. | Edit blocker, sandbox |
| **Home settings** (new) | The user-level Claude Code settings file `~/.claude/settings.json`. | Global config, user config |

## Code structure

| Term | Definition | Aliases to avoid |
| --- | --- | --- |
| **Workspace** (new) | The npm workspace root that holds the members under `apps/*` and `packages/*`. | Monorepo root, project |
| **Workspace member** (new) | One package of the workspace, named `@dashcash/<folder>`: `domain`, `contract` or `desktop`. | Module, subproject |
| **Layer** (new) | One level of the renderer: tokens, primitives, components, features, layouts, pages, App; a layer imports only from layers below it. | Tier, level |
| **Layer rule** (updated) | A dependency-cruiser rule that forbids an import across the architecture: upwards between layers, into another feature, out of domain, into `test-support/` from shipping code, or of SQLite from outside `main/db/`. | Guard test, import rule |
| **Shipping code** (new) | Every source file that is not a test, a story, `test-support/` or `e2e/`. | Production code, src |

## Design system

| Term | Definition | Aliases to avoid |
| --- | --- | --- |
| **Theme** (new) | The one object holding every **Token** value the renderer's styles read, typed as styled-components' `DefaultTheme`. | Stylesheet, CSS variables, palette |
| **Token** (new) | One named value of the **Theme**: a colour, font, size, spacing, shadow or duration. | Variable, magic number |
| **Primitive** (new) | A React component of the primitives **Layer** built from **Tokens** only, such as Button, Amount or Loader. | Atom, base component |
| **Component** (new) | A React component of the components **Layer** built from **Primitives**, such as Card, Modal or YearTable. | Widget, molecule |
| **Feature component** (new) | A React component inside a feature module under `features/<name>/` that reads data, such as BalanceChart. | Container, smart component |
| **Tone** (new) | The named colour role a **Primitive** or **Component** takes, such as Amount's `auto`, Tag's `milestone` or Snackbar's `warning`, mapped to **Tokens**. | Colour, status, kind |
| **Control height** (new) | One of the two heights every interactive control has: md 36 px (forms, modals, page headers) or sm 28 px (toolbars, tables, card headers, snackbars). | Size, density |
| **Story** (new) | One named state of a **Primitive**, **Component** or **Feature component** in its stories file beside it. | Example, demo, fixture |
| **Play function** (new) | The interaction script of a **Story**: it clicks, types and asserts what the user sees. | Interaction test, script |
| **Story test** (new) | A **Story** run as a Vitest test in headless Chromium: it renders, runs its **Play function** and the **Accessibility check**. | Component test, snapshot test |
| **Accessibility check** (new) | axe run in every **Story test** through Storybook's a11y addon; a violation fails the test, colour contrast included, like every other rule (design log D1). | a11y lint, audit |
| **Story check** (new) | The gate that every **Primitive**, **Component** and **Feature component** has its stories file. | Story lint |
| **Storybook MCP** (new) | The MCP endpoint the running Storybook dev server serves, through which agents list and inspect **Stories**. | Storybook server, MCP plugin |
| **Render comparison** (new) | The two full-page screenshots `npm run compare:render` saves, of a prototype file and of a **Story** at the same width, for a review to compare; it judges nothing itself. | Visual regression, screenshot test |

## Money

| Term | Definition | Aliases to avoid |
| --- | --- | --- |
| **Cents** (new) | Money as a whole number of euro cents: the branded type every money value carries. | Amount, euros, float, value |
| **Money format** (new) | How **Cents** read on screen: German grouping and decimals, a no-break space before `€`, U+2212 for minus, such as `−86,40 €`. | Currency string, locale format |
| **Polarity** (new) | The colour of money by its sign: green above 0, red below 0, ink at 0. | Sign colour, red/green |
| **Milestone tone** (new) | The colour role of the mortgage payoff: the positive green, never the warning amber. | Payoff highlight, success colour |
| **Euro input** (new) | Money as the user types it, in German notation such as `1.529,60`, which the domain parses into **Cents** and writes back without `€`. | Amount string, price field |
| **`Cents` lint rule** (new) | The ESLint rule that reports a cast to **Cents** outside the domain's `cents` module and a money-named value typed as a plain `number`. | Money lint, number check |

## Accounts

| Term | Definition | Aliases to avoid |
| --- | --- | --- |
| **Account** (new) | One bank account the user tracks, with a name, an **Account type**, an **Anchor**, an optional **Goal** and, for a credit card, a **Settlement account**. | Wallet, bank, ledger |
| **Account type** (new) | One of five kinds of **Account**, `income`, `spending`, `savings`, `card` (shown "Credit card") and `mortgage`, which decides its **Projection rule** and **Goal kind**. | Kind, category, account kind |
| **Anchor** (new) | The balance the user enters when creating an **Account**, dated the **Anchor day**, from which history is calculated backwards and the projection forwards. | Opening balance, start balance, initial value |
| **Anchor day** (new) | The day an **Account** was created, on which its **Anchor** holds. | Creation date, start date |
| **Balance today** (updated) | An **Account**'s balance on **Today**: its **Anchor** plus its **Balance corrections** plus its **Transactions** after the **Anchor day**, which a mortgage subtracts. | Current balance, anchor, saldo |
| **Balance correction** (updated) | A dated amount that keeps a balance the user entered true: the difference to the **Balance today** when an **Account** is edited, or the opposite of **Transactions** an **Import** brings from before such an edit. | Adjustment, override, reset |
| **Restschuld** (new) | The **Balance today** of a mortgage: the debt left, stored positive and shown red. | Remaining debt, loan balance, Darlehen |
| **Goal** (new) | An **Account**'s monthly target in **Cents**, read by its **Goal kind**; 0 means no goal. | Target, savings goal, budget |
| **Goal kind** (new) | How an **Account type** reads its **Goal**: `grow` (grow by), `cap` (stay under, credit card) or `reduce` (reduce by, mortgage). | Goal type, goal mode |
| **Projection rule** (new) | The sentence that names how an **Account type** is projected, such as "Recurring items only". | Projection mode, forecast type |
| **Settlement account** (new) | The income or spending **Account** a credit card is settled from ("Settled from"), by a transfer on the 28th. | Linked account, parent account |
| **Imported history** (new) | The month-end balances before **Today** that imported transactions give an **Account**; none exists before the first import. | Past, actuals, seed |

## Categories

| Term | Definition | Aliases to avoid |
| --- | --- | --- |
| **Category** (new) | What an expense or income is for, such as Groceries, with a name, a **Category kind** and a **Category colour**. | Tag, label, group, budget |
| **Category kind** (new) | One of `variable`, `fixed` or `income`, chosen when a **Category** is created and never changed. | Category type, class |
| **Category colour** (new) | One of 40 numbered colours of equal lightness, stored as its number 1 to 40; its value is a **Token**. | Hex value, swatch, hue |
| **Free colour** (new) | A **Category colour** no **Category** has; a new **Category** gets the first one by number. | Available colour, unused colour |
| **Built-in category** (new) | Cash, the **Category** of cash withdrawals that every **Database** starts with; it can be renamed and recoloured but not deleted. | Default category, system category |
| **Category merge** (new) | The only way to delete a **Category**: its transactions and rules move to a **Replacement category**. | Delete category, reassign |
| **Replacement category** (new) | The other **Category**, picked by the user, that a **Category merge** moves everything to. | Target, fallback category |
| **Colour picker** (new) | The grid of the 40 **Category colours**, sorted by hue, in the form that creates or renames a **Category**. | Palette, swatches |

## Rules

| Term | Definition | Aliases to avoid |
| --- | --- | --- |
| **Rule** (new) | One entry of the one rule list: a **Rule match**, a **Pattern** and a **Rule field**, and the **Category** it gives a matching transaction. | Filter, mapping, remembered merchant |
| **Rule match** (new) | How a **Rule** compares its **Pattern**: `exact` (equal, a merchant the user approved once) or `contains` (a keyword anywhere in the text). | Match kind, operator |
| **Pattern** (new) | The text a **Rule** looks for, kept as typed and compared in the form of a **Normalised merchant**. | Keyword, search term, regex |
| **Rule field** (new) | The text of a transaction a **Rule** reads: merchant, purpose for PayPal, purpose for Klarna, or merchant and purpose together. | Column, source |
| **Merchant** (new) | The other party of a transaction as the bank names it, such as "REWE Markt GmbH". | Payee, vendor, Empfänger |
| **Purpose** (new) | The free text of a transaction beside its **Merchant**. | Reference, description, Verwendungszweck |
| **Normalised merchant** (new) | A **Merchant** in lower case without legal suffixes and numbers, such as "rewe markt"; a **Purpose** is normalised the same way. | Clean name, slug |
| **Payment provider** (new) | PayPal or Klarna: always the **Merchant** itself, so a **Rule** reads the **Purpose** instead. | Processor, gateway |
| **Hits** (new) | How many transactions a **Rule** has given its **Category**. | Matches, usage count |
| **Built-in rule** (new) | The cash rule, which gives withdrawals the **Built-in category**; it can be edited but not deleted, and is stored from 20 on. | Default rule, system rule |

## Import

| Term | Definition | Aliases to avoid |
| --- | --- | --- |
| **Import** (new) | One CSV of a bank stored into one **Account**, with its file name and the day it was made. | Upload, sync, load |
| **Import wizard** (new) | The steps on the Import **Page** that lead to an **Import**: File, Preview and Summary, later also Categories (20) and Recurring & transfers (21). | Import form, assistant |
| **Transaction** (new) | One booked movement of money on an **Account**, with its day, **Cents** as the bank signs them, **Merchant** and **Purpose**. | Booking, entry, record, Umsatz |
| **Header row** (new) | The row of a CSV that names its columns, not always the first line. | Title row, first line |
| **Closing line** (new) | A line below the last row of a CSV that states a balance or a total, such as "Kontostand"; it is no row. | Footer, total row, last line |
| **Column mapping** (new) | Which column of a CSV holds the date, the amount, the **Merchant**, the **Purpose** and the balance. | Field mapping, schema |
| **Bank profile** (new) | A saved **Column mapping** with the **Header row** it belongs to and the name of the **Account** it was first used for. It also holds the **Account** of its last **Import**, until that is deleted. | Bank format, template, CSV profile |
| **New bank format** (new) | A CSV whose **Header row** no **Bank profile** has. | Unknown bank, unsupported file |
| **Bank detection** (new) | Reading a CSV's **Header row** to find its **Bank profile** and the **Account** of that profile's last **Import**, before an **Account** is known. | Bank recognition, sniffing, auto-detect |
| **Import preview** (new) | What an **Import** would do, computed before anything is stored. | Dry run, draft |
| **Duplicate** (new) | A row of a CSV whose day, amount, **Normalised merchant** and **Purpose** equal those of a stored **Transaction** not yet matched by another row. It is a suspicion: the user sees it and decides. | Copy, repeat, double |
| **Kept duplicate** (new) | A **Duplicate** the user chose to import anyway; any other is skipped. | Forced row, approved duplicate |
| **New row** (new) | A readable row of a CSV that becomes a **Transaction**: one that is no **Duplicate**, or a **Kept duplicate**. | Added row, fresh row |
| **Pending row** (new) | A row of a CSV the bank marks as not booked yet ("Umsatz vorgemerkt" in its column Info); it is left out of the **Import**. | Open row, unbooked row, reservation |
| **Unreadable row** (new) | A row of a CSV, no **Pending row**, in which the date or the amount cannot be read, which has a filled cell beyond the **Header row**'s last column, or whose currency column holds no currency code; it blocks the **Import**. | Bad row, invalid row, error row |
| **Stated balance** (new) | The balance the newest row of a CSV states, for that row's day. | CSV balance, bank balance |
| **Balance check** (new) | The comparison of the **Stated balance** with the balance DashCash calculates for the same day, shown as a warning when they differ. | Reconciliation, balance test |
| **Last import** (new) | The day of an **Account**'s newest **Import**. | Import date, last sync |

## Coverage

| Term | Definition | Aliases to avoid |
| --- | --- | --- |
| **Changed lines** (new) | The lines of **Shipping code** added or changed between the merge base with `origin/main` and the working tree, plus every line of an untracked file. | Diff, patch, branch range |
| **Changed-lines coverage** (updated) | The share of coverable **Changed lines** that the unit tests or the **Story tests** run. One exception: the `if (import.meta.main)` block of a file under `scripts/` is left out when its body has at most three lines, because it runs only in a process of its own; a longer block counts in full. | Patch coverage, diff coverage |
| **Coverage threshold** (new) | The lowest **Changed-lines coverage** that **Verify** passes with, kept in a file in `quality/`; it is only ever raised. | Minimum coverage, coverage target |

## Desktop app

| Term | Definition | Aliases to avoid |
| --- | --- | --- |
| **Main process** (new) | Electron's Node process of the desktop member: it owns the window, the **Data folder**, the **Database** and the IPC handlers. | Backend, server |
| **Preload** (new) | The script that runs before the page in an isolated context and exposes the **Bridge**, nothing else. | Preload API, context script |
| **Renderer** (new) | The sandboxed page in the app's window, served by the **App protocol**; it reaches the **Main process** only through the **Bridge**. | Frontend, web view, UI process |
| **Contract** (new) | The **Workspace member** `@dashcash/contract`: every **Channel** with its request and response types, and the type of the **Bridge**. | API, IPC schema |
| **Channel** (new) | One named request and response of the **Contract**, written `<area>:<action>`, such as `app:info`. | Endpoint, route, IPC event |
| **Bridge** (new) | The object `window.dashcash` the **Preload** exposes; its `invoke` sends a request on a **Channel** the **Contract** lists and refuses any other. | ipcRenderer, preload API |
| **Sender check** (new) | The **Main process** refusing an IPC request whose frame is not on the app's origin, before any handler runs. | Origin check, auth |
| **App protocol** (updated) | The custom scheme `app://dashcash` that serves the built **Renderer** files to the host `dashcash` only, and nothing outside their folder. | File URL, local server |
| **App origins** (new) | The origins the app trusts as its own: `app://dashcash` always, plus the dev server's origin in `npm run dev`. | Allowed hosts, whitelist |
| **CSP** (new) | The Content Security Policy meta tag in the **Renderer**'s HTML, listing every source the page may load; anything unlisted is blocked. | Security header |
| **Secure defaults** (new) | The Electron security settings every window and session gets: sandbox and context isolation on, Node integration off, navigation, new windows, webviews and permissions refused. | Hardening flags |
| **Data folder** (new) | The folder holding the **Database** and the imported CSVs: Electron's `userData` (`%APPDATA%\DashCash` on Windows), or the folder in `DASHCASH_DATA_FOLDER` when set. | App data, profile, database folder |
| **Database** (new) | The SQLite file `dashcash.db` in the **Data folder**, opened once by the **Main process** through `main/db/`. | DB file, store |
| **Migration** (new) | One numbered schema change in the ordered list in `main/db/`; once merged it is never edited, only followed by another. | Schema update, upgrade script |
| **Schema version** (new) | The number of the last **Migration** applied to a **Database**, kept in SQLite's `user_version`. | DB version |
| **App version** (new) | The version of the desktop **Workspace member**, which the `app:info` **Channel** returns. | Build number, release |
| **App build** (new) | `npm run build`: the bundled main, preload and renderer in the desktop member's `out/` folder, which the **End-to-end tests** drive; not the installer. | Bundle, release build |
| **Electron binary** (new) | The Electron executable inside the installed `electron` package, which `npm ci` installs through the root `postinstall` script, so no test downloads it. | Electron download, runtime |
| **Single-instance lock** (new) | Electron's lock per **Data folder** that makes a second start focus the running window and quit. | Mutex, instance guard |
| **Debug port** (updated) | Chromium's remote debugging port on loopback, 9222 unless `DASHCASH_DEBUG_PORT` names another, open only when the app runs from `npm run dev`. | Inspector, DevTools port |
| **Startup error** (updated) | The native error box "DashCash couldn't start" shown, before quitting, when the **Data folder** or the **Database** cannot be opened or migrated, or when `DASHCASH_DEBUG_PORT` is no valid port in `npm run dev`. | Crash dialog |

## End-to-end tests and quarantine

| Term | Definition | Aliases to avoid |
| --- | --- | --- |
| **User flow** (new) | A goal the user reaches across pages, IPC and the **Database**, such as starting the app or importing a CSV. | Scenario, journey, use case |
| **End-to-end test** (new) | A Playwright test in `e2e/` that drives the **App build** through one **User flow**. | e2e, UI test, integration test |
| **App fixture** (new) | The Playwright fixture that gives each **End-to-end test** a fresh temporary **Data folder** and the launched app, and removes both afterwards. | Launcher, test harness |
| **Flaky test** (new) | A test that passes and fails on the same code. | Intermittent, unstable test |
| **Quarantine** (new) | The flaky-quarantine file in `quality/`: the **Flaky tests** left out of the end-to-end run until fixed or deleted. | Skip list, ignore list |
| **Quarantine entry** (new) | One test in the **Quarantine**, with its file, title, ticket, owner, the date it was added and an **Expiry date** at most 30 days later. | Exception, waiver |
| **Quarantine pattern** (new) | The regular expression built from one **Quarantine entry** that Playwright's `grepInvert` matches against a test's file, title and tags; it accepts either path separator and any tags after the title. | Grep, filter, skip pattern |
| **Entry date rules** (new) | The rules an **Audit exception** and a **Quarantine entry** share: added no later than today, and an **Expiry date** not before the added date and at most the limit after it (90 or 30 days). | Date checks, expiry logic |
| **Quarantine check** (new) | The gate, in **Verify** and the **Daily run**, that fails on a malformed **Quarantine**, a missing test or ticket file, or a **Quarantine entry** past its **Expiry date**. | Flaky check, expiry job |

## App shell and navigation

| Term | Definition | Aliases to avoid |
| --- | --- | --- |
| **Layout** (new) | A React component of the layouts **Layer**: page chrome without data, such as AppShell, Sidebar or PageLayout. | Template, frame, wrapper |
| **App shell** (new) | The AppShell **Layout**: the 64 px slot with the **Sidebar** on top and the scrolling main column around every **Page**. | Chrome, frame, desktop shell |
| **Sidebar** (new) | The navigation panel of the **App shell**: logo, version, the page links, the "To do" group, Settings and the collapse toggle. | Nav, menu, drawer |
| **Rail** (new) | The **Sidebar**'s compact 64 px form, icons only. | Collapsed sidebar, mini sidebar, compact mode |
| **Sidebar choice** (new) | The **Rail** or the expanded **Sidebar** the user picked with the toggle, kept as a **User setting**; without one the **Sidebar** is a **Rail** below a 1200 px window. | Compact preference, pinned state |
| **Page** (new) | One screen of the pages **Layer**, a PageLayout with feature modules, shown for one **Page id**. | Screen, view, tab |
| **Page id** (new) | The name of a **Page**: `dashboard`, `accounts`, `import`, `compare`, `categories`, `uncategorised` or `settings`. | Route name, page key |
| **Route** (new) | The **Page id** and account (`''` for none) the app shows; navigating sets it and keeps it as a **User setting**. | URL, path, location |
| **User setting** (new) | One preference the app keeps for the user in the **Database**'s settings table, read and written over the `settings:read` and `settings:write` **Channels**, such as the **Route** or the **Sidebar choice**. | Preference, localStorage, config |
| **Splash** (new) | The LoadingOverlay's full-screen splash variant, shown once at start for one loader loop and until the **User settings** are read. | Boot screen, loading screen |
| **Loading overlay** (new) | The LoadingOverlay's overlay variant: a backdrop with a raised panel that blocks the app during a long task. | Spinner, modal loader |
| **Snackbar host** (new) | The SnackbarHost **Component** that stacks the newest three snackbars at the bottom right. | Toaster, toast container |
| **Today** (new) | The calendar day the app treats as now: read once from the clock when the App starts and passed down by a provider, fixed at 26 Oct 2026 in **Stories** and tests; the domain takes it as a parameter. | Now, current date, `Date.now()` |
| **Fake bridge** (new) | The `test-support/` stand-in for `window.dashcash` in **Stories**: it answers each **Channel** from given values, records the requests and rejects where told. | Mock IPC, stub API |
| **DevTools MCP** (new) | The `chrome-devtools-mcp` server, a pinned root dev dependency, through which an agent inspects the app running from `npm run dev` on the **Debug port**. | Chrome MCP, browser tool |

## Relationships

- A **Feature** has exactly one **Feature folder**, one branch and one feature pull request.
- A **Feature folder** holds one or more **Tickets** and, after the merge, zero or one refactor plan with one or more **Refactor steps**.
- A **Ticket commit** names exactly one **Ticket**; a `refactor:` commit names exactly one **Refactor step**; a **Planning commit** names only its **Feature**.
- **Verify** runs every **Gate** except end-to-end tests; **Verify full** runs **Verify** plus build, end-to-end tests and the **Render comparison**'s test.
- The **Ruleset** names exactly one **Required check**, and that check runs **Verify full**, the **Pull-request check** and the **Mutation run**.
- A **Layer rule** constrains **Shipping code**; tests and stories may import `test-support/`.
- An **Advisory** fails the **Audit** unless exactly one **Audit exception** names it and its **Expiry date** has not passed; an **Audit exception** whose **Advisory** is no longer reported fails it too.
- The **Daily run** runs the **Audit**, a **Secret scan** and the **Mutation run**; the **Required check** runs **Verify full**, which includes the **Audit**, plus a **Secret scan** and the **Mutation run**.
- A **Renovate PR** passes the same **Required check** as a feature pull request; its workflows use only **Pinned actions**.
- The **Commit-msg hook** checks one message; the commit gate and the **Ticket check** check the whole **Branch range** in CI.
- (new) A **Mutation run** produces many **Mutants**, each either a **Killed mutant** or a **Surviving mutant**, one **Mutation score** and one **Mutation report**.
- (new) **Mutation testing** is an **Informative gate** until its **Break threshold** is set; from then on a **Mutation score** below it fails the **Mutation run**, turns the **Daily run** red and fails the **Required check**. It is not part of **Verify**; it runs in the **Required check** and in the **Daily run**.
- (new) Every gate must **Fail closed**: the licence check on a lockfile that is not an object with a `packages` object, the **Audit** on an unreadable report.
- (new) The **Renderer** reaches the **Main process** only through the **Bridge**; the **Bridge** sends only **Channels** of the **Contract**, and every request passes the **Sender check** before its handler runs.
- (new) A **Data folder** holds exactly one **Database** and has at most one running app, held by its **Single-instance lock**.
- (new) A **Database**'s **Schema version** is the number of **Migrations** applied; a **Schema version** above the newest **Migration**, or a failing **Migration**, ends in the **Startup error**.
- (new) **Verify full** builds the **App build** once and runs every **End-to-end test** against it, each in its own **Data folder** from the **App fixture**.
- (new) A **Quarantine entry** names exactly one **End-to-end test** and one **Ticket**; the **Quarantine check** fails **Verify** and the **Daily run** from the day after its **Expiry date**.
- (new) Each **Quarantine entry** gives exactly one **Quarantine pattern**; the **Audit** and the **Quarantine check** apply the same **Entry date rules**, each with its own limit, and both take today as a parameter.
- (new) Every **Renovate PR** title is assembled from the **Commit-message parts**; a **Hold rule** keeps a dependency from getting a PR for the held update.
- (new) An **Advisory** is first fixed by an upgrade or a **Targeted update** that brings every **Dependency path** to its **Fixed version**, the rest of the lockfile left to Renovate's lockfile maintenance (a **Lockfile refresh**); only an **Advisory** that no upgrade reaches gets an **Audit exception**, whose reason names its **Dependency paths**. npm `overrides` are never used.
- (new) Renovate has no schedule: a hosted run opens a **Renovate PR** for every update past its **Release age**, lockfile maintenance included.
- (new) Each part of the **Gate wiring** has one gate folder; its **Problem finder**, if it has one, is the module beside the test.
- (new) The **Dangerous-git hook** and the **Claude folder guard** are Claude Code hooks; neither is a **Gate**.
- (new) The **Theme** holds every **Token**; a **Primitive** reads only **Tokens**, a **Component** combines **Primitives**, and a **Feature component** combines both and reads data.
- (new) Every **Primitive**, **Component** and **Feature component** has exactly one stories file with one or more **Stories**; the **Story check** fails **Verify** when the file is missing.
- (new) Each **Story** is one **Story test**; its **Play function** and the **Accessibility check** run inside it, and **Verify** runs every **Story test**.
- (new) **Changed-lines coverage** counts the unit tests and the **Story tests** together; below the **Coverage threshold** it fails **Verify**.
- (new) The Amount **Primitive** shows **Cents** in the **Money format**, coloured by **Polarity** unless its **Tone** says otherwise; the payoff uses the **Milestone tone**.
- (new) The App shows exactly one **Page**, the one its **Route** names, inside exactly one **App shell** with one **Sidebar**; navigating stores the **Route** as a **User setting**.
- (new) The **Sidebar** is a **Rail** below a 1200 px window unless a **Sidebar choice** is stored; the **App shell** always reserves only the **Rail**'s width, so the expanded **Sidebar** covers the content and never moves it.
- (new) The **Splash** covers the **App shell** at start until one loader loop has passed and the **User settings** are read; a failed read leaves the defaults, the Dashboard and the automatic **Rail**.
- (new) Every **User setting** passes its **Contract** guard in the **Main process** on each write and each read; a stored value that fails it counts as unset.
- (new) A **Story** that reads data runs against a **Fake bridge**; a **Story** that shows **Today** gets the fixed day from a provider.
- (updated) Every **Renovate PR** title is assembled from the **Commit-message parts** and passes the commitlint config of the commit gate, each group's title included.
- (new) An **Account** has exactly one **Account type**, one **Anchor** with its **Anchor day**, zero or more **Balance corrections**, and a **Goal** (0 for none).
- (new) A credit card has at most one **Settlement account**, which is an income or spending **Account**; deleting that **Account** leaves the card without one.
- (new) Deleting an **Account** deletes its **Balance corrections** and, once they exist, its transactions and recurring items.
- (new) The **Balance today** is computed in the domain from the **Anchor** and the **Balance corrections**; editing it adds one **Balance correction**, none when the balance is unchanged.
- (new) Until the projection feature (24), an **Account** without **Imported history** shows no projection; from then on its **Balance today** is projected flat, and 0 for a credit card, until recurring items exist.
- (new) **Euro input** becomes **Cents** only through the domain; the **`Cents` lint rule** reports every other way in, a cast or a plain `number`.
- (new) A **Category** has exactly one **Category kind** and one **Category colour**; a **Category colour** belongs to at most one **Category** until all 40 are taken, then a new **Category** shares one.
- (new) A **Category merge** names exactly one **Category** and one other as its **Replacement category**; the **Built-in category** can be the replacement but never the one deleted.
- (new) A fresh **Database** holds exactly one **Category**, the **Built-in category** Cash.
- (new) A **Rule** names exactly one **Category**; a **Category** has zero or more **Rules**, and a **Category merge** moves them to the **Replacement category**.
- (new) At most one **Rule** decides a transaction: an exact one before a contains one, then the newest.
- (new) A transaction from a **Payment provider** is matched only by **Rules** whose **Rule field** is that provider's **Purpose**, or merchant and purpose together; every other transaction only by those on its **Merchant** or on both.
- (new) An **Import** belongs to exactly one **Account** and brings zero or more **Transactions**; deleting the **Account** deletes both.
- (new) A **Bank profile** has exactly one **Header row** and one **Column mapping**; a CSV matches at most one **Bank profile**, and an **Import** of a **New bank format** saves a new one.
- (new) Every row of a CSV is exactly one of these: a **New row**, a skipped **Duplicate**, a **Pending row** or an **Unreadable row**; one **Unreadable row** blocks the whole **Import**. A **Closing line** is no row.
- (new) A **Transaction** up to the **Anchor day** is history and leaves the **Balance today** as it is; so does one up to the day of a later edit of the balance, through a **Balance correction** the **Import** adds.
- (new) A CSV without a balance column has no **Stated balance**, so no **Balance check**.

## Example dialogue

> **Dev:** "The builder committed `feat: [csv-import] 07 add duplicate detection`, but the folder has only six **Tickets**. Will **Verify** catch it?"
> **Domain expert:** "Yes. The **Ticket check** walks the **Branch range** and fails because **Ticket number** 07 names no ticket file in the **Feature folder**."
> **Dev:** "And when all seven exist but one is still `in-progress`?"
> **Domain expert:** "**Verify** passes, because mid-feature that is normal. The **Pull-request check** fails on the pull request into `main`, and the **Ruleset** blocks the merge until the **Required check** is green."
> **Dev:** "What about `docs: [csv-import] add plan`? It has no number."
> **Domain expert:** "That is a **Planning commit**: it needs only the **Feature folder** to exist. Only **Ticket commits** and `refactor:` commits must carry a number."
> **Dev:** "Overnight a new **Advisory** came out for a lint plugin. Why is my branch red although I changed nothing?"
> **Domain expert:** "The **Daily run** and **Verify** both run the **Audit**. Either a **Renovate PR** brings the fix, or you ask for an **Audit exception** with a reason and an **Expiry date**; the day after that date the **Audit** fails again."
> **Dev:** "And if I mistype a **Commit header**? Does the **Commit-msg hook** stop the push?"
> **Domain expert:** "It stops the commit, before any push. It is feedback, not a **Gate**: the commit gate in CI still decides, over the whole **Branch range**."
> **Dev:** "My pull request is red, but **Verify full** passed. What broke?"
> **Domain expert:** "The **Mutation run** in the **Required check**. Your new gate script's tests leave **Surviving mutants**, so the **Mutation score** fell below the **Break threshold** and the merge is blocked. The log lists the survivors; add the missing tests. The **Daily run** turns red the same way, and there the **Mutation report** artifact shows them."
> **Dev:** "Can I lower the **Break threshold** instead?"
> **Domain expert:** "Only with a written decision, and only the human changes that gate file. Before the threshold was set, **Mutation testing** was an **Informative gate**: the same score would only have shown in the report."
> **Dev:** "The accounts page needs the list of accounts. Do I read the **Database** from the **Renderer**?"
> **Domain expert:** "Never. You add a **Channel** such as `accounts:list` to the **Contract**, a handler in the **Main process**, and a **Migration** for the table. The **Renderer** calls it through the **Bridge**, and the **Sender check** runs before your handler."
> **Dev:** "My **End-to-end test** for creating an account failed once in CI and passed on the rerun. Can I add a retry?"
> **Domain expert:** "No. A **Flaky test** is broken. Put it in the **Quarantine** with a **Ticket**, an owner and an **Expiry date** at most 30 days out; it leaves the run, and the day after that date the **Quarantine check** turns **Verify** and the **Daily run** red until the test is fixed or deleted."
> **Dev:** "Could the failure come from another test's data?"
> **Domain expert:** "Not if it uses the **App fixture**: each test gets its own **Data folder**, so its own **Database** and its own **Single-instance lock**."
> **Dev:** "The flaky test is tagged `@slow` and lives in a subfolder of `e2e/`. Will it still run on my Windows machine?"
> **Domain expert:** "No. Its **Quarantine pattern** accepts either path separator and any tags after the title. The **Quarantine check** judges the entry by the same **Entry date rules** as an **Audit exception**, only with 30 days instead of 90."
> **Dev:** "Renovate opened nothing for a new TypeScript major. Is it broken?"
> **Domain expert:** "That is a **Hold rule**: TypeScript majors wait until typescript-eslint supports them, and a human lifts the rule. Every PR Renovate does open gets its title from the **Commit-message parts**, so it still reads `chore: [supply-chain] update npm dependencies`."
> **Dev:** "The **Audit** is red: minimatch has a new **Advisory**, and its **Fixed version** is 11.0.8. Can I add an npm override?"
> **Domain expert:** "Never. Upgrade the dependents whose **Dependency paths** reach it, at a version past its **Release age**, then run a **Targeted update** of the packages that carry the **Advisory**, by name; the whole **Lockfile refresh** is left to Renovate's lockfile maintenance. Only a path no upgrade reaches, like Stryker's pinned minimatch, gets an **Audit exception** with a reason that names that path."
> **Dev:** "After the update the **Audit** still fails on an old glob exception."
> **Domain expert:** "That is a **Stale audit exception**: `npm audit` no longer reports its **Advisory**. Remove it. And no need to wait for Monday for Renovate: it has no schedule, so the next hosted run proposes whatever is past its **Release age**."
> **Dev:** "And if I break the daily job's wiring?"
> **Domain expert:** "Its gate test fails, and the **Problem finder** beside it names the missing step. Because the finder is **Shipping code**, **Mutation testing** also checks that its tests would notice."
> **Dev:** "I built a `HeadroomMeter` in the saving feature module. Is a Vitest test enough?"
> **Domain expert:** "No. It is a **Feature component**, so the **Story check** wants its stories file. Give it one **Story** per state, neutral, warning and danger, and a **Play function** where it reacts to the user. Each **Story** runs as a **Story test** in **Verify**."
> **Dev:** "The danger **Story** fails with 'ARIA meter nodes must have an accessible name'. The prototype shows no name."
> **Domain expert:** "That is the **Accessibility check**. Add the accessible name without changing what anyone sees, as the Switch's `ariaLabel` does. A colour-contrast failure fails it too, like every other rule; the human raised the faint and red colours to 4.5:1 (design log D1)."
> **Dev:** "The meter shows `−20,00 €`. Do I format it myself?"
> **Domain expert:** "Never. The amount is **Cents**; the Amount **Primitive** renders it in the **Money format** through the domain's formatter and colours it by **Polarity**, unless you pass a **Tone** such as `danger`. Colours come from **Tokens** of the **Theme**, never a hex in your styles."
> **Dev:** "My pull request is red on `check:coverage`, but every test passes."
> **Domain expert:** "Your **Changed-lines coverage** is under the **Coverage threshold**: some of your **Changed lines** run in no unit test and no **Story test**. The gate names them by file. Cover them; the threshold only goes up."
> **Dev:** "I collapsed the **Sidebar** to the **Rail**, restarted, and it came back collapsed on the Import **Page**. Is that `localStorage`?"
> **Domain expert:** "No. The **Route** and your **Sidebar choice** are **User settings** in the **Database**, read through `settings:read` while the **Splash** is up. Without a choice the **Sidebar** is a **Rail** only below a 1200 px window."
> **Dev:** "My AppShell **Story** always shows the **Rail**."
> **Domain expert:** "Story tests start in a small window. Size it with `setViewport` from `test-support/`; for the App's **Stories**, a **Fake bridge** answers the settings **Channels**, and a provider fixes **Today** at 26 Oct 2026."
> **Dev:** "Can the reviewer look at the running app the way it looks at **Stories**?"
> **Domain expert:** "Through the **DevTools MCP**, attached to the **Debug port** of `npm run dev`, once the human has given the reviewer its tools. It is a different server from the **Storybook MCP**."
> **Dev:** "The user edits Sparkasse's balance from 1.412,00 € to 1.529,60 €. Do I overwrite the **Anchor**?"
> **Domain expert:** "No. The **Anchor** stays as entered on the **Anchor day**. You store a **Balance correction** of +117,60 €, dated **Today**, so older months stay as they are; the **Balance today** is the **Anchor** plus its corrections, computed in the domain."
> **Dev:** "The field holds the text `1.529,60`. May I `parseFloat` it and cast to `Cents`?"
> **Domain expert:** "Never: the **`Cents` lint rule** reports the cast. That text is **Euro input**; `parseEuros` turns it into **Cents** or `null`, and a `null` balance keeps *Create account* disabled."
> **Dev:** "The Darlehen card shows its **Restschuld** in red. Is it stored negative?"
> **Domain expert:** "Positive: it is a debt, and the **Account type** `mortgage` tells the card to show it red. Its **Goal kind** is `reduce`, so a **Goal** of 955,00 € reads 'Reduce by 955,00 € per month'."
> **Dev:** "And the Visa card's 'Settled from'?"
> **Domain expert:** "Its **Settlement account**, an income or spending **Account**. Delete that account and the card simply has none until you pick another."
> **Dev:** "The user deletes the **Category** Hobbies. Do I set its transactions to no category?"
> **Domain expert:** "Never. Deleting is a **Category merge**: the user picks a **Replacement category**, and everything moves there first. Hobbies' **Category colour** is then a **Free colour** again."
> **Dev:** "And Cash?"
> **Domain expert:** "It is the **Built-in category**: rename it or give it another colour, but main refuses to merge it away. In a fresh app it is the only **Category** there is."
> **Dev:** "A transaction reads 'REWE Markt GmbH'. Which **Rule** gives it Groceries?"
> **Domain expert:** "The exact one with the **Pattern** 'rewe markt', because that is the **Normalised merchant**. A contains **Rule** 'MARKT' would match too, but an exact **Rule** always wins."
> **Dev:** "And a Spotify payment through PayPal?"
> **Domain expert:** "PayPal is a **Payment provider**, so its name says nothing. The **Rule field** is the **Purpose** for PayPal, and the **Pattern** 'spotify' is found there."
> **Dev:** "The user drops a Sparkasse CSV for the first time. Which **Bank profile** do I use?"
> **Domain expert:** "None: it is a **New bank format**, so the **Import wizard** shows the **Column mapping** once. The **Import** saves it with the **Header row**, and the next file of that bank is detected."
> **Dev:** "The next file overlaps, and it has two coffees of 3,50 € on one day. One is stored already."
> **Domain expert:** "Then one is a **Duplicate** and the other a **New row**. Identical rows are counted, never thrown together. And the **Duplicate** is never skipped silently: the **Import preview** shows it, and the user may make it a **Kept duplicate**."
> **Dev:** "Two rows say 'Umsatz vorgemerkt'."
> **Domain expert:** "Those are **Pending rows**. Leave them out and say how many; a later file brings them once they are booked."
> **Dev:** "One row's amount can't be read. Shall I skip it?"
> **Domain expert:** "Never silently. An **Unreadable row** blocks the **Import** until the **Column mapping** fits."
> **Dev:** "And if the **Stated balance** is 1,50 € below ours?"
> **Domain expert:** "The **Balance check** warns, and the user may import anyway."

## Flagged ambiguities

- "feature" means both a checklist **Feature** and the renderer's `features/` **Layer**. Use **Feature** for the checklist row; say "feature module" or the folder path `features/<name>/` for the layer.
- "step" means both a **Refactor step** and a step of the import wizard (19). Always qualify it: **Refactor step** or "wizard step".
- "layer" means both a renderer **Layer** and a test layer (domain, story, end-to-end) in `docs/conventions.md`. Use **Layer** for the renderer; say "test layer" for the other.
- "status" means both **Ticket status** (`open`, `in-progress`, `done`) and **Feature status** (`planned`, `in-progress`, `done`, `refactored`). Name which one.
- "issue" appears in skill names (`prd-to-issues`, `issue-loop`) but the files are **Tickets**; GitHub issues are not used. Say **Ticket**.
- "check" is used for a **Gate**, a CI job and a GitHub status. A **Gate** is the rule; the **Required check** is the CI job the **Ruleset** waits for.
- "hook" (new) means a git hook (the **Commit-msg hook**) and a Claude Code hook (the **Claude folder guard**, the dangerous-git hook). Name which one; neither is a **Gate**, because CI decides.
- "exception" (new) means an **Audit exception** and a thrown error. Say **Audit exception** for the file entry.
- "allowlist" (updated) means the **License allowlist** or the **Install-script allowlist**. Name which; accepted advisories are **Audit exceptions**, not an allowlist.
- "threshold" (updated) means the **Break threshold**, the **Coverage threshold** and Stryker's `high` and `low` thresholds, which only colour the **Mutation report**. Say **Break threshold** for the one that fails a **Mutation run**, **Coverage threshold** for the one that fails **Verify** on **Changed lines**.
- "coverage" (updated) means test coverage of lines and Stryker's per-test coverage of **Mutants**. The gate judges only **Changed-lines coverage**, never the coverage of the whole code. A **Mutation score** is not coverage; a **Mutant** no test reaches is a **Surviving mutant**.
- "nightly" and "daily" (new) name the same schedule: the **Mutation run** is a job of the **Daily run**, not a workflow of its own.
- "mutation" (new) is the technique; one edit is a **Mutant**. Avoid "a mutation" for a single edit.
- "workflow" (new) means a GitHub Actions file and the planning-and-build workflow of `docs/conventions.md`. Say "CI workflow" for the file, or name it: the push workflow, the pull-request workflow, the **Daily run**.
- "app" (new) means the product, Electron's `app` object, the renderer's `App/` **Layer**, the `app:` area of **Channels** and the **App protocol**. Say "the app" for the product only, and name the others.
- "data folder" (new): the settings page labels it "Database folder" (verbatim copy, 31), and Electron calls its default location `userData`. In code and docs it is the **Data folder**; `userData` is only its default.
- "contract", "bridge" and "API" (new) are three things: the **Contract** is the types package, the **Bridge** is the runtime object in the page, and the renderer's `api/` folder holds the calls a feature makes through the **Bridge**. Avoid "API" alone.
- "version" (new) means the **App version**, the **Schema version** and a dependency's version. Name which.
- "build" (new) means the **App build**, the issue-loop's build step and the installer (29). Say **App build** for `npm run build`, "installer" for 29.
- "quarantine" and "exception" (new): a **Quarantine entry** takes a **Flaky test** out of the run; an **Audit exception** accepts an **Advisory**. Both expire, in different files, with different limits (30 and 90 days).
- "harness" (new): the checklist's "Playwright harness" is the Playwright config, the **App fixture** and `npm run test:e2e` together; the **App fixture** is only the per-test part.
- "flow" (new): a **User flow** is what one **End-to-end test** covers; a behaviour inside one component or module is never one, and gets a story or a Vitest test.
- "feature numbers" (updated): on 2026-11-15 gate-maintenance was inserted as 05, on 2026-12-08 dependency-maintenance as 07, on 2026-12-18 security-maintenance as 09, on 2026-12-19 storybook-11 as 10, on 2026-12-22 maintenance as 12, on 2026-12-23 maintenance-2 as 14, on 2026-12-24 hook-speed as 15, on 2026-12-25 review-prompts as 17, and on 2026-12-26 render-compare as 18; each time the planned features moved up by one (now accounts is 11, categories is 13, rules is 16, and csv-import to data-settings are 19 to 31). The design logs, PRDs, plans and tickets keep the numbers of their day: read 01 to 04's 05 as 06, their 06 as 08, their 07 as 11, their 08 as 13, their 09 as 16 and their 10 to 22 as 19 to 31; 05 and 06's 07 as 08, their 08 as 11, their 09 as 13, their 10 as 16 and their 11 to 23 as 19 to 31; 07 and 08's 09 as 11, their 10 as 13, their 11 as 16 and their 12 to 24 as 19 to 31; 09's 10 as 11, its 11 as 13, its 12 as 16 and its 13 to 25 as 19 to 31; 10 and 11's 12 as 13, their 13 as 16 and their 14 to 26 as 19 to 31; 12 and 13's 14 as 16 and their 15 to 27 as 19 to 31; 14's 15 as 16 and its 16 to 28 as 19 to 31; 15 and 16's 17 to 29 as 19 to 31; and 17's 18 to 30 as 19 to 31.
- "tag" (new) means a Playwright test tag (`@slow`), which a **Quarantine pattern** accepts, and a git tag, which only a release makes (29). Name which one.
- "hold" and "disabled" (new) both name a **Hold rule**, whatever Renovate option it uses (`enabled: false` or `allowedVersions`). Say **Hold rule**.
- "hook" (updated): the dangerous-git hook is now the **Dangerous-git hook**.
- "debug port" (new) is only the **Debug port** of `npm run dev`; the port Playwright opens to drive the **App build** is Playwright's own and not part of the app.
- "component" (new) means any React component and the components **Layer**. Say **Primitive**, **Component** or **Feature component** for the three kinds, and "React component" for any of them.
- "story" (new) means a Storybook **Story** and a PRD's user story. Say **Story** for Storybook and "user story" for the PRD.
- "variant" and "tone" (new): a Button's `variant` is its look (primary, secondary, ghost, danger), a Loader's its motion (draw, march, orbit, grow), a Logo's its form (full, mark). A **Tone** is always a colour role.
- "milestone" (new) means the **Milestone tone** of the mortgage payoff and a streak's next milestone (3, 6, 12 …, from 26). Name which.
- "amount" (new) means the Amount **Primitive** and a sum of money. Money is **Cents**; Amount is the **Primitive** that shows it.
- "token" (new) is only a **Token** of the **Theme**, never a parser or login token.
- "Chromium" (new) means the headless browser `npm ci` installs for the **Story tests** and the **Render comparison**, not the Chromium inside the **Electron binary**, which runs the app and the **End-to-end tests**.
- "lockfile maintenance" (new) is Renovate's option and PR; the change it makes is a **Lockfile refresh**, also when done by hand. Say **Lockfile refresh** for the change.
- "release age" (new) is only the **Release age** of a dependency version. It is not a **Quarantine**, which takes a **Flaky test** out of the run.
- "path" (new) means a file path and a **Dependency path**. Say **Dependency path** for a chain of dependents.
- "fix" (new) means a **Fixed version** of a package and a `fix:` commit. Say **Fixed version** for the version.
- "settings" (new) means **User settings**, the Settings **Page** (28, 31) and Claude Code's settings files (the **Home settings**). Say **User setting** for a stored preference, "Settings page" for the screen.
- "page" (new) means a **Page** of the pages **Layer**, the **Renderer**'s web page in the window, and Playwright's `page`. Say **Page** for the screen only, **Renderer** for the window's content.
- "shell" (new) means the **App shell**, the desktop-shell feature 04 (the **Main process**, **Preload** and window) and a command shell. Say **App shell** for the AppShell **Layout**.
- "route" (new) is only the **Route** of the app; it stays an alias to avoid for a **Channel** and a **Dependency path**.
- "compact", "collapsed" and "rail" (new) name one form of the **Sidebar**: say **Rail**; "collapse" and "expand" are only the toggle's actions.
- "overlay" (new) means the **Loading overlay** and the expanded **Sidebar** lying over the content. Say **Loading overlay** for the component's variant; the **Sidebar** "covers" the content.
- "toast" (new): store.js keeps its snackbars in `toasts`. Say snackbar, and **Snackbar host** for the stack.
- "today" (new) is **Today**: the day the app reads at start, or the design's fixed 26 Oct 2026 in **Stories** and tests. In the domain it is always a parameter.
- "MCP" (new) means the **Storybook MCP** and the **DevTools MCP**. Name which.
- "smoke test" (new) means the **DevTools MCP**'s test in `gates/` and the installer smoke test of the release pipeline (29). Name which.
- "anchor" (new): store.js's `anchor` is the balance today; in DashCash the **Anchor** is only the balance entered at creation, and the **Balance today** adds the **Balance corrections**. Say **Balance today** for what the card shows.
- "card" (new) means the credit-card **Account type** (`card`, shown "Credit card"), the Card **Component** and the AccountCard **Feature component**. Say "credit card" for the type, Card or AccountCard for the React components.
- "type" and "kind" (updated): an **Account type** (income … mortgage), a **Goal kind** (grow, cap, reduce), a **Category kind** (variable, fixed, income) and later a transaction's kind (expense, income, transfer). Always name which; "income" alone can mean three of them.
- "linked" (new): store.js calls the **Settlement account** `linked`; the form labels it "Settled from". Say **Settlement account**.
- "goal" (new) means an **Account**'s monthly **Goal** and the Goal card on the account detail (24, 26). Say **Goal** for the amount, "Goal card" for the card.
- "balance" (updated) means the **Balance today**, the **Anchor**, a month-end balance of **Imported history** and a CSV's **Stated balance**. Name which; a mortgage's balance is its **Restschuld**.
- "history" (new) is **Imported history**, never the git history of the repository or a browser history.
- "merge" (new) means a **Category merge** and the git merge of a pull request. Say **Category merge** for the first; the screen says "Delete and merge".
- "category" (new) means a **Category** of money. `docs/conventions.md` also calls folders such as `primitives/` or the domain's `accounts/` "category folders"; say "folder" for those.
- "colour" (new): a **Category colour** is a number, the **Token** behind it a value, and a **Tone** a role. store.js and the **Theme** spell `color`; the domain, the **Contract** and the **Database** say `colour`.
- "built-in" (updated) means the **Built-in category** and the **Built-in rule** (20). Name which.
- "rule" (new) means a **Rule** of the rule list, a **Layer rule**, a **Hold rule**, a **Projection rule**, the **`Cents` lint rule**, the **Entry date rules** and the streak rule (26). Only the first is **Rule** alone; name the others in full.
- "match" (new) means a **Rule match** (`exact`, `contains`) and a **Rule** matching a transaction. Say **Rule match** for the first.
- "pattern" (new) means a **Rule**'s **Pattern** and a **Quarantine pattern**. A **Pattern** is plain text, never a regular expression.
- "purpose matching" (new) is matching on the **Purpose**; no **Rule** reads both texts but the **Built-in rule**.
- "import" (new) means the **Import** of a CSV and a TypeScript `import`. Say "module import" for the second.
- "profile" (new) is only the **Bank profile**; it stays an alias to avoid for the **Data folder**.
- "transaction" (new) means a **Transaction** and a transaction of the **Database** (`runInTransaction`). Say "database transaction" for the second.
- "duplicate" (new): two identical rows within one CSV are not **Duplicates** of each other; only a stored **Transaction** makes a row one.
- "mapping" (new) is the **Column mapping** of a CSV; a **Rule** gives a **Category**, it maps nothing.
- "row" (new) means a row of a CSV, of a table on screen and of the **Database**. Say **New row**, **Duplicate**, **Pending row** or **Unreadable row** for a CSV's, and **Transaction** once it is stored.
- "preview" (new) means the **Import preview** and the Preview step of the **Import wizard**. Name which.

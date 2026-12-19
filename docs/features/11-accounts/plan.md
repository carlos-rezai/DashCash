# Plan: 11 accounts

> Source PRD: `prd.md`. Decisions: `design-log.md` (Q1–Q38, A1–A7,
> P1–P3). Terms in bold are defined in `docs/ubiquitous-language.md`.

## Architectural decisions

Durable decisions that apply across all phases:

- **Routes**: unchanged. The **Route** stays `{ page: PageId; accountId:
  string }`; nothing in 11 navigates with an `accountId`. AccountsPage takes
  no props and passes AccountList an `onOpenAccount` that does nothing
  until 19 (Q21).
- **IPC channels**: `accounts:list` (`{ request: undefined; response:
  Account[] }`), `accounts:create` (`{ request: AccountDraft; response:
  undefined }`), `accounts:update` (`{ request: AccountDraft & { id:
  string }; response: undefined }`), `accounts:delete` (`{ request: { id:
  string }; response: undefined }`). Each joins `ChannelMap`, the runtime
  **Channel** list and `startApp`'s handler map in the phase that adds it
  in main, before the component that calls it (Q5, Q28). Main narrows every
  write request with its **Contract** guard before writing and throws,
  writing nothing, when it fails; an update or delete of an unknown id
  changes nothing and succeeds. The renderer calls each **Channel** through
  one module in `features/accounts/api/<name>/` that returns the
  **Bridge**'s promise.
- **Schema**: `MIGRATIONS` gains version 2, `create the accounts tables`,
  exactly Q27: `accounts (id TEXT PRIMARY KEY, name TEXT NOT NULL, type
  TEXT NOT NULL, anchor_cents INTEGER NOT NULL, anchor_day TEXT NOT NULL,
  goal_cents INTEGER NOT NULL, settled_from TEXT REFERENCES accounts(id) ON
  DELETE SET NULL)` and `balance_corrections (id INTEGER PRIMARY KEY,
  account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE, day
  TEXT NOT NULL, cents INTEGER NOT NULL)`. Ids from `crypto.randomUUID()` in
  main; the list is ordered by `rowid`; values are checked in code, never
  by SQLite. A **Migration** is never edited once committed.
- **Key models**:
  - Domain (`packages/domain/src/`): `accounts/accountTypes/`
    (`ACCOUNT_TYPES = ['income', 'spending', 'savings', 'card',
    'mortgage']`, `AccountType`, `isAccountType`, per type label, **Goal
    kind** `grow | cap | reduce` and **Projection rule**, verbatim from
    store.js `TYPES`); `accounts/balanceToday/` (`computeBalanceToday`,
    `computeBalanceCorrection`); `money/cents/` gains `isCents`;
    `money/parseEuros/`; `money/formatCentsForInput/`;
    `saving/describeGoal/`; `projection/projectWithoutHistory/`. All money
    is **Cents**; "today" is never read inside the domain.
  - **Contract**: `Account = { id, name, type: AccountType, balanceToday:
    Cents, goal: Cents, settledFrom: string | null }`; `AccountDraft = {
    name, type, balanceToday: Cents, goal: Cents, settledFrom: string |
    null, today: string }` (`today` is **Today** as `YYYY-MM-DD`); guards
    `isIsoDay`, `isAccountDraft`, `isAccountUpdate`, `isAccountDelete`,
    with the failures of the PRD (Contract). The contract imports
    `AccountType`, `isAccountType`, `Cents` and `isCents` from the domain
    and names `@dashcash/domain` in its package manifest (A6).
  - Renderer data: `AccountsProvider` and `useAccounts(): { status:
    'loading' | 'ready' | 'failed'; accounts: Account[]; createAccount;
    updateAccount; deleteAccount }` in `features/accounts/useAccounts/`,
    mounted by the App around the shell inside `TodayProvider`. One read at
    mount; every write calls its **Channel**, then re-reads; it resolves
    once both have settled and rejects only when the write rejects; a
    failed read or re-read is `failed` (A2). `useAccounts()` outside its
    provider throws, naming it.
- **Renderer placement**: `features/accounts/` holds `AccountCard/`,
  `AccountList/`, `AccountFormModal/` (each `Name.tsx`, `Name.styles.ts`,
  `Name.stories.tsx`), `useAccounts/`, `api/listAccounts/`,
  `api/createAccount/`, `api/updateAccount/`, `api/deleteAccount/` and one
  `index.ts`, which exports `AccountsProvider` and AccountList only. Utils:
  `utils/formatShortMonth/` (A7) and `utils/formatIsoDay/` (Q34), in
  `utils/index.ts`. The helper: `test-support/fakeAccounts/`
  (`installFakeAccounts`, `SAMPLE_ACCOUNTS`, A4). The **Layer rules** stay as
  they are.
- **Props** (SPEC §3): AccountCard `accountId`, `onOpen(id)`, `onEdit(id)`;
  AccountList `onOpenAccount(id)`; AccountFormModal `open`, `accountId?`
  (`''` is absent), `onClose`, `onDeleted?`.
- **Styling**: 1:1 with `AccountCard.dc.html`, `AccountList.dc.html` and
  `AccountFormModal.dc.html`; every value a **Theme** token, existing ones
  reused first, 300 px and 330 px added with exactly those values; copy
  and German number formatting verbatim. Every prototype class state
  (hover, focus-visible) is built and has a **Story**; a rule that changes
  nothing visible is left out and listed in the ticket's Notes (the card
  frame's `--sb-hover` tint if no **Story** can fail without it, Q15; the
  Type options' colours, Q25).
- **Stories**: titled by **Layer** (P2): `Features/AccountCard`,
  `Features/AccountList`, `Features/AccountFormModal`,
  `Features/useAccounts`, `Test support/fakeAccounts`; `Pages/AccountsPage`
  and `App/App` keep theirs. Every accounts **Story** installs its data with
  `installFakeAccounts` and renders inside an `AccountsProvider` and a
  `TodayProvider` fixed at 26 Oct 2026, composed in its own story file; no
  shared helper beyond `fakeAccounts` (P3). Hover is read from the `:hover`
  rule (`readHoveredStyle`), focus driven with `userEvent.tab()`, resting
  colours read inside a `pointer-events: none` container.
- **Test layers**:
  - Domain (Vitest, mutated; the **Break threshold** of 83 holds): every
    store.js rule translated (PRD, Testing Decisions).
  - Vitest: the **Contract** guards and **Channel** list; **Migration** 2
    and the four `main/db/` modules against in-memory `node:sqlite`;
    `startApp`'s wiring with the fake Electron; the four `api/` modules
    against a stubbed **Bridge**; `formatShortMonth`, `formatIsoDay`;
    `useAccounts` outside a provider.
  - **Story tests** with the **Accessibility check** for the helper, the
    provider, the three components, AccountsPage and the App.
  - Gate tests: `gates/lint/lint.test.ts` (phase 1).
  - **End-to-end tests**: `e2e/create-account.spec.ts` (phase 15),
    `e2e/edit-account.spec.ts` (phase 19), `e2e/delete-account.spec.ts`
    (phase 21), each RED in the phase that completes its flow, none reading
    a date.
- **Every phase**: before its RED commit,
  `node_modules/.bin/prettier --check <files>`,
  `node_modules/.bin/eslint <files>` and `npm run typecheck` run clean on
  the files written, so RED fails only on the missing behaviour (Q5).
  Every new assertion is shown failing without its change before it is
  kept. The same agents write the code and its tests through the
  issue-loop's RED and GREEN steps, and every ticket says so (story 67).
  Phases 11, 15, 19 and 21 change what the app shows and finish with
  `npm run verify:full`; the others with `npm run verify`.
- **Gate files the phases name** (Q33): `eslint.config.js` and
  `gates/lint/lint.test.ts`, phase 1 only; so `/feature-pipeline` pauses
  for the human's `go` (story 66). Not gate files: the domain, contract and
  main modules, the migrations, the stories, `e2e/`, the contract's
  package manifest, `docs/`.
- **Stop and report**: a gate file no phase names, a change to `.claude/`,
  a prototype rule that seems to need styling it lacks, a failing test that
  looks wrong, or a **Verify** failure outside the phase's files.

The phases follow the ticket cut of the design log (Q5, A1): one component
per phase, each new domain module and the shared helper in a phase of its
own before the first component that needs it. They form four vertical
slices, each ending in a phase the running app proves (P1): stored accounts
on the Accounts page (phases 2–11), creating (12–15), editing (16–19) and
deleting (20–21). Phase 1, the lint rule, comes first so every later phase
is written against it.

---

## Phase 1: The `Cents` lint rule

**User stories**: 1, 2, 3, 4, 5, 6, 65, 66, 67

### What to build

ESLint reports money that bypasses **Cents**. Two `no-restricted-syntax`
selectors cover every TypeScript file in `apps/` and `packages/`, tests and
stories included, as errors: a type assertion to `Cents` (`as Cents`,
`<Cents>`) anywhere but `packages/domain/src/money/cents/cents.ts`, and a
`number` annotation on a parameter, property or variable whose name is
money (`cents`, a name ending in `Cents`, or one starting with `amount`,
`anchor`, `balance`, `budget`, `goal`, `payment` or `spent` followed by
nothing or an upper-case letter). The domain's block lists all four
selectors, the two new ones beside `Date.now()` and `new Date()`, since a
later `no-restricted-syntax` replaces an earlier one for the same files.
`YearTable.stories.tsx`'s `cents` and `startBalance` become **Cents**, so
the repository lints clean the moment the rule lands.

### Acceptance criteria

- [ ] A RED commit adds the gate samples to `gates/lint/lint.test.ts` and
      fails on them.
- [ ] Samples linted with the real config: a cast reports; each money name
      with `number` reports; the twins pass (`toCents(…)`, `cents: Cents`,
      `count: number`, `goalKind: string`, the cast inside `cents.ts`); a
      domain sample still reports `Date.now()`.
- [ ] `eslint.config.js` carries both selectors as errors over `apps/` and
      `packages/`; the domain block holds all four.
- [ ] `YearTable.stories.tsx` declares its money as **Cents**; `npm run
      lint` and `lintTree.test.ts` pass with zero warnings.
- [ ] The ticket names `eslint.config.js` and `gates/lint/lint.test.ts` as
      the gate files it changes.
- [ ] `npm run verify` is green.

---

## Slice A: stored accounts on the Accounts page

## Phase 2: Account types

**User stories**: 7, 8, 9 (the domain), 65, 67

### What to build

`packages/domain/src/accounts/` exists, and `docs/conventions.md`'s domain
folder list names it. `accounts/accountTypes/` gives `ACCOUNT_TYPES` in
store.js's order, `AccountType` derived from it, `isAccountType(value)`, and
per type its label ("Income", "Spending", "Savings", "Credit card",
"Mortgage"), **Goal kind** and **Projection rule**, verbatim from store.js
`TYPES` (Q7). No colour: that is the **Token** `theme.color.account[type]`.

### Acceptance criteria

- [ ] A RED commit adds the domain tests and fails on them.
- [ ] Tests: the order of `ACCOUNT_TYPES`; each type's label, **Goal kind**
      and **Projection rule** exactly; `isAccountType` for each type and
      for other strings, `undefined` and non-strings.
- [ ] `docs/conventions.md`'s folder structure lists `accounts/` among the
      domain folders.
- [ ] The **Mutation score** stays at or above the **Break threshold**.
- [ ] `npm run verify` is green.

---

## Phase 3: Balance today and Balance correction

**User stories**: 10, 11, 12, 13 (the domain), 65, 67

### What to build

`accounts/balanceToday/` gives `computeBalanceToday(anchor, corrections):
Cents`, the **Anchor** plus every **Balance correction**, and
`computeBalanceCorrection(balanceToday, entered): Cents`, the entered
balance minus the **Balance today**, where 0 means no correction is stored
(Q11).

### Acceptance criteria

- [ ] A RED commit adds the domain tests and fails on them.
- [ ] `computeBalanceToday`: no corrections, several, negative values.
- [ ] `computeBalanceCorrection`: up, down, 0.
- [ ] The **Mutation score** stays at or above the **Break threshold**.
- [ ] `npm run verify` is green.

---

## Phase 4: Accounts list in main

**User stories**: 21, 22, 24, 65, 67

### What to build

The stored accounts can be read from the **Database** over IPC. The domain's
`money/cents/` gains `isCents(value): value is Cents`, a safe integer. The
**Contract** gains `Account` and `accounts:list` and declares its dependency
on the domain (A6). `MIGRATIONS` gains version 2 with both tables of Q27,
so a **Database** at **Schema version** 1 migrates with its settings kept.
`main/db/listAccounts/` returns every **Account** in creation order, its
**Balance today** from `computeBalanceToday` over its corrections, its
**Goal** and **Settlement account**. `startApp` registers the handler beside
the existing ones.

### Acceptance criteria

- [ ] A RED commit adds the unit tests and fails on them.
- [ ] `isCents`: safe integers in, fractions, unsafe integers, `NaN` and
      non-numbers out.
- [ ] The **Channel** list holds `accounts:list`.
- [ ] **Migration** tests: a new **Database** has both tables at version 2;
      a version-1 **Database** migrates with its settings rows kept.
- [ ] `listAccounts` against in-memory `node:sqlite`: an empty table reads
      `[]`; rows come back in creation order; the **Balance today** adds the
      corrections; `settledFrom` is the stored id or `null`.
- [ ] `startApp` with the fake Electron registers the `accounts:list`
      handler on the opened **Database**.
- [ ] The contract's package manifest names `@dashcash/domain`; `lint:deps`
      passes.
- [ ] `npm run verify` is green.

---

## Phase 5: Fake accounts story helper

**User stories**: 28, 29, 65, 67

### What to build

`renderer/test-support/fakeAccounts/` gives `installFakeAccounts(accounts,
options?): FakeBridge` (A4). It installs the **Fake bridge** with an
in-memory copy of `accounts` that answers `accounts:list` with a copy, in
order; `options.pending` and `options.failing` name accounts **Channels**
that stay pending or reject; `options.handlers` answers every other
**Channel**. It returns the **Fake bridge** with its recorded requests and
exports `SAMPLE_ACCOUNTS`, store.js's five invented accounts with store.js's
ids (PRD, Fake accounts). The write **Channels** join it in phases 13, 17
and 20.

### Acceptance criteria

- [ ] A RED commit adds the helper's **Story** and fails on it.
- [ ] The **Story** shows: `accounts:list` answering the accounts in order,
      as a copy (changing the answer leaves the next answer as it was); a
      pending `accounts:list`; a failing one; another **Channel** answered
      from `options.handlers`; the recorded requests.
- [ ] `SAMPLE_ACCOUNTS` holds the five accounts with their names, types,
      balances, goals and the Visa Card settled from Postbank Giro.
- [ ] No **Shipping code** imports the helper (`lint:deps`).
- [ ] `npm run verify` is green.

---

## Phase 6: Accounts provider

**User stories**: 30, 31, 65, 67

### What to build

`features/accounts/api/listAccounts/` calls `accounts:list`.
`features/accounts/useAccounts/` gives `AccountsProvider` and
`useAccounts()`, which so far returns `status` and `accounts`: `loading`
until the first read settles, then `ready` with the list or `failed`. The
write functions join it with the modal phases that call them (14, 18, 21).
`features/accounts/index.ts` exports `AccountsProvider`. Its **Story**
renders a small consumer inside the provider over the fake accounts (A1).

### Acceptance criteria

- [ ] A RED commit adds the `api/` unit test, the `useAccounts` unit test
      and the provider's **Story**, and fails on them.
- [ ] `listAccounts` returns the **Bridge**'s promise for `accounts:list`.
- [ ] `useAccounts()` outside a provider throws an error naming
      `AccountsProvider`.
- [ ] **Story**: `loading` while `accounts:list` is pending; `ready` with
      the accounts in order; `failed` when it rejects; one read at mount
      (the recorded requests).
- [ ] `npm run verify` is green.

---

## Phase 7: Goal sentence

**User stories**: 19, 20 (the domain), 65, 67

### What to build

`saving/describeGoal/` gives `describeGoal(type, goal): string`: "No goal"
for 0; otherwise "Grow by …", "Stay under …" or "Reduce by …" followed by
" per month" by the type's **Goal kind**, the amount through `formatCents`
(Q10). A negative goal reads as entered.

### Acceptance criteria

- [ ] A RED commit adds the domain tests and fails on them.
- [ ] Tests: "Grow by 50,00 € per month" (income, spending, savings), "Stay
      under 150,00 € per month" (credit card), "Reduce by 955,00 € per
      month" (mortgage), "No goal" for 0 on every **Goal kind**, a negative
      goal, the no-break space of `formatCents`.
- [ ] The **Mutation score** stays at or above the **Break threshold**.
- [ ] `npm run verify` is green.

---

## Phase 8: AccountCard

**User stories**: 19, 20, 32, 33, 34, 37 (the Goal row), 38, 39, 65, 67

### What to build

AccountCard, 1:1 with `AccountCard.dc.html` (Q13, Q14, Q16, Q19): it reads
its account from `useAccounts()` by `accountId` and renders nothing for an
unknown id. A Card with padding `lg`, the type's label as kicker and the
name as title; "Balance today" or, for a mortgage, "Restschuld today"
(12 px, muted) over the Amount `xl` of the **Balance today**, tone `auto`,
`negative` for a mortgage; the Goal row (13 px, muted label, a divider
above) with `describeGoal`; *Open details* as a real button with the
prototype's look (accent-600, `arrowRight` 14); *Edit* (secondary sm,
`pencil`). A pointer click on the frame calls `onOpen(id)`, *Open details*
calls `onOpen(id)`, *Edit* calls `onEdit(id)` and not `onOpen`. The frame
takes no `role` and no `tabIndex`. The `--sb-hover` tint stays only if a
**Story** can fail without it (Q15).

### Acceptance criteria

- [ ] A RED commit adds the **Stories** and fails on them.
- [ ] **Stories** (`SAMPLE_ACCOUNTS`): a positive account (green amount), a
      credit card (red, "Stay under"), a mortgage ("Restschuld today", red
      though positive, "Reduce by"), no goal ("No goal"), an amount of 0 in
      ink, an unknown id rendering nothing.
- [ ] A click on the card and on *Open details* reports `onOpen` with the
      id; *Edit* reports `onEdit` and not `onOpen`; *Open details* and
      *Edit* are reached with `userEvent.tab()` and pressed by keyboard; the
      Buttons' hover and focus are their own.
- [ ] The frame carries no `role` and no `tabIndex`; the **Accessibility
      check** passes.
- [ ] The hover tint has a **Story** that fails without it, or the ticket's
      Notes list it as left out.
- [ ] Every value comes from the **Theme**; every prop and style rule has a
      **Story** that fails without it.
- [ ] `npm run verify` is green.

---

## Phase 9: Projection without history

**User stories**: 36 (the domain), 65, 67

### What to build

`projection/projectWithoutHistory/` gives `projectWithoutHistory(type,
balanceToday, months): Cents[]`: `months` values from **Today**, each the
**Balance today**, each 0 for a credit card (Q18).

### Acceptance criteria

- [ ] A RED commit adds the domain tests and fails on them.
- [ ] Tests: flat for income, spending, savings and mortgage; all 0 for a
      credit card with a negative balance; the count equals `months`
      (13, 1, 0).
- [ ] The **Mutation score** stays at or above the **Break threshold**.
- [ ] `npm run verify` is green.

---

## Phase 10: AccountCard rows

**User stories**: 35, 36, 37, 65, 67

### What to build

AccountCard gains the rest of `AccountCard.dc.html` with the values of an
account without **Imported history** (Q18, Q19, A7): the Sparkline (height
40, the type's colour token; past = the **Balance today** alone, future =
`projectWithoutHistory(type, balanceToday, 13)`); below it the month
labels (11 px, faint, −6 px top margin) from `utils/formatShortMonth/`,
"Oct · Today · Oct" on 26 Oct 2026, **Today**'s month 12 back and 12
ahead; the Last import row "No import yet" in accent-600; the Streak row "0
months in a row" or, for a mortgage, "Paid off" "n/a" in the milestone
colour; figures tabular.

### Acceptance criteria

- [ ] A RED commit adds the `formatShortMonth` unit test and the
      **Stories**, and fails on them.
- [ ] `formatShortMonth`: every month's short name from store.js, shared
      with `formatDay`.
- [ ] **Stories**: a flat line in the type's colour for a savings account;
      a credit card's line falling to 0; the month labels under the line;
      "No import yet" in accent-600; "0 months in a row"; a mortgage's
      "Paid off" "n/a" in the milestone colour.
- [ ] Every value comes from the **Theme**; every prop and style rule has a
      **Story** that fails without it.
- [ ] `npm run verify` is green.

---

## Phase 11: AccountList on the Accounts page

**User stories**: 40, 41, 42, 43, 44, 65, 67

### What to build

The thinnest path from the **Database** to the screen. AccountList, 1:1
with `AccountList.dc.html` (Q22): a grid `repeat(auto-fill, minmax(300px,
1fr))` with `--space-6` gaps, one AccountCard per account in creation
order, then the dashed *New account* tile (min-height 330 px, neutral-400
dashed border, `plus` 22, "New account" in the heading font 18 px 600,
"Income, spending, savings, credit card or mortgage" 12 px faint, 10 px
gaps; hover: accent border, ink, `--sb-hover` fill). `loading` and `failed`
render nothing; `ready` with no accounts renders the tile alone. The tile
opens nothing yet (phase 15). `features/accounts/index.ts` exports
AccountList; AccountsPage renders it under its title and subtitle with an
`onOpenAccount` that does nothing; the App mounts `AccountsProvider` around
the shell inside `TodayProvider`.

### Acceptance criteria

- [ ] A RED commit adds the **Stories** (AccountList, AccountsPage, App)
      and fails on them.
- [ ] AccountList **Stories**: loading and a failed read (nothing
      rendered); empty (the tile alone); the five sample accounts in order
      with the tile last; the grid's column minimum and gaps (with
      `setViewport`); the tile's hover rule and focus ring; a card's open
      reporting `onOpenAccount` with its id.
- [ ] AccountsPage **Story**: the title, the subtitle, then the list.
- [ ] App **Stories** answer `accounts:list` through `installFakeAccounts`
      with `options.handlers`; the Accounts page shows the cards; every
      existing App **Story** still passes.
- [ ] The 300 px and 330 px **Tokens** hold exactly those values.
- [ ] Every value comes from the **Theme**; every prop and style rule has a
      **Story** that fails without it.
- [ ] `npm run verify:full` is green.

---

## Slice B: creating an account

## Phase 12: Euro input parse

**User stories**: 14, 15, 16, 17, 65, 67

### What to build

`money/parseEuros/` gives `parseEuros(text): Cents | null` (Q8): drops `€`,
spaces, no-break spaces and dots; reads U+2212 as minus; the comma is the
decimal separator; more than two decimals round as `Math.round` does (half
towards +∞); empty text or any other character is `null`. It works on the
digits, never through a float.

### Acceptance criteria

- [ ] A RED commit adds the domain tests and fails on them.
- [ ] Tests: `1.529,60`; with `€` and spaces; a no-break space; U+2212 and
      the hyphen; no decimals; one decimal; rounding half up at the third
      decimal on both signs; empty and blank text; letters; a second comma;
      a sign after a digit.
- [ ] The **Mutation score** stays at or above the **Break threshold**.
- [ ] `npm run verify` is green.

---

## Phase 13: Create in main

**User stories**: 10, 21, 25, 27, 65, 67

### What to build

The **Contract** gains `AccountDraft`, `isIsoDay`, `isAccountDraft` and
`accounts:create`. `main/db/createAccount/` narrows the request with its
guard, throwing and writing nothing when it fails, and stores a new
account with an id from `crypto.randomUUID()`, its **Anchor** and its
**Anchor day** (`today`). A `settledFrom` naming no account is refused by
the foreign key (A5). `startApp` registers the handler. The fake accounts
helper answers `accounts:create` by appending the account with the ids
`a101`, `a102` …

### Acceptance criteria

- [ ] A RED commit adds the unit tests and the helper's **Story** change,
      and fails on them.
- [ ] Guard tests: a valid draft passes; an empty or untrimmed name, a type
      outside the five, a balance or goal that is no safe integer, a
      `settledFrom` on a type other than `card`, a `today` that is no
      calendar day (`2026-02-30`, `2026-1-5`) each fail. The **Channel**
      list holds `accounts:create`.
- [ ] `createAccount` against in-memory `node:sqlite`: the anchor and the
      day stored, `listAccounts` returns it last; every refused request and
      an unknown `settledFrom` write nothing.
- [ ] `startApp` registers the `accounts:create` handler.
- [ ] The helper's **Story** shows a create appended with `a101`, then
      `a102`, and answered by the next `accounts:list`.
- [ ] `npm run verify` is green.

---

## Phase 14: AccountFormModal, create

**User stories**: 7, 8, 45, 46, 47, 48, 49, 50, 51, 61, 62, 65, 67

### What to build

AccountFormModal for a new account, 1:1 with `AccountFormModal.dc.html`
(Q23–Q26, A3): a Modal of width 500 titled "New account" with the subtitle
"History is calculated backwards from the balance you enter."; the
two-column grid with Name (placeholder "e.g. Sparkasse Giro"), Type
(the five labels, Spending preselected, the **Projection rule** as hint),
"Balance today" / "Restschuld today" (`€` suffix, right aligned, hint "The
anchor for history and projection."), the goal labelled by **Goal kind**
with its hint, and for a credit card "Settled from" (the income and
spending accounts in creation order, the first by default, empty with
none). *Cancel* closes; *Create account* (`check`) is disabled while the
trimmed name is empty or `parseEuros(balance)` is `null`. Save builds the
draft (trimmed name, type, parsed balance, parsed goal or 0, `settledFrom`
for a credit card only, `today` from `utils/formatIsoDay/`), calls the
provider's new `createAccount` (`api/createAccount/`, then the re-read) and
closes on success; a rejected write keeps the form as entered; a second
press while pending does nothing. Opening resets the form.

### Acceptance criteria

- [ ] A RED commit adds the unit tests (`formatIsoDay`, `api/createAccount`)
      and the **Stories** (modal, provider), and fails on them.
- [ ] `formatIsoDay`: zero padding; a local midnight east of Greenwich
      stays the same day.
- [ ] Modal **Stories**: the create defaults; a mortgage's labels; a credit
      card's "Settled from" with its first option and its cap goal label
      and hint; a credit card with no account to settle from; *Create
      account* disabled for a blank name and an unparseable balance, enabled
      once both are valid; save recording one `accounts:create` with the
      exact draft and closing; an unparseable goal saved as 0; *Cancel*
      closing without a request; a rejected save keeping the form; a second
      press while pending recording no second request; reopening resetting
      the form.
- [ ] Provider **Story**: `createAccount` re-reads the list; a rejected
      write rejects; a failed re-read sets `failed` and still resolves.
- [ ] The Type options carry no colours; the ticket's Notes say why (Q25).
- [ ] Every value comes from the **Theme**; every prop and style rule has a
      **Story** that fails without it.
- [ ] `npm run verify` is green.

---

## Phase 15: Create an account from the Accounts page

**User stories**: 51, 52, 63, 65, 67

### What to build

AccountList owns AccountFormModal (state `open` and `accountId`, `''` for
create): the *New account* tile opens it for a new account, `onClose`
closes it, and the new card appears in the grid at once. The **User flow**
"Create an account" runs against the built app.

### Acceptance criteria

- [ ] A RED commit adds the AccountList **Stories** and
      `e2e/create-account.spec.ts`, and fails on them.
- [ ] AccountList **Stories**: the tile opens "New account"; *Create
      account* adds the card at the end of the grid and closes the modal;
      *Cancel* closes it with the grid unchanged.
- [ ] End-to-end test for creating an account in `e2e/`: Accounts in the
      **Sidebar**, *New account*, a name, a type, balance `1.529,60`,
      *Create account*; the card shows the name and `1.529,60 €` (no-break
      space); after `relaunch()` it is still there.
- [ ] `npm run verify:full` is green.

---

## Slice C: editing an account

## Phase 16: Euro input format

**User stories**: 18, 65, 67

### What to build

`money/formatCentsForInput/` gives `formatCentsForInput(cents): string`
(Q9): German grouping and two decimals, a hyphen-minus for negatives, no
`€`, no sign for 0.

### Acceptance criteria

- [ ] A RED commit adds the domain tests and fails on them.
- [ ] Tests: `1.529,60`; `90.000,00`; `-86,40`; `0,00`; `0,05`; `-0,05`;
      a value above a million; each round-trips through `parseEuros`.
- [ ] The **Mutation score** stays at or above the **Break threshold**.
- [ ] `npm run verify` is green.

---

## Phase 17: Update in main

**User stories**: 11, 12, 25, 26, 27, 65, 67

### What to build

The **Contract** gains `isAccountUpdate` and `accounts:update`.
`main/db/updateAccount/` narrows the request, throwing and writing nothing
when it fails; in one transaction it stores the name, type, **Goal** and
**Settlement account**, and adds a **Balance correction** dated `today`
from `computeBalanceCorrection`, none when it is 0; an unknown id changes
nothing and succeeds. `startApp` registers the handler. The fake accounts
helper answers `accounts:update` by replacing the account's fields.

### Acceptance criteria

- [ ] A RED commit adds the unit tests and the helper's **Story** change,
      and fails on them.
- [ ] Guard tests: a valid update passes; a missing or non-string id and
      each draft failure fail. The **Channel** list holds
      `accounts:update`.
- [ ] `updateAccount`: the fields stored; a changed balance adds one
      correction with its day and `listAccounts` shows the entered balance;
      an unchanged balance adds none; the **Anchor** and **Anchor day** stay;
      an unknown id changes nothing; a refused request writes nothing.
- [ ] `startApp` registers the `accounts:update` handler.
- [ ] The helper's **Story** shows an update answered by the next
      `accounts:list`.
- [ ] `npm run verify` is green.

---

## Phase 18: AccountFormModal, edit

**User stories**: 18, 53, 54, 55, 56, 61, 62, 65, 67

### What to build

AccountFormModal for an existing account: titled "Edit account", filled
with the account's name, type, `formatCentsForInput` of its **Balance
today** and **Goal**, and its **Settlement account** (an id naming no
account fills the create defaults); the subtitle "<label> · <projection
rule>" follows the type chosen in the form; the balance hint reads "A
change adds a correction dated 26 Oct 2026; older months stay as they are."
with `formatDay(useToday())`; the primary reads *Save changes*. Save calls
the provider's new `updateAccount` (`api/updateAccount/`) with the draft and
the id, and closes on success; a rejected write keeps the form; a second
press while pending does nothing. A change of `accountId` resets the form.

### Acceptance criteria

- [ ] A RED commit adds the `api/updateAccount` unit test and the
      **Stories** (modal, provider), and fails on them.
- [ ] Modal **Stories**: the filled form for a positive account, a credit
      card (`-86,40`, its **Settlement account**) and a goal of 0 (`0,00`);
      the live subtitle after a type change; the correction hint with
      **Today**; save recording one `accounts:update` with the exact request
      and closing; a rejected save keeping the form; a second press while
      pending recording no second request; an unknown `accountId` showing
      the create defaults; switching `accountId` refilling the form.
- [ ] Provider **Story**: `updateAccount` re-reads the list.
- [ ] Every value comes from the **Theme**; every prop and style rule has a
      **Story** that fails without it.
- [ ] `npm run verify` is green.

---

## Phase 19: Edit an account from the Accounts page

**User stories**: 38 (*Edit*), 56, 64 (editing), 65, 67

### What to build

A card's *Edit* opens AccountList's AccountFormModal for that account,
without opening the account; *Save changes* closes it and the card shows
the changes at once. The **User flow** "Edit an account" runs against the
built app.

### Acceptance criteria

- [ ] A RED commit adds the AccountList **Stories** and
      `e2e/edit-account.spec.ts`, and fails on them.
- [ ] AccountList **Stories**: *Edit* on a card opens "Edit account" filled
      with that account and reports no `onOpenAccount`; *Save changes*
      updates the card and closes the modal; closing leaves the grid as it
      was.
- [ ] End-to-end test for editing an account in `e2e/`: create, *Edit*, a
      new name and balance, *Save changes*; the card shows both.
- [ ] `npm run verify:full` is green.

---

## Slice D: deleting an account

## Phase 20: Delete in main

**User stories**: 23, 25, 26, 65, 67

### What to build

The **Contract** gains `isAccountDelete` and `accounts:delete`.
`main/db/deleteAccount/` narrows the request, throwing and writing nothing
when it fails, and deletes the account; its corrections cascade and a
credit card settled from it keeps `settled_from` `NULL`; an unknown id
changes nothing and succeeds. `startApp` registers the handler. The fake
accounts helper answers `accounts:delete` by removing the account and
clearing a card's `settledFrom` that named it.

### Acceptance criteria

- [ ] A RED commit adds the unit tests and the helper's **Story** change,
      and fails on them.
- [ ] Guard tests: `{ id }` passes; a missing or non-string id and extra
      shapes fail. The **Channel** list holds `accounts:delete`.
- [ ] `deleteAccount`: the account and its corrections gone; a card settled
      from it reads `settledFrom: null`; an unknown id changes nothing; a
      refused request writes nothing.
- [ ] `startApp` registers the `accounts:delete` handler, and the handler
      map names all seven **Channels**.
- [ ] The helper's **Story** shows a delete removing the account and
      clearing the Visa Card's `settledFrom`.
- [ ] `npm run verify` is green.

---

## Phase 21: AccountFormModal, delete

**User stories**: 57, 58, 59, 60, 61, 62, 64 (deleting), 65, 67

### What to build

The edit form gains the danger *Delete* (`trash`) on the left of its
actions. It replaces the form with the confirmation titled "Delete
account": a danger box (danger border and tint, `alert` 18 in danger)
"Delete **<name>**? Its imported history and recurring items are removed.
This cannot be undone." with the name as typed; *Keep account* brings back
the form as it was; *Delete account* (danger, `trash`) calls the provider's
new `deleteAccount` (`api/deleteAccount/`), then `onDeleted` and `onClose`.
A rejected delete keeps the confirmation; a second press while pending does
nothing. In AccountList the card is gone. The **User flow** "Delete an
account" runs against the built app.

### Acceptance criteria

- [ ] A RED commit adds the `api/deleteAccount` unit test, the **Stories**
      (modal, provider, AccountList) and `e2e/delete-account.spec.ts`, and
      fails on them.
- [ ] Modal **Stories**: *Delete* only on edit; the confirmation with the
      typed name in bold; *Keep account* restoring the form with its edits;
      *Delete account* recording one `accounts:delete` with the id, then
      `onDeleted` and `onClose`; a rejected delete keeping the
      confirmation; a second press while pending recording no second
      request.
- [ ] Provider **Story**: `deleteAccount` re-reads the list.
- [ ] AccountList **Story**: deleting through the modal removes the card.
- [ ] End-to-end test for deleting an account in `e2e/`: create, *Edit*,
      *Delete*, *Delete account*; the card is gone and only the tile
      remains.
- [ ] Every value comes from the **Theme**; every prop and style rule has a
      **Story** that fails without it.
- [ ] `npm run verify:full` is green.

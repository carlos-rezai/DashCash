# PRD: 11 accounts

> Source: `design-log.md` (Grill-me, 2026-12-19, Q1–Q38; Assumptions from
> write-a-prd, A1–A7). Terms in bold are defined in
> `docs/ubiquitous-language.md`.

## Problem Statement

Features 01 to 10 built the gates, the desktop shell, the design system and
the **App shell**, but the app still holds no money. The Accounts **Page**
shows only its title and subtitle; there is no way to tell DashCash which
bank accounts exist, what they hold today or what the user wants them to
do each month. Every later feature (import, projection, streaks, headroom)
needs a stored **Account** with its **Account type**, its **Anchor** and its
**Goal** to work on.

And money can still enter the code as a plain `number` or through an
unchecked cast to **Cents**: `docs/quality-gates.md` gives this feature the
`Cents` lint rule "with the first money", and `YearTable.stories.tsx` already
declares money as `number`.

## Solution

Row 11 of `docs/feature-checklist.md`, in the order of the design log's
Implementation Plan (Q5), with the fake accounts helper moved before the
accounts provider (A1):

1. **The `Cents` lint rule**, first, so every later ticket is written
   against it.
2. **The domain of accounts**: the five **Account types**, the **Balance
   today** and the **Balance correction**, the goal sentence, the
   projection of an account without **Imported history**, and **Euro
   input** parsed into **Cents** and written back.
3. **Accounts in the Main process**: **Migration** 2 with the accounts
   tables and the four **Channels** `accounts:list`, `accounts:create`,
   `accounts:update` and `accounts:delete`, each arriving in its own ticket
   before the component that calls it.
4. **The renderer**: the fake accounts story helper, the accounts provider,
   AccountCard (two tickets), AccountList (three tickets) on the Accounts
   **Page**, and AccountFormModal (three tickets: create, edit, delete), one
   component per ticket, 1:1 with `AccountCard.dc.html`,
   `AccountList.dc.html` and `AccountFormModal.dc.html`.
5. **Three End-to-end tests**: creating, editing and deleting an account,
   each written RED in the ticket that completes its flow.

After this feature the Accounts **Page** shows a grid of AccountCards, one
per stored **Account** in creation order, and a dashed *New account* tile.
The tile opens AccountFormModal for a new account; a card's *Edit* opens it
for that account, where the user can also delete it. Every account is
stored in the **Database** and survives a restart. Editing the balance
keeps the **Anchor** and adds a **Balance correction** dated **Today**, as
the form's hint promises.

## User Stories

**The `Cents` lint rule**

1. As a developer, I want ESLint to report a type assertion to **Cents**
   (`as Cents`, `<Cents>`) anywhere but the domain's `cents` module, so that
   money becomes **Cents** only through `toCents`, `parseEuros` or another
   domain function that checks it is a safe integer.
2. As a developer, I want ESLint to report a `number` type annotation on a
   parameter, property or variable whose name is money (`cents`, a name
   ending in `Cents`, or one starting with `amount`, `anchor`, `balance`,
   `budget`, `goal`, `payment` or `spent` followed by nothing or an
   upper-case letter), so that money is never a plain `number`.
3. As a developer, I want the rule to run over every TypeScript file in
   `apps/` and `packages/`, tests and stories included, as an error from the
   start, so that lint with zero warnings blocks every new violation.
4. As a developer, I want the domain's `Date.now()` and `new Date()` checks
   kept beside the new selectors, so that adding the rule does not silently
   drop an existing one.
5. As the repository owner, I want every existing violation fixed in the
   same ticket (`YearTable.stories.tsx`'s `cents` and `startBalance` become
   **Cents**), so that the repository lints clean the moment the rule lands.
6. As the repository owner, I want gate samples linted with the real config,
   each selector reporting its sample and each twin passing, so that I know
   the rule catches what it should and nothing more.

**Account types**

7. As the user, I want to choose among five **Account types**, Income,
   Spending, Savings, Credit card and Mortgage, in that order, so that each
   of my accounts is projected and judged the right way.
8. As the user, I want each type's **Projection rule** shown as the type's
   hint ("Recurring items only", "Recurring items + typical variable
   spending", "Resets to 0 on settlement day", "Recurring transfers +
   Sondertilgung"), so that I know what the type means before I choose it.
9. As a developer, I want the **Account types** with their label, **Goal
   kind** and **Projection rule** in the domain, with a guard
   `isAccountType`, so that the **Contract**, main and the renderer agree on
   them.

**Balance today and corrections**

10. As the user, I want the balance I enter when creating an account kept as
    its **Anchor**, dated the day I created it, so that history can later be
    calculated backwards from it.
11. As the user, I want a change of the balance when editing to add a
    **Balance correction** dated **Today** instead of overwriting the
    **Anchor**, so that older months stay as they are, as the form promises.
12. As the user, I want no correction stored when I save without changing
    the balance, so that nothing is recorded that did not happen.
13. As a developer, I want the **Balance today** computed in the domain as
    the **Anchor** plus its corrections, and the correction as the
    difference between the entered balance and the **Balance today**, so
    that one place does this money math, with tests.

**Euro input**

14. As the user, I want to type amounts in German notation, `1.529,60`, with
    or without `€`, spaces or thousands dots, so that I enter money the way
    I read it.
15. As the user, I want a minus sign, the hyphen or U+2212, to make the
    amount negative, so that I can enter a credit card's debt.
16. As the user, I want more than two decimals rounded to the cent, so that
    a stray digit does not block me.
17. As the user, I want text that is no amount (letters, a second comma, a
    sign after a digit) treated as unparseable, so that a typo never
    becomes a wrong balance.
18. As the user, I want the edit form to show my balance and goal in the
    same notation without `€`, `1.529,60`, `-86,40`, `0,00`, so that I can
    change them in place.

**Goal sentence**

19. As the user, I want my goal read by its **Goal kind**, "Grow by 50,00 €
    per month", "Stay under 150,00 € per month" for a credit card, "Reduce
    by 955,00 € per month" for a mortgage, so that I know what counts as a
    good month.
20. As the user, I want "No goal" when the goal is 0, so that an account
    without a goal says so.

**Accounts in the Main process**

21. As the user, I want my accounts stored in the **Database** in my **Data
    folder**, so that they survive a restart and move with my data.
22. As a developer, I want **Migration** 2, `create the accounts tables`,
    with an accounts table and a balance corrections table, so that an
    existing **Database** at **Schema version** 1 migrates without loss.
23. As the user, I want deleting an account to delete its corrections, and a
    credit card settled from it to keep no dangling **Settlement account**,
    so that nothing of a deleted account is left behind.
24. As a developer, I want `accounts:list` to return every **Account** in
    creation order with its **Balance today**, **Goal** and **Settlement
    account**, so that the renderer shows exactly what is stored.
25. As a developer, I want `accounts:create`, `accounts:update` and
    `accounts:delete` to check each request with its **Contract** guard
    before writing and reject a malformed one, so that the page can never
    store a malformed account.
26. As a developer, I want an update or delete of an unknown id to change
    nothing and succeed, as store.js does, so that a stale request is
    harmless.
27. As a developer, I want the renderer to send **Today** with every write,
    so that the **Anchor day** and each correction carry the day the form's
    hint names, not a second clock in main.

**Fake accounts and the provider**

28. As a developer, I want a story helper that installs the **Fake bridge**
    with an in-memory list of accounts, answering `accounts:list` and, once
    they exist, applying create, update and delete to the list, so that
    every accounts **Story** sees its own changes.
29. As a developer, I want that helper to keep a **Channel** pending or make
    it reject when told, and to export five invented sample accounts, so
    that loading, failure and the full grid each have a **Story**.
30. As a developer, I want one accounts provider in the App that reads the
    list once and re-reads it after every write, so that every **Page**
    shares one list equal to the **Database**.
31. As a developer, I want `useAccounts()` outside its provider to throw,
    naming the provider, so that a missing provider fails loudly.

**AccountCard**

32. As the user, I want each account shown as a card with its type as the
    kicker and its name as the title, so that I can tell my accounts apart.
33. As the user, I want "Balance today" over my **Balance today** in the
    large amount, green above 0, red below, ink at 0, so that I see what the
    account holds.
34. As the user, I want a mortgage to read "Restschuld today" with the
    **Restschuld** in red although it is stored positive, so that a debt
    always looks like one.
35. As the user, I want a sparkline in the type's colour with "Oct · Today ·
    Oct" below it, so that I see where the balance comes from and where it
    is going.
36. As the user, I want an account without **Imported history** to show its
    **Balance today** held flat into the future, and a credit card falling
    to 0, so that the line tells the truth before any import.
37. As the user, I want rows for the Goal, the Last import ("No import yet"
    in the accent colour) and the Streak ("0 months in a row") or, for a
    mortgage, "Paid off" ("n/a") in the milestone colour, so that the card
    has its full shape from the first day.
38. As the user, I want to click a card or its *Open details* to open the
    account, and its *Edit* button to edit it without opening it, so that
    each action does one thing.
39. As a keyboard user, I want *Open details* and *Edit* to be real buttons
    reachable with Tab, so that I can use the card without a mouse.

**AccountList and the Accounts Page**

40. As the user, I want my accounts in a grid of cards at least 300 px wide,
    in the order I created them, so that the page fills the window.
41. As the user, I want a dashed *New account* tile after the cards, "New
    account" with "Income, spending, savings, credit card or mortgage", that
    highlights under the pointer, so that I can always add one.
42. As the user, I want only the tile when I have no accounts, so that an
    empty page invites me to create the first one.
43. As the user, I want nothing shown until my accounts are read, and
    nothing when the read fails, so that I never see an empty list that is
    not true.
44. As the user, I want the Accounts **Page** to show this list under its
    title and subtitle, so that the page finally holds my accounts.

**AccountFormModal: create**

45. As the user, I want the tile to open "New account" with the subtitle
    "History is calculated backwards from the balance you enter.", so that I
    know what the balance means.
46. As the user, I want fields for Name (placeholder "e.g. Sparkasse Giro"),
    Type (Spending preselected), "Balance today" and the goal, so that one
    form creates a whole account.
47. As the user, I want the balance labelled "Restschuld today" for a
    mortgage and the goal labelled "Goal · grow by per month", "Goal · stay
    under per month" or "Goal · reduce by per month" by **Goal kind**, with
    their hints, so that every field says what it expects.
48. As the user, I want a credit card to ask "Settled from", offering my
    income and spending accounts, so that I can say which account pays it.
49. As the user, I want *Create account* disabled while the name is blank
    or the balance does not parse, so that I cannot store a broken account.
50. As the user, I want an empty or unparseable goal saved as no goal, so
    that the goal stays optional.
51. As the user, I want *Create account* to store the account and close the
    form, and *Cancel* to close it without storing, so that I decide.
52. As the user, I want my new card to appear in the grid at once, so that I
    see it worked.

**AccountFormModal: edit**

53. As the user, I want *Edit* to open "Edit account" filled with the
    account's name, type, balance, goal and **Settlement account**, so that
    I change only what I need.
54. As the user, I want the subtitle to name the type and its **Projection
    rule** and follow the type I choose, so that I see what a type change
    means.
55. As the user, I want the balance hint "A change adds a correction dated
    26 Oct 2026; older months stay as they are." with **Today**'s date, so
    that I know editing never rewrites the past.
56. As the user, I want *Save changes* to store my edits and close, so that
    the card shows them at once.

**AccountFormModal: delete**

57. As the user, I want a *Delete* button on the left of the edit form, so
    that deleting is possible but apart from saving.
58. As the user, I want *Delete* to replace the form with a red confirmation
    naming the account, "Its imported history and recurring items are
    removed. This cannot be undone.", titled "Delete account", so that I
    cannot delete by accident.
59. As the user, I want *Keep account* to bring back the form as I left it,
    so that a second thought costs nothing.
60. As the user, I want *Delete account* to delete it and close the form,
    the card gone from the grid, so that the account is really gone.

**Failures**

61. As the user, I want a failed save or delete to leave the form open as I
    entered it, so that I lose nothing and can try again.
62. As the user, I want a second press of *Create account*, *Save changes*
    or *Delete account* while the first is still being stored to do
    nothing, so that one press is one account.

**End-to-end and process**

63. As the repository owner, I want an **End-to-end test** that creates an
    account from the Accounts **Page**, sees its card with `1.529,60 €` and
    finds it again after a relaunch, so that the path through the **Page**,
    IPC and the **Database** is proved.
64. As the repository owner, I want **End-to-end tests** for editing and for
    deleting an account, so that each write flow is proved where the user
    meets it.
65. As the repository owner, I want every ticket to run Prettier, ESLint and
    the typecheck clean on the files written before its RED commit, so that
    RED fails only on the missing behaviour.
66. As the repository owner, I want the ticket that names a gate file (the
    lint rule's) listed, so that `/feature-pipeline` pauses for my `go`.
67. As the repository owner, I want to be told that the same agents write
    the code and its tests, so that I review the tests with that in mind.

## Implementation Decisions

Paths and the change per path are in the design log's Design table; this
section names the modules, their interfaces and the order of the work.

**The `Cents` lint rule** (Q31–Q33)

- Two `no-restricted-syntax` selectors in `eslint.config.js` over every
  TypeScript file in `apps/` and `packages/`: a type assertion to `Cents`
  outside the domain's `cents` module; a `number` annotation on a
  parameter, property or variable with a money name (the list in user
  story 2). The domain's block lists all four selectors (the two new ones
  and `Date.now()`, `new Date()`), since a later `no-restricted-syntax`
  replaces an earlier one for the same files.
- Error from the start. `YearTable.stories.tsx`'s `cents` and
  `startBalance` become **Cents**.
- `gates/lint/lint.test.ts` gains samples linted with the real config: a
  cast; each money name with `number`; the twins (`toCents(…)`, `cents:
  Cents`, `count: number`, `goalKind: string`, the cast inside the `cents`
  module); a domain sample still reporting `Date.now()`.

**Domain** (Q6–Q11, Q18)

- A new category folder `packages/domain/src/accounts/`; the ticket that
  adds it adds it to the domain folder list in `docs/conventions.md`.
- `accounts/accountTypes/`: `ACCOUNT_TYPES` (`income`, `spending`,
  `savings`, `card`, `mortgage`), `AccountType`, `isAccountType(value)`, and
  per type its label, **Goal kind** (`grow`, `cap`, `reduce`) and
  **Projection rule**, verbatim from store.js `TYPES`. The type's colour is
  the **Token** `theme.color.account[type]`, not domain.
- `accounts/balanceToday/`: `computeBalanceToday(anchor, corrections):
  Cents` (the sum) and `computeBalanceCorrection(balanceToday, entered):
  Cents` (the difference; 0 means none is stored).
- `money/cents/` gains `isCents(value: unknown): value is Cents`, a safe
  integer.
- `money/parseEuros/`: `parseEuros(text): Cents | null`. Drops `€`,
  spaces, no-break spaces and dots; U+2212 reads as minus; the comma is the
  decimal separator; more than two decimals round as `Math.round` does
  (half towards +∞); empty text or any other character is `null`. Works on
  the digits, never through a float.
- `money/formatCentsForInput/`: `formatCentsForInput(cents): string`,
  German grouping and two decimals, hyphen-minus for negatives, no `€`, no
  sign for 0.
- `saving/describeGoal/`: `describeGoal(type, goal): string`, "No goal" for
  0, else "Grow by …", "Stay under …" or "Reduce by …" "per month" by
  **Goal kind**, the amount through `formatCents`. A negative goal reads as
  entered, as store.js does.
- `projection/projectWithoutHistory/`: `projectWithoutHistory(type,
  balanceToday, months): Cents[]`, `months` values from **Today**, each the
  **Balance today**, each 0 for a credit card.

**Contract** (Q28, A6)

- Imports `AccountType`, `isAccountType`, `Cents` and `isCents` from the
  domain; the contract's package manifest names the domain as a dependency.
- `Account = { id, name, type, balanceToday: Cents, goal: Cents,
  settledFrom: string | null }`.
- `AccountDraft = { name, type, balanceToday: Cents, goal: Cents,
  settledFrom: string | null, today: string }`; `today` is **Today** as
  `YYYY-MM-DD`.
- `ChannelMap` and the runtime **Channel** list gain, each in its own
  ticket: `'accounts:list': { request: undefined; response: Account[] }`,
  `'accounts:create': { request: AccountDraft; response: undefined }`,
  `'accounts:update': { request: AccountDraft & { id: string }; response:
  undefined }`, `'accounts:delete': { request: { id: string }; response:
  undefined }`.
- Guards per request: `isAccountDraft`, `isAccountUpdate`,
  `isAccountDelete`, and `isIsoDay` (exactly `YYYY-MM-DD` for a real
  calendar day). A name that is empty or not equal to its trim, a type
  outside the five, a balance or goal that is no safe integer, a
  `settledFrom` on a type other than `card`, or a `today` that is no
  calendar day fails.

**Main process** (Q27–Q28, A5)

- `MIGRATIONS` gains version 2, `create the accounts tables`, exactly the
  schema of Q27: `accounts` (id, name, type, anchor_cents, anchor_day,
  goal_cents, settled_from referencing accounts `ON DELETE SET NULL`) and
  `balance_corrections` (id, account_id referencing accounts `ON DELETE
  CASCADE`, day, cents). Values are checked in code, as the settings table.
- One folder per module in `main/db/`, each taking the **Database** and the
  unchecked request and narrowing it with its guard, throwing and writing
  nothing when it fails (as `writeUserSettings` does):
  - `listAccounts(db): Account[]`, ordered by `rowid`, the **Balance
    today** from `computeBalanceToday`;
  - `createAccount(db, request)`: a new id from `crypto.randomUUID()`, the
    **Anchor** and **Anchor day** (`today`);
  - `updateAccount(db, request)`: name, type, goal and **Settlement
    account**, and a **Balance correction** dated `today` from
    `computeBalanceCorrection`, none when it is 0; an unknown id changes
    nothing; one transaction;
  - `deleteAccount(db, request)`: an unknown id changes nothing.
- The guard checks the **Settlement account**'s shape only: an id naming no
  account is refused by the foreign key (the request rejects); its type is
  not checked in main (A5).
- `startApp` registers each handler beside the existing ones, in the ticket
  that adds its **Channel** (the handler map must name every **Channel**).

**Renderer data** (Q30, Q34, A1–A3)

- `features/accounts/api/<name>/`: `listAccounts`, `createAccount`,
  `updateAccount`, `deleteAccount`, each calling `window.dashcash.invoke` on
  its **Channel** and returning the promise, as `api/readSettings/` does.
- `features/accounts/useAccounts/`: `AccountsProvider({ children })` and
  `useAccounts(): { status: 'loading' | 'ready' | 'failed'; accounts:
  Account[]; createAccount(draft); updateAccount(update); deleteAccount(id)
  }`. The provider reads `accounts:list` once at mount. Each write calls its
  **Channel**, then re-reads the list; it resolves once the write and the
  re-read have settled and rejects when the write rejects. A failed re-read
  sets `failed`, as a failed first read does (A2). Each write function joins
  the provider in the ticket of the modal that calls it.
- `features/accounts/index.ts` exports `AccountsProvider` and AccountList,
  nothing else the App or a **Page** does not import.
- `App` renders `AccountsProvider` around the shell, inside `TodayProvider`.
- `utils/formatIsoDay/`: `formatIsoDay(day: Date): string`, `YYYY-MM-DD`
  from the local date parts.
- `utils/formatShortMonth/`: `formatShortMonth(day: Date): string`, the
  English short month of store.js, sharing its list with `formatDay` (A7).

**Fake accounts** (Q35, A1, A4)

- `renderer/test-support/fakeAccounts/`: `installFakeAccounts(accounts,
  options?): FakeBridge`. It installs the **Fake bridge** with an in-memory
  copy of `accounts` that answers `accounts:list` with a copy, in order.
  `options.pending` and `options.failing` name accounts **Channels** that
  stay pending or reject; `options.handlers` answers every other
  **Channel** (the App's `app:info` and settings). It returns the
  **Fake bridge**'s recorded requests.
- `SAMPLE_ACCOUNTS`: store.js's five invented accounts as **Accounts**:
  Postbank Giro (income, 3.546,12 €, goal 50,00 €), Sparkasse Giro
  (spending, 1.529,60 €, 50,00 €), Renault Bank Tagesgeld (savings,
  11.880,00 €, 600,00 €), Visa Card (credit card, −86,40 €, 150,00 €,
  settled from Postbank Giro) and Darlehen (mortgage, 90.000,00 €,
  955,00 €), with store.js's ids.
- Each write **Channel** joins it in the ticket that adds the **Channel**
  in main: create appends with the id `a101`, `a102` … (store.js `uid`),
  update replaces the fields, delete removes and clears a card's
  `settledFrom` that named it, so a **Play function** sees the change.

**AccountCard** (Q13–Q20)

- `features/accounts/AccountCard/`, props `accountId`, `onOpen(id)`,
  `onEdit(id)`; it reads its account from `useAccounts()` and renders
  nothing for an unknown id (store.js `if (!a) return {}`).
- First ticket: the frame (pointer click calls `onOpen`, the `--sb-hover`
  tint kept only if a **Story** can fail without it, else listed in the
  Notes), the Card (padding `lg`, kicker the type's label, title the name),
  the balance label and Amount `xl` (tone `auto`, mortgage `negative`), the
  Goal row with `describeGoal`, *Open details* as a button with the same
  look (accent-600, `arrowRight` 14), *Edit* (secondary sm, `pencil`) that
  calls `onEdit` and not `onOpen`. The frame takes no `role` and no
  `tabIndex` (Q16).
- Second ticket: the Sparkline (height 40, the type's colour; past = the
  **Balance today** alone, future = `projectWithoutHistory(type,
  balanceToday, 13)`), the month labels (11 px faint, −6 px margin,
  `formatShortMonth` of **Today** 12 months back and ahead), Last import
  "No import yet" in accent-600, Streak "0 months in a row" or, for a
  mortgage, "Paid off" "n/a" in the milestone colour, with tabular figures.
- Every size and spacing literal is a **Token**; existing tokens are reused
  first.

**AccountList and AccountsPage** (Q21–Q22)

- `features/accounts/AccountList/`, prop `onOpenAccount(id)`: the grid
  `repeat(auto-fill, minmax(300px, 1fr))` with `--space-6` gaps, one
  AccountCard per account, then the *New account* tile (min-height 330 px,
  dashed neutral-400 border, `plus` 22, "New account" in the heading font
  18 px 600, the faint 12 px line, 10 px gaps; hover: accent border, ink,
  `--sb-hover` fill). 300 px and 330 px become **Tokens** with exactly those
  values.
- `status` `loading` or `failed` renders nothing; `ready` with no accounts
  renders the tile alone.
- It owns AccountFormModal (state `open` and `accountId`, `''` for create):
  the tile opens it for create (ticket 15), a card's *Edit* for that account
  (ticket 19), `onClose` closes it. No `onDeleted`.
- AccountsPage still takes no props; it renders AccountList with an
  `onOpenAccount` that does nothing (Q21).

**AccountFormModal** (Q23–Q26, Q29, A3)

- `features/accounts/AccountFormModal/`, props `open`, `accountId?` (`''`
  is absent), `onClose`, `onDeleted?`; a Modal of width 500.
- Form state: name, type, balance text, goal text, **Settlement account**;
  reset when `open` turns true or `accountId` changes: create = `''`,
  Spending, `''`, `''`; edit = the account's name, type,
  `formatCentsForInput` of its **Balance today** and **Goal**, its
  **Settlement account**; an `accountId` that names no account fills the
  create defaults, as store.js does.
- Titles, subtitles, labels, hints, placeholders and button labels
  verbatim from `AccountFormModal.dc.html` (Q24). The Type Select lists the
  five labels; its options carry no colours, since the Select shows none
  without `showSwatch` (Q25, listed in the Notes).
- *Settled from* (credit card only): the income and spending accounts by
  name, in creation order; the value defaults to the first of them when the
  stored one is missing or no longer among them; with none the Select is
  empty and the card is saved without one (Q26).
- The primary is disabled while the trimmed name is empty or
  `parseEuros(balance)` is `null`; no error text.
- Save builds the draft (trimmed name, type, parsed balance, parsed goal or
  0, `settledFrom` for a credit card only, else `null`, `today` from
  `formatIsoDay(useToday())`), calls the provider's create or update, and
  closes on success. Delete calls the provider's delete with `accountId`,
  then `onDeleted` and `onClose`. A rejected write keeps the modal open as
  it was, with no message.
- While a write is pending, a further press of the primary or *Delete
  account* does nothing; nothing on screen changes (A3).

**End-to-end** (Q36)

- `e2e/create-account.spec.ts` (ticket 15): Accounts in the **Sidebar**,
  *New account*, name, type, balance `1.529,60`, *Create account*; the card
  shows the name and `1.529,60 €` (no-break space); after `relaunch()` it is
  still there.
- `e2e/edit-account.spec.ts` (ticket 19): create, *Edit*, a new name and
  balance, *Save changes*; the card shows them.
- `e2e/delete-account.spec.ts` (ticket 21): create, *Edit*, *Delete*,
  *Delete account*; the card is gone and only the tile remains.
- None reads a date, so the app keeps the real clock.

**Gate files the tickets name** (Q33)

- Ticket 1 only: `eslint.config.js`, `gates/lint/lint.test.ts`;
  `/feature-pipeline` pauses for the human's `go`.
- Not gate files: the domain, contract and main modules, the migrations,
  the stories, `e2e/`, the contract's package manifest, `docs/`.

**Every ticket**

- Before its RED commit, `node_modules/.bin/prettier --check <files>`,
  `node_modules/.bin/eslint <files>` and `npm run typecheck` run clean on
  the files written (Q5).

**Ticket order** (Q5, Implementation Plan, A1)

1. `Cents` lint rule.
2. **Account types** (domain), and `accounts/` in `docs/conventions.md`.
3. **Balance today** and **Balance correction** (domain).
4. Accounts list in main: **Migration** 2, `isCents`, `Account`,
   `accounts:list`, `listAccounts`, its handler.
5. Fake accounts story helper (`accounts:list`, `SAMPLE_ACCOUNTS`).
6. Accounts provider: `api/listAccounts`, `useAccounts`, the feature's
   `index.ts`.
7. Goal sentence (domain).
8. AccountCard: frame, balance, Goal row, *Open details*, *Edit*.
9. Projection without history (domain).
10. AccountCard rows: Sparkline and month labels (`formatShortMonth`), Last
    import, Streak / Paid off.
11. AccountList: grid, cards, tile, states; AccountsPage shows it; the App
    mounts the provider.
12. Euro input parse (domain).
13. Create in main: `AccountDraft`, `isIsoDay`, `accounts:create`,
    `createAccount`, handler; the fake joins.
14. AccountFormModal, create: `formatIsoDay`, `api/createAccount`, the
    provider's create.
15. AccountList opens the create modal; "Create an account" RED.
16. Euro input format (domain).
17. Update in main: `accounts:update`, `updateAccount` with the correction;
    the fake joins.
18. AccountFormModal, edit: `api/updateAccount`, the provider's update.
19. AccountList opens the edit modal; "Edit an account" RED.
20. Delete in main: `accounts:delete`, `deleteAccount`; the fake joins.
21. AccountFormModal, delete: `api/deleteAccount`, the provider's delete;
    "Delete an account" RED.

## Testing Decisions

- A good test asserts what a caller or the user sees: a returned value,
  the rows in a table, the requests the **Fake bridge** recorded, a label,
  a colour, a size, an accessible name, a card appearing in the grid. It
  never asserts internals or a computed CSS keyword the browser may rename.
- **Domain** (Vitest, mutated by **Mutation testing**): every rule of
  store.js translated. `ACCOUNT_TYPES` order, labels, **Goal kinds**,
  **Projection rules**, `isAccountType`; `computeBalanceToday` (no
  corrections, several, negative) and `computeBalanceCorrection` (up, down,
  0); `isCents`; `parseEuros` (`1.529,60`, `€` and spaces, no-break space,
  U+2212, hyphen, no decimals, one decimal, rounding half up at the third
  decimal on both signs, empty, letters, a second comma, a sign after a
  digit); `formatCentsForInput` (grouping, negative, 0, small amounts);
  `describeGoal` (each **Goal kind**, 0); `projectWithoutHistory` (flat,
  credit card 0, the count).
- **Contract** (Vitest): the **Channel** list gains each **Channel**; each
  guard accepts a valid request and rejects each failure named above.
- **Main** (Vitest, in-memory `node:sqlite`): **Migration** 2 creates both
  tables at version 2 and migrates a version-1 **Database** with its
  settings kept; `listAccounts` (order, **Balance today** with
  corrections); `createAccount` (anchor and day stored, rejected requests
  write nothing); `updateAccount` (fields, the correction and its day, no
  correction at 0, unknown id, rejected requests); `deleteAccount` (cascade
  of corrections, `settled_from` set to null, unknown id); `startApp`'s
  handler wiring with `fakeElectron`.
- **Renderer units** (Vitest): the four `api/` calls against a stubbed
  bridge; `formatIsoDay` (a day east of Greenwich stays the same day,
  padding); `formatShortMonth`; `useAccounts` outside a provider throws.
- **Story tests** (Storybook, `play`, **Accessibility check**): the fake
  accounts helper proved by its own **Story**; the provider proved by its
  own **Story** with the Fake bridge (loading, ready, failed, re-read after
  each write, a rejected write, a failed re-read) (A1); AccountCard (a
  positive account, a credit card, a mortgage, no goal, open, edit not
  opening, *Open details* by keyboard, the flat line, the credit card
  falling to 0, Paid off, Last import, Streak, the hover tint if kept, the
  Buttons' hover and focus as their own); AccountList (loading, failed
  read, empty, five accounts, the tile's hover and its focus, opening
  create, opening edit, closing); AccountFormModal (create: defaults,
  mortgage labels, credit card with *Settled from* and its default, none to
  settle from, cap goal, disabled and enabled, save, cancel, rejected
  save, second press ignored; edit: filled form, live subtitle, correction
  hint, save, rejected save; delete: confirmation, Keep account restores
  the form, Delete account with `onDeleted`, rejected delete);
  AccountsPage with the list; the App with an `accounts:list` handler.
- Hover is checked by reading the `:hover` rule, focus driven with
  `userEvent.tab()`, resting colours read inside a container with
  `pointer-events: none` (`CLAUDE.md`, `docs/conventions.md`). **Stories**
  that show **Today** wrap in a `TodayProvider` fixed at 26 Oct 2026.
- **Gate tests** (Vitest): `gates/lint/lint.test.ts` samples (Q33);
  `lintTree.test.ts` keeps the whole repository clean.
- **End-to-end tests** (Playwright): the three **User flows** above, each
  RED in the ticket that completes it. Nothing inside one component
  becomes an **End-to-end test**.
- Every new assertion is shown failing without its change before it is
  kept (`CLAUDE.md`, Tests). Every prop and every style rule has a
  **Story** that fails without it.
- Deterministic: **Today** fixed in **Stories** and unit tests, invented
  data only (store.js's sample accounts), fake ids `a101` …, no network, no
  order dependence.
- The same agents write the code and its tests through the issue-loop's RED
  and GREEN steps (`CLAUDE.md`, Tests).
- Prior art: `cents.test.ts`, `formatCents.test.ts` (domain);
  `channels.test.ts` (guards); `migrations.test.ts`,
  `readUserSettings.test.ts`, `writeUserSettings.test.ts` (in-memory
  databases); `startApp.test.ts` with `fakeElectron`;
  `readSettings.test.ts` (stubbed bridge); `useToday.test.ts`;
  `fakeBridge.stories.tsx` (a helper proved by its story);
  `App.stories.tsx`, `Sparkline.stories.tsx`, `Button.stories.tsx`,
  `Modal.stories.tsx`, `Select.stories.tsx`; `gates/lint/lint.test.ts`;
  `e2e/reopen-last-page.spec.ts` with `relaunch()`.

## Out of Scope

- AccountDetail, its year accordion, Goal card, recurring items and
  projection assumptions, and the AccountsPage detail state (19); *Open
  details* does nothing until then (Q3, Q21).
- The projection proper: imported history, recurring items, typical
  spending, the mortgage plan and payoff, the credit-card settlement (16,
  19).
- Streaks, StreakStrip, headroom, SavingPanel (21); import age, stale
  state and reminders (23); the card's rows show their no-history values
  until then (Q18).
- BalanceTable, `account.short` and BalanceChart (20).
- Transactions and recurring items; deleting an account removes them once
  their features exist (Q27).
- The snackbar store and any error message for a failed read or write
  (Q29).
- Store.js fields the form does not edit (`monthStart`, `spent`, `budget`,
  `due`, `short`, `lastImport`, the mortgage's contract data) (Q12).
- Changes to `CLAUDE.md` and `README.md` (Q38).

## Further Notes

- The lint rule recognises money by name; `startBalance` in the YearTable
  story escapes it and is fixed by hand in ticket 1 (Q32; Trade-offs).
- Values are checked only in code, never by SQLite, as the settings table;
  every later table owned by an account must reference it `ON DELETE
  CASCADE` so the delete confirmation stays true (Q27).
- A failed read or write is silent, as the prototype has no error state
  for accounts (Q29).
- The rows of the card that depend on 19, 21 and 23 are replaced there,
  each with its own **Stories** for its other states (Q18).
- A PR description lists the design log's assumptions under "Assumptions"
  (`docs/conventions.md`).

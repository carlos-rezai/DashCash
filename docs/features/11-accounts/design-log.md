# 11 accounts: design log

## Grill-me, 2026-12-19

### Background

Features 01 to 10 are merged. The renderer holds the **Theme**, 13
**Primitives**, 14 **Components**, the three **Layouts**, seven empty
**Pages** and the App with the **Splash**, **Today** and the persisted
**Route** and **Sidebar choice** (08). `features/` holds only `.gitkeep`;
`AccountsPage` is its list state with no content ("Accounts" and its
subtitle) and takes no props (08 Q24).

Row 11 of `docs/feature-checklist.md`: "Five account types, anchor,
AccountList, AccountCard, AccountFormModal, delete". The human's description
adds four rules for cutting the tickets: one component per ticket; shared
story or test helpers and any new domain module (`Cents` and money
formatting) in their own tickets before the first component that needs them;
a component with more than about four states split into two tickets; before
each RED commit, Prettier, ESLint and typecheck run on the files written.

Source text (planner brief): `lib/store.js`, `docs/design/SPEC.md`, the
`.dc.html` files with `Component Inventory.dc.html`, `docs/concept.md`.
Target language: `CLAUDE.md`, `docs/conventions.md`,
`docs/ubiquitous-language.md`, `docs/quality-gates.md`, the code in `apps/`,
`packages/`, `scripts/` and `gates/`.

State on 2026-12-19 (checked):

- `packages/domain` has `money/cents/` (`Cents`, `toCents`) and
  `money/formatCents/` (06 Q16 to Q18); the other domain folders hold only
  `.gitkeep`. The member exports each module by path (`"./*"`).
- The **Contract** has `app:info`, `settings:read` and `settings:write`;
  `MIGRATIONS` has version 1, `create the settings table`; `openDatabase`
  turns foreign keys on; `.dependency-cruiser.js` lets the contract import
  only the domain, and main may import both.
- `docs/quality-gates.md` (Rollout): "**11 accounts:** the `Cents` lint
  rule, with the first money"; `README.md`'s gate table: "Money is never a
  plain number | `Cents` branded type + lint rule | 06 (type), 11 (lint
  rule)". 06 Q17 left the rule to this feature. The row does not name it.
- `eslint.config.js` has one `no-restricted-syntax` block, for
  `packages/domain/**` (`Date.now()` and `new Date()`); `gates/lint/` pins
  the ESLint config with samples.
- `YearTable.stories.tsx` declares money as `number` (`cents: number`,
  line 206; `startBalance: number`, line 254).
- The **Fake bridge** (`renderer/test-support/fakeBridge/`) answers each
  **Channel** from a handler; the App fixture has `relaunch()` (08 A7).
- The **Theme** has `color.account.<type>`, `color.milestone`,
  `color.hover` and the accent ramp.

### Problem

Let the user create, edit and delete accounts of the five **Account
types**, each with its **Anchor** (the balance today) and an optional
monthly **Goal**, stored in the **Database**, and show them on the Accounts
page as a grid of AccountCards with a *New account* tile, 1:1 with
`AccountList.dc.html`, `AccountCard.dc.html` and `AccountFormModal.dc.html`.
Add the `Cents` lint rule with this first money in a feature.

### Questions and Answers

**Scope and naming**

1. *Feature name and number?* `accounts`, row 11 of
   `docs/feature-checklist.md`; folder `docs/features/11-accounts/`, branch
   `feat/11-accounts`; row status `in-progress`. The row's Contents gain
   "the `Cents` lint rule" (`docs/quality-gates.md` Rollout gives it to 11;
   the brief: the gate docs are the specification of a gate).
2. *What is in?*
   - the `Cents` lint rule (Q31 to Q33);
   - domain: the **Account types** with their label, **Goal kind** and
     **Projection rule** (store.js `TYPES`); parsing German euro input
     (`parseEur`); writing **Cents** into an input (`inputEur`); the goal
     sentence (`goalText`); the **Balance today** from the **Anchor** and
     its **Balance corrections**; the projection of an account without
     **Imported history** (Q18);
   - main: a **Migration** with the accounts tables, and the **Channels**
     `accounts:list`, `accounts:create`, `accounts:update`,
     `accounts:delete` (Q23 to Q27);
   - renderer: `features/accounts/` with AccountCard, AccountList,
     AccountFormModal (SPEC §1 features/accounts; `Component
     Inventory.dc.html` section 04), their `api/` calls and the accounts
     provider (Q28 to Q30); AccountsPage showing AccountList; a story helper
     for the accounts **Channels** (Q35);
   - **End-to-end tests** for creating, editing and deleting an account
     (Q36).
3. *What is out, and where does it go?*
   - AccountDetail with its year accordion, Goal card, recurring items and
     projection assumptions, and the AccountsPage detail state (19); the
     card's *Open details* navigation therefore does nothing yet (Q21).
   - The projection proper: imported history, recurring items, typical
     spending, the mortgage plan and payoff, the credit-card settlement
     estimate (16, 19). In 11 every account has no **Imported history**
     (Q18).
   - Streaks, StreakStrip, headroom, SavingPanel, the Goal card (21); last
     import, stale state and the *Import* link (23).
   - BalanceTable and `account.short` (20); BalanceChart (20).
   - Recurring items and transactions; deleting an account removes them once
     their features exist (Q27).
   - The snackbar store (08 Q40): nothing here posts a snackbar (Q29).
4. *Which test layers?* Domain tests (Vitest) for every store.js rule
   translated (Q11 to Q18); Vitest for the **Contract** guards, the
   **Migration**, the main db modules, the IPC wiring and the `api/` calls;
   **Story tests** for AccountCard, AccountList, AccountFormModal,
   AccountsPage, the App and the story helper; the lint rule in
   `gates/lint/`; three **End-to-end tests** (Q36). The issue-loop's agents
   write both the code and its tests; the PRD says so (`CLAUDE.md`, Tests).
5. *How are the tickets cut and ordered?* As the description says: one
   component per ticket; each new domain module, and each shared story or
   test helper, in its own ticket before the first component that needs it;
   AccountCard in two tickets (Q19, Q20), AccountFormModal in three
   (create, edit, delete; Q37), AccountList in three (grid, opening the
   create modal, opening the edit modal); every ticket says that before its
   RED commit Prettier, ESLint and `npm run typecheck` run clean on the
   files written (`node_modules/.bin/prettier --check <files>`,
   `node_modules/.bin/eslint <files>`). The lint rule comes first, so every
   later ticket is written against it. Each **Channel** arrives in main in
   its own ticket before the component that calls it, as 08 did with the
   **User settings**. The Implementation Plan gives the order;
   prd-to-issues fixes it.

**Domain**

6. *Where do the account modules live?* **Assumption:** a new domain
   category folder `packages/domain/src/accounts/` for the **Account types**
   and the **Balance today**; the goal sentence in `saving/`, the projection
   of an account without history in `projection/`, the input parse and
   format in `money/`. The ticket that adds `accounts/` adds it to the
   folder list in `docs/conventions.md` (Folder structure). Reason:
   conventions list `money/ import/ rules/ projection/ saving/`, none of
   which holds the account model; the contract imports only the domain
   (`.dependency-cruiser.js`), so `AccountType` must live in the domain for
   the **Contract** to use it.
7. *The Account types?* store.js `TYPES`, in its order:
   ```ts
   export const ACCOUNT_TYPES = ['income', 'spending', 'savings', 'card', 'mortgage'] as const;
   export type AccountType = (typeof ACCOUNT_TYPES)[number];
   export function isAccountType(value: unknown): value is AccountType;
   // per type: label, goalKind, projectionRule
   // income   'Income'      'grow'   'Recurring items only'
   // spending 'Spending'    'grow'   'Recurring items + typical variable spending'
   // savings  'Savings'     'grow'   'Recurring items only'
   // card     'Credit card' 'cap'    'Resets to 0 on settlement day'
   // mortgage 'Mortgage'    'reduce' 'Recurring transfers + Sondertilgung'
   ```
   in `domain/src/accounts/accountTypes/`. The type's colour is the
   **Token** `theme.color.account[type]`, not domain (SPEC §2 data palette).
   SPEC §1's `AccountType` union is the same five.
8. *How is money entered?* store.js `parseEur` (SPEC §5: "amounts parse
   German input `1.529,60`") as `parseEuros(text: string): Cents | null` in
   `domain/src/money/parseEuros/`: `€`, spaces, no-break spaces and dots are
   dropped; U+2212 reads as minus; the comma is the decimal separator; an
   empty or unparseable text is `null`; more than two decimals round to the
   cent as `Math.round` does (half towards +∞). **Assumption:** it works on
   the digits, never through a float, and text with any other character
   (letters, a second comma, a sign after a digit) is `null`, where
   `parseFloat` would read a leading number and ignore the rest. Reason:
   `CLAUDE.md` (Money: never a float); `parseFloat`'s prefix reading is a
   JavaScript artefact, not a rule the prototype shows: every input the
   prototype parses as a number parses the same.
9. *How is money written into an input?* store.js `inputEur` as
   `formatCentsForInput(cents: Cents): string` in
   `domain/src/money/formatCentsForInput/`: German grouping and two decimals
   (`1.529,60`), a hyphen-minus for negatives (`-86,40`), no `€`, no sign
   for 0 (`0,00`). The edit form fills Balance and Goal with it, so a goal
   of 0 shows `0,00`, as in the prototype.
10. *The goal sentence?* store.js `goalText` as `describeGoal(type, goal:
    Cents): string` in `domain/src/saving/describeGoal/`: 0 → "No goal";
    `cap` → "Stay under 150,00 € per month"; `reduce` → "Reduce by 955,00 €
    per month"; `grow` → "Grow by 50,00 € per month", the amount through
    `formatCents`. A goal of 0 is no goal (store.js `goal || 0`, `!a.goal`).
11. *What is the Anchor, and what does editing the balance do?* The concept
    (Accounts, Anchor) and the form hint ("A change adds a correction dated
    26 Oct 2026; older months stay as they are.") say editing adds a
    correction dated today; store.js `updateAccount` simply overwrites
    `anchor`, which the prototype cannot tell apart. **Assumption:** an
    account stores its **Anchor** (the balance entered at creation) and the
    **Anchor day** (the creation day); each edit of the balance stores a
    **Balance correction**: the difference between the balance entered and
    the **Balance today**, dated **Today**; none when the difference is 0.
    `domain/src/accounts/balanceToday/` gives `computeBalanceToday(anchor:
    Cents, corrections: readonly Cents[]): Cents` (the sum) and
    `computeBalanceCorrection(balanceToday: Cents, entered: Cents): Cents`.
    Reason: the copy and the concept promise that older months stay, which
    only a dated correction keeps true once history exists (14, 19); a
    **Migration** is never edited, so the schema has to hold it from the
    start. Overturn by storing only the balance and dropping the hint's
    promise.
12. *What else of store.js's account record is stored?* Name, type,
    **Anchor**, **Anchor day**, **Goal** and, for a credit card, the
    **Settlement account** (`linked`, "Settled from"). **Assumption:**
    `monthStart`, `spent`, `budget`, `due`, `short`, `lastImport`, `seed`,
    `missed`, `projGrowth` and the mortgage's `total`, `loan`, `start`,
    `payment`, `sondertilgung`, `stMonth`, `contractEndIdx` are not stored.
    Reason: the form edits none of them; the balance at month start, spending,
    budget and recurring items due are computed from history and recurring
    items (16, 19, 21); `short` belongs to BalanceTable (20), `lastImport` to
    23; the rest is sample data of the prototype's mortgage (SPEC, Mortgage
    sample: "invented sample data").

**AccountCard**

13. *Where and with which props?* `renderer/features/accounts/AccountCard/`
    (SPEC §1; inventory section 04), props `accountId`, `onOpen(id)`,
    `onEdit(id)` (SPEC §3); it reads its account from the accounts provider
    (Q28).
14. *What does it show?* As `AccountCard.dc.html`: a Card with padding
    `lg`, kicker the type's label, title the name; "Balance today" or, for a
    mortgage, "Restschuld today" (12 px, muted) over the Amount `xl` of the
    **Balance today**, tone `auto`, for a mortgage `negative` (SPEC §2: the
    Restschuld shows red although stored positive); the Sparkline (height
    40, the type's colour) with "Oct · Today · Oct" below it (11 px, faint,
    `margin-top` −6 px; the short months 12 before and 12 after **Today**);
    three rows (13 px, muted labels, a divider above): Goal (`describeGoal`),
    Last import, and Streak ("n months in a row", "1 month in a row") or, for
    a mortgage, "Paid off" in the milestone colour; then "Open details" with
    `arrowRight` 14 (accent-600) and the secondary sm Button "Edit" with
    `pencil`. Clicking the card opens it (`onOpen(id)`); Edit calls
    `onEdit(id)` and not `onOpen`.
15. *Hover on the card?* `AccountCard.dc.html` tints the frame with
    `--sb-hover`; the filled Card (SPEC, Card fill) covers the frame, so the
    tint shows only where the Card does not reach. As `CLAUDE.md` (Design)
    says: the builder keeps the rule with a **Story** that fails without it
    if it is visible in any state the app can reach, wide, narrow or short;
    otherwise it is left out and listed in the ticket's Notes.
16. *Accessibility?* **Assumption:** the frame keeps the click for the
    pointer but takes no `role="button"` and no `tabIndex`; "Open details"
    becomes a real button with the same look (accent-600 text and icon, no
    frame), which keyboard users reach and press. Reason: the prototype's
    `role="button"` frame holds the Edit button, which axe reports as
    `nested-interactive`, and the **Accessibility check** fails on it (06
    Q10: attributes no one sees are added or changed for it, nothing visible
    changes). Overturn by keeping the frame as the button and moving Edit
    out of it.
17. *Which rows depend on features not built yet?* The Sparkline's past and
    future (projection, 19), Last import (23), Streak (21) and the
    mortgage's "Paid off" month (19).
18. *What do those rows show in 11?* **Assumption:** what store.js shows for
    an account with no **Imported history**, no recurring items and no
    import, which is every account in 11: past = the **Balance today** alone
    (store.js `hist` is all `null` without history, and Sparkline.dc.html
    drops `null`); future = 13 month-end balances from **Today**, each the
    **Balance today**, each 0 for a credit card (store.js `series`: `proj` for
    `card` is 0; without history and recurring items the others stay flat;
    `assumptions`: "The projection holds the balance today flat until
    recurring items are added"), from `projectWithoutHistory(type,
    balanceToday, months): Cents[]` in `domain/src/projection/`; Last import
    "No import yet" in accent-600 (`importAge` with no `lastImport`:
    `stale: true`); Streak "0 months in a row" (no month met); "Paid off"
    "n/a" (no payoff in a flat projection). store.js's mortgage default
    `payment || 95500` is not applied: it is the sample mortgage's payment,
    which in the app is a recurring transfer (16), so a new mortgage stays
    flat too. Reason: the card is built 1:1 now, every row in place, and
    shows the real state of an account in this feature; 16, 19, 21 and 23
    replace each value with the computed one and add the **Stories** for
    their other states (a history line, a fresh import, a streak, a payoff
    month). Overturn by leaving those rows out until their features.
19. *Why two tickets?* The card shows more than four states (Q5): the first
    ticket builds the frame, kicker, name, balance label and Amount, the Goal
    row, *Open details* and Edit (states: a positive account, a credit card,
    a mortgage, no goal, plus open and edit); the second adds the
    Sparkline with its month labels, Last import and Streak / Paid off
    (states: a flat line, a credit card falling to 0, the mortgage's Paid
    off).
20. *Stories?* One per visible state above, with the five invented sample
    accounts of store.js (name, type, balance, goal) as story data, served by
    the story helper (Q35); the hover and focus states of the Edit Button
    and the *Open details* button as the Button's own (`CLAUDE.md`, Design).

**AccountList and AccountsPage**

21. *What happens on "Open details" in 11?* **Assumption:** AccountsPage
    passes an `onOpenAccount` that does nothing, and AccountsPage still
    takes no props; 19 wires it to `onNavigate('accounts', id)` and the
    detail state. Reason: the detail page (AccountDetail) is row 19;
    navigating to a **Route** with an account now would show an empty page
    with no way back but the **Sidebar**. AccountCard's and AccountList's
    callbacks are built and proven by **Stories** now.
22. *AccountList?* `renderer/features/accounts/AccountList/`, prop
    `onOpenAccount(id)` (SPEC §3), as `AccountList.dc.html`: a grid
    `repeat(auto-fill, minmax(300px, 1fr))` with `--space-6` gaps, one
    AccountCard per account in creation order (store.js pushes new accounts
    last), then the dashed *New account* tile (min-height 330 px; `plus` 22;
    "New account" in the heading font 18 px 600; "Income, spending, savings,
    credit card or mortgage" 12 px faint; hover: accent border, ink, `--sb-hover`
    fill). It owns AccountFormModal: the tile opens it for a new account, a
    card's Edit for that account; closing it closes it. The 300 px and 330 px
    become **Tokens** with exactly those values (06 Q12). **Assumption:**
    until the accounts are read, and when the read fails, the list renders
    nothing, neither cards nor tile; with no accounts it renders the tile
    alone. Reason: the prototype reads synchronously and has no loading or
    error state; showing the tile before the read would show an empty list
    that is not true; a local read is near instant. Stories: loading,
    failed read, empty, five accounts, the tile's hover.

**AccountFormModal**

23. *Props?* `open`, `accountId?` (absent = create), `onClose`,
    `onDeleted?` (SPEC §3); AccountList passes no `onDeleted` (AccountDetail,
    19, does). **Assumption:** an empty `accountId` is absent (`CLAUDE.md`,
    Design: an empty string is absent), as the prototype's `''`.
24. *What does it show and do?* As `AccountFormModal.dc.html`, width 500:
    - title "New account" / "Edit account" / "Delete account" (confirming);
      subtitle on create "History is calculated backwards from the balance
      you enter.", on edit "<label> · <projection rule>" of the type chosen
      in the form, following it live;
    - a two-column grid (`--space-4`): Name across both (placeholder "e.g.
      Sparkasse Giro"); Type (Select of the five labels; hint the type's
      **Projection rule**); "Balance today" or "Restschuld today" (Input,
      `€` suffix, right aligned, numeric; hint on create "The anchor for
      history and projection.", on edit "A change adds a correction dated
      <Today>; older months stay as they are." with `formatDay`); the goal
      by **Goal kind**: "Goal · grow by per month" / "Goal · stay under per
      month" / "Goal · reduce by per month", hint "Met when card spending
      stays under this amount." for `cap`, else "Leave empty for no
      streak."; for a credit card "Settled from" (Select of the income and
      spending accounts by name; hint "Settled to 0 on the 28th as a
      transfer.");
    - actions: on edit a danger "Delete" with `trash` on the left; then
      "Cancel" (secondary) and the primary with `check`, "Create account" /
      "Save changes", disabled while the name is blank after trimming or the
      balance does not parse (SPEC §5; no error text: the prototype shows
      none);
    - opening, or a change of `accountId`, resets the form: create = name
      "", type Spending, balance "", goal ""; edit = the account's name, type,
      `formatCentsForInput` of its **Balance today** and **Goal**, its
      **Settlement account**;
    - save sends the trimmed name, the type, the parsed balance, the parsed
      goal or 0 when it does not parse (store.js `goal || 0`) and, for a
      credit card only, the **Settlement account**; then closes;
    - Delete shows the confirmation in place of the form: a danger box
      (danger border and tint, `alert` 18 in danger) "Delete **<name>**? Its
      imported history and recurring items are removed. This cannot be
      undone." with the name as typed in the form; "Keep account" returns to
      the form as it was; "Delete account" (danger, `trash`) deletes, then
      calls `onDeleted` and `onClose`.
25. *The Type options' colours?* `AccountFormModal.dc.html` passes each
    option's colour, but the Select shows a colour only with `showSwatch`,
    which it does not pass: the colours change nothing visible, so they are
    left out and listed in the ticket's Notes (`CLAUDE.md`, Design).
26. *Settled from's default?* **Assumption:** the first account of its
    options (income and spending accounts, creation order), also when the
    stored **Settlement account** is gone or no longer income or spending;
    with no such account the Select is empty and the card is saved without
    one. Reason: store.js defaults to `'postbank'`, the sample's income
    account, an id the app does not have; the first option is what a
    native select shows for a value it lacks.

**Main process and Contract**

27. *Which schema?* **Assumption:** **Migration** 2, `create the accounts
    tables`:
    ```sql
    CREATE TABLE accounts (
      id TEXT PRIMARY KEY,            -- crypto.randomUUID() in main
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      anchor_cents INTEGER NOT NULL,
      anchor_day TEXT NOT NULL,       -- 'YYYY-MM-DD'
      goal_cents INTEGER NOT NULL,    -- 0 = no goal
      settled_from TEXT REFERENCES accounts(id) ON DELETE SET NULL
    );
    CREATE TABLE balance_corrections (
      id INTEGER PRIMARY KEY,
      account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      day TEXT NOT NULL,
      cents INTEGER NOT NULL
    );
    ```
    The list is ordered by `rowid` (creation order); values are checked in
    code by the **Contract** guards, as the settings table (08 Q35). Reason:
    string ids match `Route.accountId` (a string, `''` for none) and
    store.js's string ids; deleting an account deletes its corrections, and
    a credit card settled from it keeps no dangling id. Later tables that
    belong to an account (transactions, recurring items, imported files)
    reference it `ON DELETE CASCADE`, so the confirmation's "Its imported
    history and recurring items are removed" holds.
28. *Which Channels and types?* **Assumption:** in the **Contract**, using
    `AccountType`, `isAccountType` and `Cents` from the domain (the domain
    gains `isCents(value: unknown): value is Cents`, a safe integer):
    ```ts
    export type Account = {
      id: string; name: string; type: AccountType;
      balanceToday: Cents; goal: Cents; settledFrom: string | null;
    };
    export type AccountDraft = {
      name: string; type: AccountType; balanceToday: Cents; goal: Cents;
      settledFrom: string | null; // only a credit card has one
      today: string;              // Today, 'YYYY-MM-DD'
    };
    // 'accounts:list':   { request: undefined;                    response: Account[] }
    // 'accounts:create': { request: AccountDraft;                 response: undefined }
    // 'accounts:update': { request: AccountDraft & { id: string }; response: undefined }
    // 'accounts:delete': { request: { id: string };               response: undefined }
    ```
    with a guard per request, which main uses before writing (04 Q23): a
    name that is empty or not equal to its trim, a type outside the five, a
    balance or goal that is not a safe integer, a `settledFrom` on another
    type, or a `today` that is no calendar day fails, and the request
    rejects. Create stores the **Anchor** and **Anchor day** (= `today`);
    update stores name, type, goal and **Settlement account** and adds the
    **Balance correction** dated `today` (Q11); an update or delete of an
    unknown id changes nothing and succeeds (store.js: `if (a)`, `filter`).
    Each main module lives in its own folder in `main/db/`
    (`listAccounts`, `createAccount`, `updateAccount`, `deleteAccount`),
    takes the unchecked request and narrows it, as `writeUserSettings` does
    (08 A4). Reason: `<area>:<action>` (conventions); one write per form
    action; the renderer sends **Today** so the correction carries the day
    the hint names, the day the App read at start (08 Q33), not a second
    clock in main.
29. *What if a read or write fails?* **Assumption:** a failed
    `accounts:list` leaves the list empty of everything (Q22); a failed
    create, update or delete keeps the modal open with the form as entered,
    and shows no message. Reason: the prototype has no error state for
    accounts, and new UI would be redesign (`CLAUDE.md`, Design); a local
    SQLite write fails only on a broken **Database**. Overturn by bringing
    the snackbar store with an error snackbar.

**Renderer data**

30. *How do the components read accounts?* **Assumption:**
    `features/accounts/useAccounts/` exports `AccountsProvider` and
    `useAccounts()` (as `hooks/useToday/` does): the provider reads
    `accounts:list` once when it mounts and holds `{ status: 'loading' |
    'ready' | 'failed', accounts }`; `createAccount`, `updateAccount` and
    `deleteAccount` call their **Channel** and, once it answers, read
    `accounts:list` again; a rejected write rejects to the caller. The calls
    sit in `features/accounts/api/<name>/` (conventions: one caller stays in
    the feature). The App mounts the provider around the shell, exported
    through `features/accounts/index.ts`, so every **Page** shares one list,
    as store.js's one `state`. Reason: SPEC §1 ("features read via hooks"),
    SPEC §3 (AccountCard takes an `accountId` and reads the account);
    conventions: `App/` holds the router and providers; one writer and a
    fresh read after each write keep the list equal to the **Database**.
    `useAccounts()` outside a provider throws, naming it (08 A2).

**The `Cents` lint rule**

31. *What does it report?* **Assumption:** two `no-restricted-syntax`
    selectors in `eslint.config.js`, over every TypeScript file in `apps/`
    and `packages/`:
    - a type assertion to `Cents` (`as Cents`, `<Cents>`) anywhere but
      `packages/domain/src/money/cents/cents.ts`: money becomes `Cents` only
      through `toCents`, `parseEuros` or another domain function, which
      check it is a safe integer;
    - a `number` type annotation on a parameter, property or variable whose
      name is money: `cents` or ending in `Cents`, or starting with
      `amount`, `anchor`, `balance`, `budget`, `goal`, `payment` or `spent`
      followed by nothing or an upper-case letter (`balanceToday`,
      `goal`), the money fields of store.js.
    Reason: `docs/quality-gates.md` and `README.md` name the rule ("Money is
    never a plain number") but not its shape; `CLAUDE.md` (Money): "Never a
    float or plain `number`"; a syntax rule needs no new plugin. Overturn by a
    typed custom rule.
32. *What about the existing code and the domain block?* The ticket fixes
    every violation it finds (`YearTable.stories.tsx`'s `cents` and
    `startBalance` become `Cents`), and keeps the domain's `Date.now()` and
    `new Date()` selectors: in a flat config a later `no-restricted-syntax`
    replaces an earlier one for the same files, so the domain's block lists
    all four. The rule is an error from the start: lint runs with zero
    warnings, and nothing is left to block once the existing code is fixed
    (`docs/quality-gates.md`: informative only where a gate could block
    existing work).
33. *Its tests?* `gates/lint/lint.test.ts` gains samples linted with the
    real config: each selector reports its sample (a cast, each money name
    with `number`), and the twins pass (`toCents(…)`, `cents: Cents`,
    `count: number`, `goalKind: string`, the cast inside `cents.ts`), and a
    domain sample still reports `Date.now()`. Gate files named:
    `eslint.config.js`, `gates/lint/lint.test.ts`; so `/feature-pipeline`
    pauses for the human's `go`.

**Engineering**

34. *Today's ISO day?* **Assumption:** `utils/formatIsoDay/` writes
    **Today** as `YYYY-MM-DD` from its local date parts, for the requests;
    the **Contract**'s `isIsoDay` accepts exactly that shape for a real
    calendar day. Reason: Q28; **Today** is a `Date` at local midnight (08
    A2), and `toISOString()` would shift it to UTC, a day early east of
    Greenwich.
35. *Which story helper?* **Assumption:**
    `renderer/test-support/fakeAccounts/`, with its own **Story**, in a
    ticket before AccountCard: `installFakeAccounts(accounts)` installs the
    **Fake bridge** with an in-memory list that answers `accounts:list` (a
    copy, in order), or stays pending or rejects when told, and exports the
    five invented sample accounts as story data. Each later write
    **Channel** joins it in the ticket that adds the **Channel** in main,
    applying the request to the list (create appends with a new id, update
    replaces, delete removes), so a **Play function** sees the change.
    Reason: the description puts shared helpers in their own ticket; every
    accounts **Story**, AccountsPage's and the App's need the same answers.
36. *Which end-to-end tests?* **Assumption:** three **User flows**, each RED
    in the ticket that completes it: `e2e/create-account.spec.ts` (Accounts
    in the **Sidebar**, *New account*, name, type, balance `1.529,60`,
    *Create account*; the card shows the name and `1.529,60 €`; after
    `relaunch()` it is still there); `e2e/edit-account.spec.ts` (create,
    *Edit*, a new name and balance, *Save changes*; the card shows them);
    `e2e/delete-account.spec.ts` (create, *Edit*, *Delete*, *Delete
    account*; the card is gone and only the tile remains). None reads a
    date, so no clock override is needed (08 A8). Reason: conventions (Test
    layers) name creating an account as a main flow; each crosses the
    **Page**, IPC and the **Database**; three stay within "a handful".
37. *Why three modal tickets?* The modal shows more than four states (Q5):
    create (a new account, a mortgage's labels, a credit card's Settled from
    and cap goal, Save disabled and enabled); edit (filled form, live
    subtitle, the correction hint, Delete, Save changes); delete (the
    confirmation, Keep account, Delete account with `onDeleted`).
38. *What changes in the docs?* `docs/feature-checklist.md` (Q1);
    `docs/conventions.md`'s domain folder list gains `accounts/` (Q6); the
    glossary gains this session's terms. `CLAUDE.md` and `README.md` are
    unchanged (the gate table already names the rule for 11).

### Design

```mermaid
flowchart TB
  subgraph domain["packages/domain"]
    at["accounts/accountTypes"]
    bt["accounts/balanceToday"]
    pe["money/parseEuros, formatCentsForInput"]
    dg["saving/describeGoal"]
    pw["projection/projectWithoutHistory"]
  end
  subgraph contract["packages/contract"]
    ch["Account, AccountDraft, guards; accounts:list/create/update/delete"]
  end
  subgraph main["Main process"]
    mig["db/migrations: 2 create the accounts tables"]
    db["db: listAccounts, createAccount, updateAccount, deleteAccount"]
    ipc["startApp: handlers"]
  end
  subgraph renderer["Renderer"]
    app["App/App mounts AccountsProvider"]
    page["pages/AccountsPage"] --> list["features/accounts/AccountList"]
    list --> card["AccountCard"]
    list --> modal["AccountFormModal"]
    prov["features/accounts/useAccounts"] --> api["features/accounts/api/*"]
  end
  ch --> at
  db --> bt
  api -->|Bridge| ipc --> db --> mig
  card --> dg
  card --> pw
  modal --> pe
```

| Path | Change |
| --- | --- |
| `eslint.config.js`, `gates/lint/lint.test.ts`, `YearTable.stories.tsx` | `Cents` lint rule ✅ |
| `packages/domain/src/accounts/accountTypes/`, `balanceToday/` | types, balance today, correction ✅ |
| `packages/domain/src/money/parseEuros/`, `formatCentsForInput/`, `cents/` (`isCents`) | euro input ✅ |
| `packages/domain/src/saving/describeGoal/` | goal sentence ✅ |
| `packages/domain/src/projection/projectWithoutHistory/` | flat projection, credit card 0 ✅ |
| `packages/contract/src/channels/` | `Account`, `AccountDraft`, guards, four **Channels** ✅ |
| `main/db/migrations/`, `main/db/<four modules>/`, `main/startApp/` | schema, reads and writes, handlers ✅ |
| `renderer/features/accounts/` | `AccountCard/`, `AccountList/`, `AccountFormModal/`, `useAccounts/`, `api/`, `index.ts` ✅ |
| `renderer/pages/AccountsPage/`, `renderer/App/App/` | list on the page; provider ✅ |
| `renderer/utils/formatIsoDay/`, `renderer/test-support/fakeAccounts/` | ISO day; story helper ✅ |
| `renderer/tokens/theme/` | grid minimum 300 px, tile 330 px and the card's other literals ✅ |
| `e2e/create-account.spec.ts`, `edit-account.spec.ts`, `delete-account.spec.ts` | flows ✅ |
| `docs/conventions.md`, `docs/feature-checklist.md`, `docs/ubiquitous-language.md` | folder list, row, terms ✅ |

Alternatives:

- ✅ **Anchor** plus dated **Balance corrections**. ❌ Overwriting the
  balance (store.js): breaks the hint's "older months stay" once history
  exists.
- ✅ The card's later rows built now with the no-history values. ❌ Leaving
  them out: the card would not be 1:1 until 23.
- ✅ One provider in the App. ❌ A fetch per AccountCard: one request per
  card and lists that can disagree.
- ✅ A re-read after each write. ❌ Patching the list from responses: two
  places compute the **Balance today**.
- ✅ The lint rule as `no-restricted-syntax`. ❌ A custom plugin: more code
  for the same two checks.
- ✅ *Open details* inert until 19. ❌ Navigating to an empty detail page.

### Implementation Plan

1. **`Cents` lint rule**: the two selectors, the domain block merged, the
   YearTable story fixed, the gate samples.
2. **Account types** (domain).
3. **Balance today** (domain): `computeBalanceToday`,
   `computeBalanceCorrection`.
4. **Accounts list in main**: **Migration** 2, `isCents`, `Account`,
   `accounts:list`, `main/db/listAccounts/`, its handler.
5. **Accounts provider**: `api/listAccounts/`, `useAccounts/`,
   `features/accounts/index.ts`.
6. **Fake accounts** story helper (`accounts:list`).
7. **Goal sentence** (domain).
8. **AccountCard**: frame, balance, Goal row, *Open details*, Edit.
9. **Projection without history** (domain).
10. **AccountCard rows**: Sparkline and labels, Last import, Streak / Paid
    off.
11. **AccountList** (thinnest end-to-end path: stored accounts on the
    Accounts page): grid, cards, tile, states; AccountsPage shows it; the App
    mounts the provider.
12. **Euro input parse** (domain).
13. **Create in main**: `AccountDraft`, `isIsoDay`, `accounts:create`,
    `main/db/createAccount/`, handler; the fake joins.
14. **AccountFormModal, create**: `formatIsoDay`, `api/createAccount/`,
    the provider's create.
15. **AccountList opens the create modal**; "Create an account" RED.
16. **Euro input format** (domain).
17. **Update in main**: `accounts:update`, `main/db/updateAccount/` with
    the correction; the fake joins.
18. **AccountFormModal, edit**: `api/updateAccount/`, the provider's
    update.
19. **AccountList opens the edit modal**; "Edit an account" RED.
20. **Delete in main**: `accounts:delete`, `main/db/deleteAccount/`; the
    fake joins.
21. **AccountFormModal, delete**: `api/deleteAccount/`, the provider's
    delete; "Delete an account" RED.

### Trade-offs

- Easier: accounts exist end to end, so import (14), projection (19) and
  saving (21) build on a stored account with its **Anchor**, **Anchor day**
  and corrections; one provider serves every **Page**; money can no longer
  slip in as a plain `number` or an unchecked cast.
- Harder: three rows of the card show fixed no-history values until 19, 21
  and 23 replace them; *Open details* does nothing until 19; a failed write
  is silent; values are checked only in code, not by SQLite; the lint rule
  recognises money by name, so a money field with an unlisted name escapes
  it; every later table owned by an account must cascade on delete.
- Out of scope: AccountDetail, history, recurring items, the projection
  proper, streaks, headroom, import age, BalanceTable, the snackbar store.

### Assumptions from write-a-prd

- **A1. The fake accounts helper comes before the provider, which its own
  Story proves.** **Assumption:** the Implementation Plan's steps 5 and 6
  swap: the fake accounts helper (Q35) is ticket 5, the accounts provider
  (Q30) ticket 6. The provider is proved by a **Story** beside it, with the
  **Fake bridge** (loading, ready, failed, the re-read after each write, a
  rejected write, a failed re-read); only "`useAccounts()` outside a
  provider throws" is a Vitest test, as `useToday`'s. Reason: the unit tests
  render to a string in Node (`useToday.test.ts`) and cannot see the
  provider's state change after a read settles; the helper's own **Story**
  needs no provider, while the provider's **Story** needs the helper's
  answers. Q4 names no layer for the provider. Overturn by testing the
  provider with a DOM test environment in Vitest.
- **A2. A write resolves once its re-read has settled; a failed re-read is
  a failed list.** **Assumption:** the provider's `createAccount`,
  `updateAccount` and `deleteAccount` resolve once the write and the re-read
  of `accounts:list` have settled, and reject only when the write rejects;
  a re-read that fails sets `status` to `failed`, so the list renders
  nothing (Q22), and the modal still closes. Reason: Q30 says a write
  re-reads and a rejected write rejects, but not what a failed re-read
  means; the write is stored then, so the form must not stay open as
  though it failed; a list that cannot be read is treated the same
  whenever it is read. Overturn by keeping the last list on a failed
  re-read.
- **A3. A second press during a pending write does nothing.**
  **Assumption:** while a create, update or delete is pending,
  AccountFormModal ignores a further press of *Create account*, *Save
  changes* or *Delete account*; nothing on screen changes (no disabled
  look, no loader), and *Cancel* and the close button still close the
  modal. Reason: store.js writes synchronously, so one press is one
  account; ignoring the press keeps that true over IPC without styling the
  prototype lacks (`CLAUDE.md`, Design); a local write settles in
  milliseconds. Overturn by showing the Button's `loading` state.
- **A4. The fake accounts helper's options.** **Assumption:**
  `installFakeAccounts(accounts, options?)` returns the **Fake bridge**
  (its recorded requests); `options.pending` and `options.failing` list
  accounts **Channels** that stay pending or reject; `options.handlers`
  answers every other **Channel**, so the App's **Stories** can serve
  `app:info` and the settings with the accounts. It exports
  `SAMPLE_ACCOUNTS`, store.js's five invented accounts with store.js's ids
  as **Accounts**. Created accounts get the ids `a101`, `a102` … (store.js
  `uid`); delete also clears a credit card's `settledFrom` that named the
  deleted account, as the foreign key does in main. Reason: Q35 gives the
  helper's purpose, not its interface; `installFakeBridge` replaces any
  earlier install, so one call must answer every **Channel** a **Story**
  uses; fixed ids keep **Stories** deterministic.
- **A5. Main checks the Settlement account's shape, the foreign key its
  existence.** **Assumption:** the request guards check that
  `settledFrom` is a string or `null`, and `null` on every type but
  `card`; a `settledFrom` naming no account is refused by the foreign key
  (`openDatabase` turns foreign keys on), so the request rejects and
  nothing is written; main does not check that it names an income or
  spending account. Reason: Q28 leaves the guard to the shape; the form
  offers only income and spending accounts (Q24), and a card whose
  settlement account later changes type keeps its id until edited (Q26).
  Overturn by checking the type in `createAccount` and `updateAccount`.
- **A6. The contract declares its dependency on the domain.**
  **Assumption:** ticket 4, the first to import the domain into the
  **Contract**, adds `@dashcash/domain` to the contract's package manifest
  (and the lockfile follows). Reason: npm workspaces resolve the import
  either way, but an import the manifest does not name is a hidden
  dependency; `.dependency-cruiser.js` already allows the import. The
  manifest is not a gate file. Overturn by leaving the manifest as it is.
- **A7. The card's month labels come from a renderer util.**
  **Assumption:** `utils/formatShortMonth/` gives `formatShortMonth(day:
  Date): string`, store.js's English short month, sharing its month list
  with `formatDay`; AccountCard writes the month of **Today** 12 months back
  and 12 months ahead with it ("Oct · Today · Oct"). Reason: store.js's
  `mShort(TODAY_IDX ± 12)`; month names are display, like `formatDay`, not
  domain; Q14 names the labels but no module. Overturn by moving the month
  list into the domain when the projection (19) needs it.

### Assumptions from prd-to-plan

- **P1. The phases keep the ticket cut; the vertical slices are their
  groups.** **Assumption:** `plan.md` has one phase per ticket of the PRD's
  order (21 phases), and groups them into four vertical slices, each ending
  in a phase the running app proves: stored accounts on the Accounts page
  (phases 2–11), creating (12–15, "Create an account"), editing (16–19,
  "Edit an account") and deleting (20–21, "Delete an account"); the lint
  rule (phase 1) comes first. The domain and helper phases are each
  verifiable alone by their own tests. Reason: the human's description
  (Background, Q5) puts each new domain module and each shared helper in a
  ticket of its own before the first component that needs it, which a phase
  through every layer would break; 08's plan cut its phases the same way.
  Overturn by merging each domain phase into the main or component phase
  that first uses it.
- **P2. Story titles follow the Layer.** **Assumption:** the new **Stories**
  are titled `Features/AccountCard`, `Features/AccountList`,
  `Features/AccountFormModal`, `Features/useAccounts` (the provider) and
  `Test support/fakeAccounts`. Reason: the existing titles name the
  **Layer** and the module (`Components/Accordion`, `Pages/AccountsPage`,
  `Test support/fakeBridge`); no source names a title for a feature module.
  Overturn by nesting the feature name (`Features/accounts/AccountCard`).
- **P3. No shared story helper beyond fakeAccounts.** **Assumption:** each
  accounts story file composes `installFakeAccounts`, `AccountsProvider`
  and a `TodayProvider` fixed at 26 Oct 2026 in its own render function, as
  `DashboardPage.stories.tsx` wraps its `TodayProvider`, and uses the
  existing helpers (`readHoveredStyle`, `readComputedColour`,
  `takeElementAt`, `setViewport`). A function a builder finds it needs stays
  inside the story file that needs it; no component ticket adds a file to
  `test-support/`. Reason: the human's description puts shared helpers in
  tickets of their own before the first component that needs them, and 08
  D6 records two helpers that were built inside component tickets; a
  wrapper of two providers is no helper worth a ticket, and the
  refactor-loop can lift a repeated one later. Overturn by adding a
  `renderWithAccounts` helper ticket after the provider (phase 6).

### Assumptions from prd-to-issues

- **I1. Each AccountFormModal phase is two tickets: the form first, the
  write second.** **Assumption:** plan phases 14, 18 and 21 each become two
  tickets: `13-create-form.md` (the create form, its labels by type, Settled
  from, the disabled primary, Cancel, the reset) and `15-create-save.md`
  (`formatIsoDay`, `api/createAccount`, the provider's create, the draft, a
  rejected save, a second press); `19-edit-form.md` (the filled form, the
  live subtitle, the correction hint, an unknown or switched `accountId`)
  and `20-edit-save.md` (`api/updateAccount`, the provider's update, the
  request, a rejected save, a second press); `23-delete-confirmation.md`
  (*Delete*, the confirmation, *Keep account*) and `24-delete-account.md`
  (`api/deleteAccount`, the provider's delete, `onDeleted`, a rejected
  delete, a second press, the AccountList **Story** and
  `e2e/delete-account.spec.ts`). Until its write ticket lands, the primary
  or *Delete account* sends nothing; `19-edit-form.md` proves that *Save
  changes* never sends `accounts:create`. Reason: the human's description
  splits a component with more than about four states into two tickets
  (Background), and each of these phases lists 9 to 12 modal **Stories**
  plus unit tests and provider **Stories**, more than one issue-loop step
  writes within its 100k-token budget; the form half needs nothing of
  main, the write half needs the form. Overturn by merging each pair back
  into its plan phase.
- **I2. Ticket numbers follow the build order, not the phase numbers.**
  **Assumption:** with I1 the 21 phases become 24 tickets: phases 1–13 are
  tickets 01–13; phase 14 is 14 and 15; phase 15 is 16; phase 16 is 17;
  phase 17 is 18; phase 18 is 19 and 20; phase 19 is 21; phase 20 is 22;
  phase 21 is 23 and 24. The PRD's "ticket 15", "ticket 19" and "ticket
  21" for the **End-to-end tests** are tickets 16 (`create-account`), 21
  (`edit-account`) and 24 (`delete-account`); each ticket names its plan
  phase. Reason: prd-to-issues numbers tickets in dependency order so the
  numbers are the build order; `prd.md` and `plan.md` are not changed.
  Overturn with I1.
- **I3. The delete confirmation finishes with `verify:full`.**
  **Assumption:** `23-delete-confirmation.md` and `24-delete-account.md`
  both finish with `npm run verify:full`, as plan phase 21 does; tickets 14,
  15, 19 and 20 finish with `npm run verify`. Reason: the confirmation is
  reachable in the app through a card's *Edit* once ticket 21 lands, so it
  changes a user flow (`CLAUDE.md`, Definition of done); the modal is not
  reachable in the app before tickets 16 and 21. Overturn by finishing 23
  with `npm run verify`.

## Implementation Results

- **D1. An account without history shows an honest empty state, set by the
  human** (before the build; tickets 08 and 09). The app never shows an
  invented value. An account without **Imported history**, which is every
  account in this feature, shows no Sparkline, no month labels, no Streak
  and no "Paid off" row; Last import reads "No import yet" in accent-600,
  the prototype's own wording for an account with no import. store.js's
  sample values (the sample accounts, the flat projection, "0 months in a
  row", "n/a", `payment || 95500`) appear only in **Stories** and the fake
  accounts helper, never in app code. This supersedes Q18 and A7, and the
  parts of Q19, the Design, the Implementation Plan, `prd.md` (user stories
  35–37, "AccountCard", the domain and test lists) and `plan.md` (phases 9
  and 10) that build the Sparkline, its month labels, Streak / Paid off,
  `projectWithoutHistory` and `formatShortMonth`. The flat projection for
  an account without history moves to the projection feature (19), where
  it is designed against real history; the Sparkline goes there too, and
  the Streak to saving (21). Ticket `09-projection-without-history.md` is
  deleted and tickets 10–14 are renumbered 09–13; this amends I2: plan
  phase 9 has no ticket, phases 10–13 are tickets 09–12, phase 14 is
  tickets 13 and 15. `prd.md` and `plan.md` are not changed.
- **D2. A failed read shows an error state, set by the human** (before the
  build; ticket 10). When `accounts:list` fails, AccountList shows the
  existing Snackbar inline in the page flow, tone error, title "Couldn't
  load your accounts", without message, action or close button, and hides
  the cards and the *New account* tile, so nobody creates an account while
  the existing ones cannot be read. It has its own **Story**, distinct
  from the empty list (`CLAUDE.md`: stories cover every state). Loading
  still renders nothing. The prototype has no error state for accounts:
  this goes beyond it, with the existing error tone and component; the
  title's wording was chosen while applying this correction, in the form
  of the prototype's error Snackbar ("Couldn't …").
  This supersedes Q22's and Q29's failed read, A2's "shows nothing" and
  the matching lines of `prd.md` and `plan.md`, which are not changed.
- **D3. A failed save or delete shows an error snackbar, set by the human**
  (before the build; tickets 14, 15, 20 and 24). A rejected create, update
  or delete keeps the modal open as entered and shows an error snackbar
  through the existing SnackbarHost: tone error, key `accounts-write` (a
  repeat replaces it), titles "Couldn't create the account", "Couldn't
  save the changes" and "Couldn't delete the account", no message, no
  action, staying until dismissed (SPEC §3). Each has its own **Story**.
  Nothing mounted SnackbarHost yet, so the new ticket
  `14-snackbars.md` adds the store SPEC §3 describes
  (`hooks/useSnackbars/`, `notify` with same-key replace, `dismiss`)
  and mounts it with SnackbarHost in the App; it fills the gap D1 left at
  14, so plan phase 14 is now tickets 13 and 15, with 14 before them.
  `autoHide` is left to the first feature that shows a success snackbar.
  The prototype has no error snackbar for account writes: this goes beyond
  it, with the existing error tone and components; the titles were chosen
  while applying this correction, in the form of the prototype's error
  Snackbar. This supersedes Q29's "no message" and the matching lines of
  `prd.md` and `plan.md`, which are not changed. D4 replaces the shared
  key with one key per action.
- **D4. A successful write removes its own stale error, set by the human**
  (before the build; tickets 14, 15, 20 and 24). An error that is no
  longer true is not left on screen: a successful create, save or delete
  removes the error snackbar of the same action if it is still showing;
  any other snackbar stays until dismissed, as SPEC §3 says. Each action
  has its own key (`accounts-create`, `accounts-update`,
  `accounts-delete`), replacing D3's shared `accounts-write`, so a
  successful save does not remove a failed delete's error. The store
  gains `dismissKey(key)` in ticket 14, because the retry may come from a
  modal opened after the failure, which never saw the snackbar's id.
  Tickets 15, 20 and 24 each have one **Story** for it.
- **D5. The layer rules see package-name imports, set by the human**
  (during the build; ticket 04). Deviation: before this ticket the layer
  rules could not see package-name imports. dependency-cruiser could not
  resolve `@dashcash/domain/*` through the domain's `"./*"` exports map,
  so every such import reached the rules as the raw specifier, and no rule
  matched it: the renderer's and `main/`'s imports of the domain went
  unchecked, and the contract's first import of the domain failed
  `contract-imports-only-domain`. `.dependency-cruiser.js` now resolves
  `@dashcash/domain/*` to `packages/domain/src/*`, so the rules see real
  paths; no rule is widened. `gates/layerRules/layerRules.test.ts` had no
  pin of `.dependency-cruiser.js` (it only loads the config), so none is
  updated. The human dropped the sample in which `packages/domain` imports
  `@dashcash/contract` by name, because it passes with or without the
  resolution; the relative-path test already covers that rule. The
  resolution is proven by two package-name samples, each of which fails
  without it: `packages/contract` importing the domain by name passes, and
  `packages/domain` importing itself by name passes. Ticket 04 names both
  files and is their approval. If `lint:deps` over the whole
  repository then shows existing imports as violations, the build stops
  and reports them. In the same ticket, `listAccounts` rejects on a
  malformed stored row, which leads to D2's error state, and that branch
  has a test; the hand-edited lockfile is proven by a clean `npm ci`.
- **D6. The snackbar store and its host are split, set by the human**
  (during the build; ticket 14). Deviation: `hooks/` may not import
  `components/` (`renderer-shared-not-to-ladder` in
  `.dependency-cruiser.js`), so the store of D3 and D4 cannot render
  SnackbarHost itself, as ticket 14 first said; its first build failed
  `lint:deps` and was discarded. The rule is not widened. The store in
  `hooks/useSnackbars/` imports nothing from the ladder and exposes the
  stack as `items`; `App/` mounts `SnackbarsProvider` and renders
  SnackbarHost from the store in `App/AppSnackbars/`, right after the
  LoadingOverlay as `DashCash.dc.html` mounts it. Stacking follows the
  existing `zIndex` tokens: snackbars above any Modal, under the loading
  overlay and the splash. The store's **Stories** import nothing from
  `components/`; the host's rendering is tested through `App/`. The RED
  tests committed for ticket 14 are rewritten to match in their own
  commit. This amends D3's "mounts it with SnackbarHost in the App" and
  ticket 14's first What to build.

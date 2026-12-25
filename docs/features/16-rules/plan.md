# Plan: 16 rules

> Source PRD: `prd.md`. Decisions: `design-log.md` (Q1–Q39, A1–A4, P1–P4).
> Terms in bold are defined in `docs/ubiquitous-language.md`.

## Architectural decisions

Durable decisions that apply across all phases:

- **Routes**: unchanged. The Categories **Page** keeps its title and subtitle
  and takes no props (Q30).
- **IPC channels**: `rules:list` (`{ request: undefined; response: Rule[] }`),
  `rules:create` (`{ request: RuleDraft; response: undefined }`),
  `rules:update` (`{ request: RuleUpdate; response: undefined }`),
  `rules:delete` (`{ request: RuleDelete; response: undefined }`) (Q16). Each
  joins `ChannelMap`, the runtime **Channel** list and `startApp`'s handler map
  in the phase that adds it in main, before anything calls it. Main narrows
  every write request with its **Contract** guard and throws, writing nothing,
  when it fails. `rules:create` has no caller in the renderer until 18 (Q17).
- **Schema**: `MIGRATIONS` gains version 4, `create the rules table`, exactly
  Q14: `rules (id TEXT PRIMARY KEY, match_type TEXT NOT NULL, pattern TEXT NOT
  NULL, field TEXT NOT NULL, category_id TEXT NOT NULL REFERENCES
  categories(id), built_in INTEGER NOT NULL)`, without a row, a unique
  constraint or `ON DELETE`. Lists are ordered by `rowid DESC`, newest first
  (Q15). Values are checked in code, never by SQLite. A **Migration** is never
  edited once committed.
- **Key models**:
  - Domain, `packages/domain/src/rules/` (new folder): `ruleMatches/`
    (`RULE_MATCHES`, `RuleMatch`, `RULE_MATCH_LABELS`, `isRuleMatch`),
    `ruleFields/` (`RULE_FIELDS`, `RuleField`, `RULE_FIELD_LABELS`,
    `isRuleField`), `normaliseMerchant/`, `pickRuleField/` and
    `findMatchingRule/` (Q5–Q12). Matches and fields are kept as keys, the
    labels only shown.
  - **Contract**: `Rule = { id, match, pattern, field, categoryId, builtIn,
    hits }`, `RuleDraft = { match, pattern, field, categoryId }`, `RuleUpdate =
    RuleDraft & { id }`, `RuleDelete = { id }`; one guard per request:
    `isRuleDraft`, `isRuleUpdate`, `isRuleDelete`. `hits` is 0 until 17 and 18
    (Q19).
  - Renderer data: `useStoredList(read): { status: 'loading' | 'ready' |
    'failed'; items; reRead }` (Q33). `CategoriesProvider` reads both lists
    through it; `useCategories()` keeps its state, `useRules(): { status, rules,
    updateRule, deleteRule }` is new and throws outside the provider, naming it
    (Q32).
- **Order of the reads** (A2): at mount `categories:list`, then `rules:list`,
  without waiting for the first answer. Creating or updating a **Category**
  re-reads the categories. A **Category merge**, a rule's update and a rule's
  delete re-read the rules, wait, then re-read the categories, also when the
  first read fails. A write resolves once its re-reads have settled and rejects
  only when the write rejects, then without a re-read.
- **Renderer placement**: `features/categories/` gains `RuleList/`,
  `RuleFormModal/`, `useRules/`, `api/listRules/`, `api/updateRule/` and
  `api/deleteRule/`; its `index.ts` gains RuleList only. Shared code:
  `hooks/useStoredList/`, `styles/table/`, `test-support/fakeCategories/`,
  `main/db/test-support/ruleRows/`. The **Layer rules** stay as they are.
- **Props**: RuleList none; RuleFormModal `open`, `ruleId`, `onClose` (Q22,
  Q26). There is one dialog, so no `onSuccess`.
- **Failed and pending writes**: through `useSettleWrite`, with the keys and
  titles `rules-update` "Couldn't save the rule" and `rules-delete` "Couldn't
  delete the rule" (Q29).
- **Styling**: 1:1 with `RuleList.dc.html` and `CategoriesPage.dc.html`; every
  value a **Theme** token, an existing one reused before a new one is added with
  exactly the prototype's value; copy and German number formatting verbatim, the
  singular "1 rule" apart (Q24). A prototype rule that changes nothing visible is
  left out and listed in the ticket's Notes. An attribute no one sees is added
  only where the **Accessibility check** asks for it.
- **Stories**: titled as the existing ones: `Hooks/useStoredList`,
  `Styles/table`, `Test support/fakeCategories`, `Features/useRules`,
  `Features/RuleList`, `Features/RuleFormModal`. Those in `styles/` and
  `hooks/` import nothing from the **Layers** above tokens. Every rules **Story**
  installs its data with `installFakeCategories` and `SAMPLE_RULES`. Hover is
  read from the `:hover` rule, focus driven with `userEvent.tab()`, resting
  colours read inside a `pointer-events: none` container.
- **Test layers**: domain and **Contract** in Vitest, the domain mutated (the
  **Break threshold** holds); `main/db/` against in-memory `node:sqlite`;
  `startApp`'s wiring with the fake Electron; the `api/` modules against a
  stubbed **Bridge**; **Story tests** with the **Accessibility check** for the
  hook, the styles, the helpers, the provider, the components and the page.
  **End-to-end tests**: `e2e/edit-rule.spec.ts` (phase 24) and
  `e2e/delete-rule.spec.ts` (phase 28), each RED in the phase that completes its
  flow.
- **Gate files the phases name**: none, and nothing under `.claude/` (Q38).

### What every phase holds to

- **One phase, one ticket.** Each phase writes the tests of only one piece: one
  domain module; one db module with its **Channel**; the **Migration**; one helper
  or hook; or one state group of one component (story 69; A4, P1). The ticket
  step splits a phase that still looks like more than one 100k-token step, and
  merges none.
- **RED checks** (story 70). Before the RED commit,
  `node_modules/.bin/prettier --check <files>`, `node_modules/.bin/eslint
  <files>`, `npm run typecheck` and `npm run lint:deps` run on the RED state.
  The only findings allowed are those caused by a module, export, prop, field or
  **Channel** the ticket is still to build: the import or part typecheck cannot
  find, the untyped values ESLint reports because of it, and
  `not-to-unresolvable`. Every other finding is fixed first, and the RED report
  lists the ones left. Every ticket repeats this rule; "the RED checks pass"
  below means it.
- **What to read.** Each phase ends with a **Reads** line: the existing tests and
  **Stories** it extends or updates, and one to follow. The files marked "named
  parts only" are over 1.000 lines long, so a step greps for the named parts and
  never reads the file whole (A4).
- **Assertions.** Every new assertion is shown failing without its change before
  it is kept; every prop and every style rule has a **Story** that fails without
  it. The issue-loop's agents write both the code and its tests, and every ticket
  says so.
- **Verify.** `npm run verify` ends every phase. The phases that change what a
  **User flow** runs through end with `npm run verify:full`: 2, 3, 4, 7, 10, 13,
  16, 17, 18, 24 and 28.
- **Stop and report**: a gate file, a change to `.claude/`, a prototype rule that
  seems to need styling it lacks, a failing test that looks wrong, or a
  **Verify** failure outside the phase's files.

### The order

| Group | Phases | Ends with |
| --- | --- | --- |
| Shared helpers and base styles | 1–4 | both providers and CategoryList on the shared code |
| A. Stored rules on the Categories page | 5–14 | the running app shows the rule list |
| B. Rules and categories in main | 15–18 | real rule counts; a merge that moves the rules |
| C. Editing a rule | 19–24 | "Edit a rule", end to end |
| D. Deleting a rule | 25–28 | "Delete a rule", end to end |
| E. Matching a transaction | 29–31 | one function that names the deciding **Rule** |

Until phases 24 and 28 land, RuleList's two buttons do nothing. Between phases 7
and 17 the **Database** refuses to merge away a **Category** that has rules; no
page can store a rule, so no user meets it.

---

## Shared helpers and base styles

## Phase 1: Stored list hook

**User stories**: 64, 69, 70

### What to build

`hooks/useStoredList/` gives `useStoredList(read)`: `status`, `items` and
`reRead` (Q33). It calls `read` once at mount. A read, first or later, ends in
`ready` with its items or `failed` with none; `items` is empty unless ready. A
re-read keeps the old items and status until it settles. `reRead` never rejects,
resolves once its read has settled, and keeps its identity. It is the shape the
accounts and the categories provider both hold today; neither changes yet.

### Acceptance criteria

- [ ] A RED commit adds the hook's **Stories** and fails on them; the RED checks
      pass.
- [ ] **Stories**: `loading` with no items while the first read is pending;
      `ready` with the items in order; `failed` with none; one read at mount; a
      re-read that changes the items, the old ones shown until it settles; a
      failed re-read, which resolves and empties the list; a re-read after a
      failure that ends in `ready`; `reRead` the same function after each.
- [ ] The **Story** imports nothing from the **Layers** above tokens
      (`lint:deps`).
- [ ] `npm run verify` is green.

**Reads**: `useAccounts.tsx` for the shape; follow `useDialog.stories.tsx`.

---

## Phase 2: Categories provider on the hook

**User stories**: 64, 69, 70

### What to build

`CategoriesProvider` reads its list through `useStoredList` and holds no read
state of its own. `useCategories()` keeps its state, its three write functions
and their settling. Nothing the user or a **Story** sees changes, so there is no
RED commit (P3); the four RED checks run before the one commit instead.

### Acceptance criteria

- [ ] The provider has no `loading`, `ready` or `failed` state and no read
      callback of its own.
- [ ] The **Stories** of `useCategories`, CategoryList, CategoryFormModal,
      CategoryMergeModal, CategoriesPage and the App are unchanged and green.
- [ ] Two temporary breaks in the provider, each undone and recorded in the
      ticket's Notes, fail a **Story** of `useCategories`: no re-read after a
      write, and a `reRead` that changes its identity with the list.
- [ ] Prettier, ESLint, `npm run typecheck` and `npm run lint:deps` are clean
      before the commit; `npm run verify:full` is green.

**Reads**: `useCategories.tsx`; `useCategories.stories.tsx` (`OneReadAtMount`,
`CreateWaitsForTheReRead`, `FailedReReadSetsFailed`,
`FunctionsKeptWhenTheListChanges`).

---

## Phase 3: Accounts provider on the hook

**User stories**: 64, 69, 70

### What to build

`AccountsProvider` reads its list through `useStoredList`, as phase 2 did for the
categories. `useAccounts()` keeps its state and its three write functions. There
is no RED commit (P3).

### Acceptance criteria

- [ ] The provider has no `loading`, `ready` or `failed` state and no read
      callback of its own.
- [ ] The **Stories** of `useAccounts`, AccountList, AccountFormModal,
      AccountsPage and the App are unchanged and green.
- [ ] The two temporary breaks of phase 2, made here, each fail a **Story**. If
      one does not, add the missing **Story** to `useAccounts`. The Notes record
      them.
- [ ] Prettier, ESLint, `npm run typecheck` and `npm run lint:deps` are clean
      before the commit; `npm run verify:full` is green.

**Reads**: `useAccounts.tsx`, `useAccounts.stories.tsx`; follow phase 2's change.

---

## Phase 4: Table count cell and row of buttons

**User stories**: 6 (the styles), 65, 69, 70

### What to build

`styles/table/` gains CategoryList's right-aligned count cell with tabular
figures, its row of icon buttons (at the right, 2 px apart) and its 72 px head
cell (Q34). The two **Tokens** `categoryListActionsGap` and
`categoryListActionsWidth` are renamed after the table. CategoryList uses the
three and drops its own; its muted rule count cell extends the shared count cell.

### Acceptance criteria

- [ ] A RED commit adds the **Stories** of the three styles and fails on them; the
      RED checks pass.
- [ ] **Stories**: the count cell's figures and the position of its text; the row
      of buttons at the right edge of its cell, 2 px apart; the head cell's
      72 px. Positions are measured, never a computed keyword read.
- [ ] CategoryList has no copy of the three, and no **Token** keeps the old name;
      its **Stories** are unchanged and green.
- [ ] Every style rule has a **Story** that fails without it; the **Story**
      imports nothing from the **Layers** above tokens.
- [ ] `npm run verify:full` is green.

**Reads**: `CategoryList.styles.ts`; extends and follows `table.stories.tsx`.

---

## Slice A: stored rules on the Categories page

## Phase 5: Rule matches

**User stories**: 2 (the domain), 69, 70

### What to build

`packages/domain/src/rules/` exists. `rules/ruleMatches/` gives `RULE_MATCHES`
(`exact`, `contains`), `RuleMatch`, `RULE_MATCH_LABELS` ("Exact", "Contains") and
`isRuleMatch` (Q5).

### Acceptance criteria

- [ ] A RED commit adds the domain tests and fails on them; the RED checks pass.
- [ ] Tests: the order; each label exactly; `isRuleMatch` for each match, and
      against an unknown word, a wrong case, `undefined` and a non-string.
- [ ] The **Mutation score** stays at or above the **Break threshold**.
- [ ] `npm run verify` is green.

**Reads**: follow `categoryKinds.test.ts`.

---

## Phase 6: Rule fields

**User stories**: 4 (the domain), 69, 70

### What to build

`rules/ruleFields/` gives `RULE_FIELDS` (`merchant`, `paypalPurpose`,
`klarnaPurpose`, `merchantAndPurpose`), `RuleField`, `RULE_FIELD_LABELS`
("Merchant", "Purpose · PayPal", "Purpose · Klarna", "Merchant + purpose") and
`isRuleField` (Q6).

### Acceptance criteria

- [ ] A RED commit adds the domain tests and fails on them; the RED checks pass.
- [ ] Tests: the order; each label exactly; `isRuleField` for each field, and
      against a label, a wrong case, `undefined` and a non-string.
- [ ] The **Mutation score** stays at or above the **Break threshold**.
- [ ] `npm run verify` is green.

**Reads**: follow `ruleMatches.test.ts` of phase 5.

---

## Phase 7: The rules table

**User stories**: 11 (no invented rule), 61, 62 (the **Database**), 69, 70

### What to build

**Migration** 4 creates the empty rules table (Q14), so a new **Database** and an
existing one both hold it and keep everything else. The **Database** itself
refuses a rule on an unknown **Category** and the delete of a **Category** that
still has rules. The db tests get their row helper,
`main/db/test-support/ruleRows/`: literal invented rows, one of them built in,
functions that store them, and one that reads every row as stored.

### Acceptance criteria

- [ ] A RED commit adds the **Migration** tests and the row helper, and fails on
      the tests; the RED checks pass.
- [ ] Tests: the list of versions and names; a new **Database** at version 4 with
      the table, its columns and its foreign key, and no row; each older version
      migrating to 4; a version-3 **Database** keeping its accounts, corrections,
      categories and settings.
- [ ] A row with an unknown `category_id`, and the delete of a category a row
      references, each fail.
- [ ] `npm run verify:full` is green.

**Reads**: extends `migrations.test.ts`, whose version-3 expectation becomes
version 4; the row helper follows `categoryRows.ts`.

---

## Phase 8: List in main

**User stories**: 9, 63, 69, 70

### What to build

The stored rules can be read over IPC. The **Contract** gains `Rule` and
`rules:list`. `listRules` returns every **Rule**, newest first, with `hits` 0, and
throws on a row whose match or field is not one of the domain's, as
`listCategories` does on a malformed row (Q15, Q19). `startApp` registers the
handler.

### Acceptance criteria

- [ ] A RED commit adds the unit tests and fails on them; the RED checks pass.
- [ ] The **Channel** list holds `rules:list`.
- [ ] `listRules`: none for a new **Database**; several, newest first; each of the
      four values; `builtIn` true for the built-in row alone; `hits` 0; an unknown
      match and an unknown field each throw.
- [ ] `startApp` answers `rules:list` from the **Database** it opened.
- [ ] `npm run verify` is green.

**Reads**: extends the **Channel** list test in `channels.test.ts` and the
handler-order tests in `startApp.test.ts` (both named parts only); follow
`listCategories.test.ts` and `startApp.test.ts`'s `categories:list`.

---

## Phase 9: Rules in the fake categories

**User stories**: 43 (the helper), 69, 70

### What to build

`installFakeCategories` takes an option `rules`, none by default, and answers
`rules:list` with a copy, in the order given (Q35). A `categories:merge` also
gives the category's rules to the **Replacement category**. The `ruleCount`s stay
the ones the **Story** gives (A3). The helper exports `SAMPLE_RULES`, store.js's
13 with their hits, the **Built-in rule** first.

### Acceptance criteria

- [ ] A RED commit adds the helper's **Stories** and fails on them; the RED checks
      pass.
- [ ] **Stories**: `rules:list` empty without the option; the samples in order, as
      a copy; a pending and a failing one; after a merge the rules naming the
      replacement, a merge with an unknown id moving none.
- [ ] `SAMPLE_RULES` holds the 13 with store.js's ids, patterns, hits, categories,
      matches and fields as keys, `u0` alone built in; counted per category they
      give the `ruleCount`s of `SAMPLE_CATEGORIES`.
- [ ] The helper's existing **Stories** and every **Story** that uses it are
      unchanged and green.
- [ ] `npm run verify` is green.

**Reads**: extends and follows `fakeCategories.stories.tsx`.

---

## Phase 10: Rules in the provider

**User stories**: 14, 69, 70

### What to build

`api/listRules/` calls `rules:list`. `CategoriesProvider` reads the rules beside
the categories, each through `useStoredList`; the two statuses are independent.
`features/categories/useRules/` gives `useRules()`, which so far returns `status`
and `rules` (Q32, A2). `useCategories()` keeps its state.

### Acceptance criteria

- [ ] A RED commit adds the `api/listRules` unit test, the `useRules` unit test
      and **Stories**, and the changed requests below, and fails on them; the RED
      checks pass.
- [ ] `listRules` returns the **Bridge**'s promise for `rules:list`;
      `useRules()` outside the provider throws an error naming
      `CategoriesProvider`.
- [ ] `useRules` **Stories**: `loading` while `rules:list` is pending; `ready` with
      the rules in order; `failed` when it rejects; the rules ready while the
      categories load or have failed, and the reverse; one `categories:list`, then
      one `rules:list` at mount, the second sent while the first is pending.
- [ ] The **Stories** that pin the exact requests get `rules:list` after the first
      `categories:list`, and change in nothing else: in `useCategories` those that
      compare `bridge.requests` as a whole, in CategoryFormModal
      `expectClosedOnce` and `RenameSave`, in CategoryMergeModal
      `expectClosedOnce` and `Merge`.
- [ ] `npm run verify:full` is green.

**Reads**: updates the parts just named (CategoryFormModal's: named parts only);
follow `listCategories.test.ts` in `api/`, `useCategories.test.tsx` and
`useCategories.stories.tsx` (`Loading`, `Ready`, `Failed`, `OneReadAtMount`).

---

## Phase 11: RuleList, the table

**User stories**: 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 38, 39, 69, 70

### What to build

RuleList shows the card of `RuleList.dc.html` without its search row (Q22): Card,
padding `lg`, kicker "Rules", the title from `describeCount` with " · one list";
the muted 13 px line on the matching; and the table on the base styles, one row
per rule in list order. A row has the match Tag (accent or outline), the pattern
as stored with tabular figures and, on the **Built-in rule**, the outline Tag
"Built-in" 6 px after it; the field muted; the category's Swatch and name 8 px
apart; the hits muted through `formatCount`; and the two ghost sm icon Buttons
"Edit rule" and "Delete rule", the second disabled on the **Built-in rule** and
titled "Built-in cash rule, cannot be deleted". A category the list does not hold
reads "None" with a transparent swatch. The buttons do nothing yet. The two read
states join in phase 12; until then RuleList shows whatever rules the hook holds,
whatever the status.

### Acceptance criteria

- [ ] A RED commit adds the **Stories** and fails on them; the RED checks pass.
- [ ] **Stories**: the 13 samples in order, "13 rules · one list", with every
      text, tag tone and swatch colour; one rule, "1 rule · one list"; none, "0
      rules · one list" above the head alone; hits of 1.234; the built-in row; a
      rule whose category the list does not hold.
- [ ] The 90 px Match column, the gaps, a long pattern wrapping its Tag below, the
      hits' right edge and the row of buttons are checked by position; the row's
      tint by its `:hover` rule.
- [ ] RuleList takes no props; every value comes from the **Theme**; every style
      rule has a **Story** that fails without it.
- [ ] `npm run verify` is green.

**Reads**: `CategoryList.tsx`; follow `CategoryList.stories.tsx`'s
`SeventeenCategories`, `Columns` and `BuiltInCategory` (named parts only).

---

## Phase 12: RuleList, loading and failed

**User stories**: 12, 13, 14, 69, 70

### What to build

RuleList needs both lists (Q25). When either read has failed it shows only the
inline error Snackbar "Couldn't load your rules", without the card; else, while
either is loading, nothing.

### Acceptance criteria

- [ ] A RED commit adds the **Stories** and fails on them; the RED checks pass.
- [ ] **Stories**: nothing while the rules load, and nothing while the categories
      load, the other ready each time; the Snackbar alone when the rules fail, when
      the categories fail, and when one fails while the other loads.
- [ ] CategoryList beside it shows its table when only the rules fail.
- [ ] `npm run verify` is green.

**Reads**: extends `RuleList.stories.tsx`; follow `CategoryList.stories.tsx`'s
`Loading` and `FailedRead` (named parts only).

---

## Phase 13: The two columns of the Categories page

**User stories**: 1, 15, 45, 69, 70

### What to build

The thinnest path from the **Database** to the screen. `features/categories`
exports RuleList; CategoriesPage shows CategoryList and RuleList in a grid of
columns at least 520 px wide that share the width and wrap, gap `--space-6`,
aligned at the top (Q30). A fresh app shows "0 rules · one list" above an empty
table.

### Acceptance criteria

- [ ] A RED commit changes the **Stories** of CategoriesPage and the App and fails
      on them; the RED checks pass.
- [ ] CategoriesPage **Stories**: a wide window with two columns of equal width,
      both cards starting at the same height and keeping their own; a narrow one
      with RuleList below CategoryList, both at full width; still no props.
- [ ] A renamed and recoloured **Category** shows its new name and colour in its
      rules' rows without a new `rules:list`.
- [ ] The App's **Fake bridge** answers `rules:list`; `CategoriesPageShowsList`
      reads the categories from their own table, finds the rules beside it, and
      sees one `rules:list` at mount and none on navigation. Every other App
      **Story** is unchanged.
- [ ] The prototype rules that change nothing visible (`min-width: 0` and the inner
      grids, if so) are left out and listed in the ticket's Notes.
- [ ] `npm run verify:full` is green.

**Reads**: extends `CategoriesPage.stories.tsx`; `App.stories.tsx`'s
`answerSamplesAnd` and `CategoriesPageShowsList` (named parts only); follow
`GridColumns` of `AccountList.stories.tsx` for the columns (named parts only).

---

## Phase 14: Search and filter

**User stories**: 16, 17, 18, 19, 20, 21, 22, 69, 70

### What to build

RuleList's wrapping row above the line, gap `--space-3`: the sm search Input
(`search`, "Search pattern or category"), growing from at least 200 px, and the sm
Segmented "All", "Exact", "Contains" (Q22, Q23). The trimmed query, in any case, is
looked for in the pattern as stored and in the category's name; the filter also
applies; the title goes on counting all rules. With a query and no row, the muted
14 px line "No rules match “…”." stands below the table's head, with the query as
typed.

### Acceptance criteria

- [ ] A RED commit adds the **Stories** and fails on them; the RED checks pass.
- [ ] **Stories**: a query found in a pattern; one found in a category's name; in
      another case and with spaces around it; "Exact" and "Contains" alone; both
      together; no match, with the query as typed; a filter without a row and
      without a query, the head alone; the title unchanged in each; "None" not
      found.
- [ ] The row's gap, the Input's growth, its least width and the wrap in a narrow
      card are checked by position; every style rule has a **Story** that fails
      without it.
- [ ] `npm run verify` is green.

**Reads**: extends `RuleList.stories.tsx`; its phase 11 sample-rows **Story** is
the one to follow.

---

## Slice B: rules and categories in main

## Phase 15: Create in main

**User stories**: 34, 60 (storing), 62, 68, 69, 70

### What to build

The **Contract** gains `RuleDraft`, `isRuleDraft` and `rules:create`. `createRule`
narrows the request and stores it under a `crypto.randomUUID()` id, not built in
(Q16–Q18). A category that does not exist makes it throw and store nothing. Two
equal rules are allowed. `startApp` registers the handler. No renderer code calls
it.

### Acceptance criteria

- [ ] A RED commit adds the unit tests and fails on them; the RED checks pass.
- [ ] Guard tests: a valid draft passes; an unknown match, an unknown field, an
      empty and an untrimmed pattern, a non-string pattern or `categoryId` and a
      missing key each fail. The **Channel** list holds `rules:create`.
- [ ] `createRule`: the row stored as sent, capitals kept, `listRules` returning it
      first; two equal drafts under two ids; a refused request and an unknown
      category each writing nothing.
- [ ] `startApp` answers `rules:create` on the **Database** it opened, and a
      refused one rejects.
- [ ] `npm run verify` is green.

**Reads**: extends `channels.test.ts` (the **Channel** list and `isCategoryDraft`)
and `startApp.test.ts` (the handler order and `categories:create`), both named
parts only; follow `createCategory.test.ts`.

---

## Phase 16: Rule counts

**User stories**: 42, 46 (main), 69, 70

### What to build

`listCategories` counts each **Category**'s stored rules (Q20), so CategoryList's
*Rules* column is the real number. `transactionCount` stays 0.

### Acceptance criteria

- [ ] A RED commit adds the unit tests and fails on them; the RED checks pass.
- [ ] `listCategories`: a category with several rules, one with one and one with
      none; the **Built-in rule** counted; the counts right again after a rule
      moved to another category; the order and every other value unchanged.
- [ ] `npm run verify:full` is green.

**Reads**: extends and follows `listCategories.test.ts`.

---

## Phase 17: A merge moves the rules

**User stories**: 43, 62, 69, 70

### What to build

`mergeCategory` gives the category's rules, a **Built-in rule** included, to the
**Replacement category** before it deletes, in the same transaction (Q20). Its
refusals stay as they are.

### Acceptance criteria

- [ ] A RED commit adds the unit tests and fails on them; the RED checks pass.
- [ ] `mergeCategory`: several rules moved, their ids, values and order kept, the
      replacement's own rules and every other category's untouched; a **Built-in
      rule** moved; a merge of the **Built-in category**, one that fails the guard
      and one with an unknown id on either side moving none.
- [ ] `npm run verify:full` is green.

**Reads**: extends and follows `mergeCategory.test.ts`.

---

## Phase 18: The provider after a merge

**User stories**: 44, 69, 70

### What to build

After a **Category merge** the provider re-reads the rules, waits, then re-reads
the categories, so that every rule's category is in the list at every moment (Q32,
A2). `mergeCategory` resolves once both have settled. A failed re-read of the rules
leaves only the rules `failed`.

### Acceptance criteria

- [ ] A RED commit adds and changes the **Stories** and fails on them; the RED
      checks pass.
- [ ] **Stories**: after a merge `rules:list`, then `categories:list` only once the
      first has settled; the rules naming the replacement; `mergeCategory` pending
      until both have settled; a failed `rules:list` still followed by
      `categories:list`, the rules `failed`, the categories `ready`; a rejected
      merge re-reading neither.
- [ ] The **Stories** that pin a merge's exact requests get the second
      `rules:list`, and change in nothing else: in `useCategories`
      `MergeWaitsForTheReRead` and `FailedReReadAfterMergeSetsFailed`, in
      CategoryMergeModal `Merge`, and any other that then fails for it.
- [ ] Creating and updating a category still re-read the categories alone.
- [ ] `npm run verify:full` is green.

**Reads**: extends `useCategories.stories.tsx`'s merge **Stories**, the ones to
follow; updates `Merge` of `CategoryMergeModal.stories.tsx`.

---

## Slice C: editing a rule

## Phase 19: Update in main

**User stories**: 25, 40 (main), 60 (editing), 62, 69, 70

### What to build

The **Contract** gains `RuleUpdate`, `isRuleUpdate` and `rules:update`.
`updateRule` narrows the request and stores the four values, of the **Built-in
rule** too, never whether it is built in (Q18). An id that names no rule and a
category that does not exist each throw and store nothing. `startApp` registers
the handler.

### Acceptance criteria

- [ ] A RED commit adds the unit tests and fails on them; the RED checks pass.
- [ ] Guard tests: a valid update passes; a missing and a non-string id fail; so
      does each failure of the draft. The **Channel** list holds `rules:update`.
- [ ] `updateRule`: the four values stored, the id, `built_in`, the order and the
      other rows kept; the **Built-in rule** edited and still built in; two equal
      rules allowed; an unknown id, an unknown category and a refused request each
      throwing and writing nothing.
- [ ] `startApp` answers `rules:update` on the **Database** it opened, and a
      refused one rejects.
- [ ] `npm run verify` is green.

**Reads**: extends `channels.test.ts` (the **Channel** list and
`isCategoryUpdate`) and `startApp.test.ts` (the handler order and
`categories:update`), both named parts only; follow `updateCategory.test.ts`.

---

## Phase 20: The fake answers an update

**User stories**: 46 (the helper), 69, 70

### What to build

`installFakeCategories` answers `rules:update` by replacing the rule's four values
in its place, and moves one from the old category's `ruleCount` to the new one's
(Q35, A3). An unknown id and an unknown category reject, as in main.

### Acceptance criteria

- [ ] A RED commit adds the helper's **Stories** and fails on them; the RED checks
      pass.
- [ ] **Stories**: the next `rules:list` with the four values in the rule's place,
      its hits and `builtIn` kept; the two counts in the next `categories:list`
      after a change of category, and no count changed without one; the two
      rejections changing nothing.
- [ ] `npm run verify` is green.

**Reads**: extends `fakeCategories.stories.tsx`; `UpdatesACategoryInItsPlace`
and `RefusesAnUpdateOfAnUnknownId` are the ones to follow.

---

## Phase 21: `updateRule` in the provider

**User stories**: 46, 69, 70

### What to build

`api/updateRule/` calls `rules:update`; `useRules()` gains `updateRule`, which
stores the change and then re-reads both lists as a merge does (phase 18), so the
rule and both counts are right at once.

### Acceptance criteria

- [ ] A RED commit adds the `api/updateRule` unit test and the `useRules`
      **Stories** and fails on them; the RED checks pass.
- [ ] `updateRule` in `api/` sends one request and returns the **Bridge**'s
      promise.
- [ ] **Stories**: the write, then `rules:list`, then `categories:list`; the
      changed rule and both categories' counts; the promise pending until both
      re-reads have settled; a rejected write rejecting without a re-read;
      `updateRule` the same function after the lists change.
- [ ] `npm run verify` is green.

**Reads**: extends `useRules.stories.tsx`; follow the merge **Stories** of
`useCategories.stories.tsx` and `updateCategory.test.ts` in `api/`.

---

## Phase 22: RuleFormModal, the form

**User stories**: 23, 24, 26, 27, 28, 32, 33, 40, 69, 70

### What to build

RuleFormModal, 1:1 with the modal of `RuleList.dc.html` (Q26, Q28): titled "Edit
rule", subtitle "Applies to future imports; past transactions keep their
category.", default width; Match type (Segmented **md**) with the hint "A merchant
you approved once." or "A keyword anywhere in the field, e.g. AMAZON.", following
the choice; Pattern (Input); Field and Category (Selects, every category with its
colour) in two equal columns, gap `--space-3`; "Cancel" and the primary "Save rule"
with `check`. Field offers the prototype's three, and "Merchant + purpose" as a
fourth only for a rule that has it. Each opening starts from the stored values; an
id that names no rule renders nothing. "Save rule" does nothing yet.

### Acceptance criteria

- [ ] A RED commit adds the **Stories** and fails on them; the RED checks pass.
- [ ] **Stories**: a sample rule's four values filled in, every text in order; each
      hint after its choice; the three fields, and the four of the **Built-in
      rule** with "Merchant + purpose" selected; every category in list order, the
      chosen one's colour shown; *Cancel*, the close button, Esc and the backdrop
      each closing once without a request; a second opening, and another `ruleId`,
      from the stored values; an unknown and an empty id, and `open` false,
      rendering nothing.
- [ ] The two equal columns, their gap and the Segmented's own width are checked by
      position; every prop and style rule has a **Story** that fails without it.
- [ ] `npm run verify` is green.

**Reads**: `CategoryFormModal.tsx`; follow `CategoryFormModal.stories.tsx`'s
`Rename`, `Layout`, `Cancel`, `UnknownCategory` and
`SwitchingCategoryStartsAfresh` (named parts only).

---

## Phase 23: RuleFormModal, the save

**User stories**: 25, 29, 30, 31 (the form), 34, 40, 55, 56, 57, 59, 69, 70

### What to build

*Save rule* is disabled while the trimmed pattern is empty (Q27). It sends the id
and the four values, the pattern trimmed but otherwise as typed, through
`useSettleWrite` and `updateRule`, and closes once stored. A rejected write keeps
the form as entered and shows "Couldn't save the rule" (Q29).

### Acceptance criteria

- [ ] A RED commit adds the **Stories** and fails on them; the RED checks pass.
- [ ] **Stories**: *Save rule* disabled for "" and for spaces, enabled for a text;
      the exact request in one `rules:update` with each value changed, a pattern in
      capitals kept and its outer spaces dropped, then `onClose` once; the
      **Built-in rule** saved unchanged keeping its field; a pattern equal to
      another rule's accepted.
- [ ] A rejected write keeps the form and shows the error with a close button
      only; the retry that succeeds removes it and leaves other snackbars; a second
      press while pending records no second request.
- [ ] `npm run verify` is green.

**Reads**: extends `RuleFormModal.stories.tsx`; follow
`CategoryFormModal.stories.tsx`'s `RenameSave`, `RejectedRenameSave`,
`RenameSaveAfterRejectedSave` and `RenameSecondPressWhilePending` (named parts
only).

---

## Phase 24: Edit a rule from the list

**User stories**: 23, 31, 32, 46, 60, 69, 70

### What to build

A row's *Edit rule* opens RuleFormModal for that rule through `useDialog`; *Save
rule* closes it and the row changes in its place. The **User flow** "Edit a rule"
runs against the built app. No page creates a rule, so a shared helper in
`e2e/test-support/` stores one on Cash through the **Bridge** with `rules:create`
and relaunches the app, which then reads it at start (Q31).

### Acceptance criteria

- [ ] A RED commit adds the RuleList **Stories** and `e2e/edit-rule.spec.ts` with
      its helper, and fails on them; the RED checks pass.
- [ ] RuleList **Stories**: *Edit rule* on a row, and on the built-in one, opens the
      form filled with that rule; *Save rule* changes the row in its place, keeps
      the title and closes the form; a change of category changes both counts in
      CategoryList beside it; *Cancel* leaves the table unchanged; a save that
      finishes after another rule's form was opened leaves that form open.
- [ ] End-to-end test for editing a rule in `e2e/`: *Edit rule*, a new pattern,
      *Save rule*; the row has it, also after `relaunch()`.
- [ ] `npm run verify:full` is green.

**Reads**: extends `RuleList.stories.tsx`; follow `CategoryList.stories.tsx`'s
`OpeningRename`, `RenamingACategory`, `LateRenameKeepsTheNextRename` and
`holdWritesOn` (named parts only),
`rename-category.spec.ts` and `openCategories.ts`.

---

## Slice D: deleting a rule

## Phase 25: Delete in main

**User stories**: 41, 60 (deleting), 69, 70

### What to build

The **Contract** gains `RuleDelete`, `isRuleDelete` and `rules:delete`.
`deleteRule` narrows the request and deletes the rule; it throws for the
**Built-in rule**; an unknown id changes nothing and succeeds (Q18). `startApp`
registers the handler.

### Acceptance criteria

- [ ] A RED commit adds the unit tests and fails on them; the RED checks pass.
- [ ] Guard tests: exactly one string id passes; a missing or non-string id and an
      extra key each fail. The **Channel** list holds `rules:delete`.
- [ ] `deleteRule`: the rule gone, the others kept in order; the **Built-in rule**
      refused; an unknown id succeeding; a refused request writing nothing.
- [ ] `startApp` answers `rules:delete` on the **Database** it opened, and a
      refused one rejects.
- [ ] `npm run verify` is green.

**Reads**: extends `channels.test.ts` (the **Channel** list and
`isAccountDelete`) and `startApp.test.ts` (the handler order and
`accounts:delete`), both named parts only; follow `deleteAccount.test.ts`.

---

## Phase 26: The fake answers a delete

**User stories**: 37 (the helper), 69, 70

### What to build

`installFakeCategories` answers `rules:delete` by removing the rule and taking one
off its category's `ruleCount` (Q35, A3). The **Built-in rule** rejects and an
unknown id succeeds without a change, as in main.

### Acceptance criteria

- [ ] A RED commit adds the helper's **Stories** and fails on them; the RED checks
      pass.
- [ ] **Stories**: the next `rules:list` without the rule, the others in order; the
      count in the next `categories:list`; the rejection and the unknown id
      changing nothing.
- [ ] `npm run verify` is green.

**Reads**: extends `fakeCategories.stories.tsx`; phase 20's **Stories** are the
ones to follow.

---

## Phase 27: `deleteRule` in the provider

**User stories**: 37, 69, 70

### What to build

`api/deleteRule/` calls `rules:delete`; `useRules()` gains `deleteRule`, which
deletes the rule with an id and then re-reads both lists as `updateRule` does.

### Acceptance criteria

- [ ] A RED commit adds the `api/deleteRule` unit test and the `useRules`
      **Stories** and fails on them; the RED checks pass.
- [ ] `deleteRule` in `api/` sends one request with the id alone and returns the
      **Bridge**'s promise.
- [ ] **Stories**: the write, then `rules:list`, then `categories:list`; the rule
      gone and its category's count one less; a rejected write rejecting without a
      re-read, the rule kept; `deleteRule` the same function after the lists
      change.
- [ ] `npm run verify` is green.

**Reads**: extends `useRules.stories.tsx`; phase 21's **Stories** and
`deleteAccount.test.ts` in the accounts' `api/` are the ones to follow.

---

## Phase 28: Delete a rule from the list

**User stories**: 35, 36, 37, 56, 57, 58, 59, 60, 69, 70

### What to build

A row's *Delete rule* deletes the rule at once, without a question (Q29). Each row
settles its own delete through `useSettleWrite`, so a pending one blocks only
itself. A rejected delete keeps the row and shows "Couldn't delete the rule". The
**User flow** "Delete a rule" runs against the built app.

### Acceptance criteria

- [ ] A RED commit adds the RuleList **Stories** and `e2e/delete-rule.spec.ts`, and
      fails on them; the RED checks pass.
- [ ] RuleList **Stories**: *Delete rule* removes the row, counts one less in the
      title and in CategoryList beside it, and asks nothing; a press on the
      built-in row's button sends nothing; a second press while pending sends no
      second request; a second rule deleted while the first is pending, both gone
      once it settles; a rejected delete keeps the row and shows the error; the
      retry that succeeds removes it.
- [ ] End-to-end test for deleting a rule in `e2e/`: *Delete rule*; the row is gone,
      also after `relaunch()`.
- [ ] `npm run verify:full` is green, the account, category and rule flows
      included.

**Reads**: extends `RuleList.stories.tsx`; follow `CategoryMergeModal.stories.tsx`'s
`RejectedMerge`, `MergeAfterRejectedMerge` and `SecondPressWhilePending`, and
`edit-rule.spec.ts` with its helper.

---

## Slice E: matching a transaction

Nothing in the app calls these three yet: 18 and 20 do (Q13). Their tests and the
**Mutation run** prove them.

## Phase 29: Normalised merchant

**User stories**: 47, 48 (capitals), 49, 53 (nothing left), 69, 70

### What to build

`rules/normaliseMerchant/` gives `normaliseMerchant(text)` (Q7, Q8): lower case;
without digits; then without the legal suffixes `gmbh`, `ag`, `s.a.r.l.`, `se`,
`e.k.`, `kg`, `inc` and `pbc` as whole words, a word being letters and digits of
any alphabet; runs of spaces as one and none at the ends. It takes a **Purpose** or
a **Pattern** too. It departs from store.js in the three places Q8 names.

### Acceptance criteria

- [ ] A RED commit adds the domain tests and fails on them; the RED checks pass.
- [ ] Tests: "REWE Markt GmbH" and "rewe markt 4471" as "rewe markt"; each of the
      eight suffixes; one inside a word kept ("Agentur", "Sekt"); "AMAZON EU
      S.A.R.L." as "amazon eu"; "Käse Müller" as "käse müller"; "Bahn AG24" as
      "bahn"; runs and ends of spaces; "4471" and "" as ""; normalising twice equal
      to once for each.
- [ ] Every merchant and purpose of store.js gives store.js's result, "AMAZON EU
      S.A.R.L." apart.
- [ ] The **Mutation score** stays at or above the **Break threshold**.
- [ ] `npm run verify` is green.

**Reads**: `store.js`'s `normalise`; follow `parseEuros.test.ts`.

---

## Phase 30: The rule field of a transaction

**User stories**: 50 (the field), 67, 69, 70

### What to build

`rules/pickRuleField/` gives `pickRuleField(merchant)`: `paypalPurpose` when the
merchant contains "paypal", else `klarnaPurpose` when it contains "klarna", in any
case, else `merchant`; never `merchantAndPurpose` (Q9).

### Acceptance criteria

- [ ] A RED commit adds the domain tests and fails on them; the RED checks pass.
- [ ] Tests: PayPal and Klarna each in several cases and inside a longer name;
      neither; both in one name; an empty merchant.
- [ ] The **Mutation score** stays at or above the **Break threshold**.
- [ ] `npm run verify` is green.

**Reads**: `UncategorisedList.dc.html`'s `via`; follow `ruleFields.test.ts` of
phase 6.

---

## Phase 31: The deciding rule

**User stories**: 47, 48, 50, 51, 52, 53, 54, 66, 69, 70

### What to build

`rules/findMatchingRule/` gives `findMatchingRule(rules, { merchant, purpose })`,
the one deciding **Rule** or `undefined` (Q10–Q12, A1). A `merchantAndPurpose` rule
reads the merchant and the purpose of every transaction, joined by a space and
normalised as one text; any other rule applies only when its field is the
transaction's, and reads the normalised merchant or purpose. The normalised pattern
must equal the text (`exact`) or be contained in it (`contains`); an empty one
matches nothing. Exact before contains, then list order, so the newest.

### Acceptance criteria

- [ ] A RED commit adds the domain tests and fails on them; the RED checks pass.
- [ ] Tests: equal and contained for each field; a `merchant` rule never matching a
      PayPal or Klarna transaction, and a purpose rule only its own provider's; a
      pattern in capitals and one with a suffix; a pattern of digits matching
      nothing; an empty purpose; an exact rule over a newer contains one; the first
      of two equals; no match; no rules.
- [ ] Each row of store.js's `importSample` gets its `suggestion` from store.js's 13
      rules, the cash withdrawal left out (18).
- [ ] The **Mutation score** stays at or above the **Break threshold**.
- [ ] `npm run verify` is green.

**Reads**: `store.js`'s `importSample`; follow `chooseColour.test.ts`.

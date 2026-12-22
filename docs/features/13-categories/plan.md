# Plan: 13 categories

> Source PRD: `prd.md`. Decisions: `design-log.md` (Q1–Q37, A1–A2,
> P1–P2). Terms in bold are defined in `docs/ubiquitous-language.md`.

## Architectural decisions

Durable decisions that apply across all phases:

- **Routes**: unchanged. The Categories **Page** exists since 08; it takes no
  props and keeps its title and subtitle (Q27).
- **IPC channels**: `categories:list` (`{ request: undefined; response:
  Category[] }`), `categories:create` (`{ request: CategoryDraft; response:
  undefined }`), `categories:update` (`{ request: CategoryUpdate; response:
  undefined }`), `categories:merge` (`{ request: CategoryMerge; response:
  undefined }`). There is no delete **Channel**. Each joins `ChannelMap`, the
  runtime **Channel** list, `startApp`'s handler map and the fake categories
  helper in the phase that adds it in main, before the component that calls
  it (Q14, Q35). Main narrows every write request with its **Contract** guard
  before writing and throws, writing nothing, when it fails; an unknown id
  changes nothing and succeeds (Q16).
- **Schema**: `MIGRATIONS` gains version 3, `create the categories table`,
  exactly Q13: `categories (id TEXT PRIMARY KEY, name TEXT NOT NULL, colour
  INTEGER NOT NULL, kind TEXT NOT NULL, built_in INTEGER NOT NULL)` and the
  row `('cash', 'Cash', 10, 'variable', 1)`, as literals. No unique
  constraint. The list is ordered by `rowid`; values are checked in code,
  never by SQLite. A **Migration** is never edited once committed.
- **Key models**:
  - Domain, `packages/domain/src/categories/` (new folder, Q5):
    `categoryKinds/` (`CATEGORY_KINDS = ['variable', 'fixed', 'income']`,
    `CategoryKind`, `CATEGORY_KIND_LABELS`, `isCategoryKind`),
    `categoryColours/` (`CategoryColour`, the union of 1 to 40,
    `CATEGORY_COLOURS`, `isCategoryColour`, `COLOURS_BY_HUE`) and
    `chooseColour/` (`findColourOwner`, `areAllColoursTaken`,
    `pickNewColour`). A **Category colour** is a number everywhere; its value
    is the **Token** `theme.color.category[colour]`, read only in the
    renderer (Q7).
  - **Contract**: `Category = { id, name, colour: CategoryColour, kind:
    CategoryKind, builtIn: boolean, transactionCount: number, ruleCount:
    number }`, `CategoryDraft = { name, colour, kind }`, `CategoryUpdate = {
    id, name, colour }`, `CategoryMerge = { id, replacementId }`; one guard
    per request: `isCategoryDraft`, `isCategoryUpdate`, `isCategoryMerge`.
    Both counts are 0 until 14 and 15 (Q15).
  - Renderer data: `CategoriesProvider` and `useCategories(): { status:
    'loading' | 'ready' | 'failed'; categories: Category[]; createCategory;
    updateCategory; mergeCategory }`, the contract of `useAccounts`: one read
    at mount, a re-read after each write; a write resolves once both have
    settled and rejects only when the write rejects; a failed read or re-read
    is `failed`. `useCategories()` outside its provider throws, naming it.
- **Renderer placement**: `features/categories/` holds `CategoryList/`,
  `ColourPicker/`, `CategoryFormModal/`, `CategoryMergeModal/` (each
  `Name.tsx`, `Name.styles.ts`, `Name.stories.tsx`), `useCategories/`,
  `api/listCategories/`, `api/createCategory/`, `api/updateCategory/`,
  `api/mergeCategory/` and one `index.ts`, which exports `CategoriesProvider`
  and CategoryList only. Shared code: `styles/table/`,
  `hooks/useSettleWrite/`, `utils/formatCount/` and `utils/describeCount/`
  (both in `utils/index.ts`), `test-support/fakeCategories/`. The **Layer
  rules** stay as they are.
- **Props**: CategoryList none (SPEC §3); ColourPicker `value`, `categories`,
  `exceptId?`, `onChange(colour)`; CategoryFormModal `open`, `categoryId?`
  (`''` is absent), `onClose`; CategoryMergeModal `open`, `categoryId`,
  `onClose` (Q19, Q22, Q23, Q25).
- **Failed and pending writes**: both modals send through `useSettleWrite`
  with the keys and titles of Q26: `categories-create` "Couldn't create the
  category", `categories-update` "Couldn't save the changes",
  `categories-merge` "Couldn't delete the category".
- **Styling**: 1:1 with `CategoryList.dc.html`, `CategoriesPage.dc.html` and
  the `.table` rules of Industry's `styles.css` with `dashcash-dark.css` over
  them; every value a **Theme** token, an existing one reused before a new
  one is added with exactly the prototype's value; copy and German number
  formatting verbatim, the two singulars of Q21 apart. Every prototype class
  state (hover, focus-visible) is built and has a **Story**; a rule that
  changes nothing visible is left out and listed in the ticket's Notes. An
  attribute no one sees is added only where the **Accessibility check** asks
  for it (Q28).
- **Stories**: titled as the existing ones: `Styles/table`,
  `Hooks/useSettleWrite`, `Features/CategoryList`, `Features/ColourPicker`,
  `Features/CategoryFormModal`, `Features/CategoryMergeModal`,
  `Features/useCategories`, `Test support/fakeCategories`. The **Stories** in
  `styles/` and `hooks/` import nothing from the **Layers** above tokens, so
  the ones of the hook read the snackbars from `useSnackbars()`, not from
  SnackbarHost. Every categories **Story** installs its data with
  `installFakeCategories` and composes its providers in its own story file.
  Hover is read from the `:hover` rule (`readHoveredStyle`), focus driven
  with `userEvent.tab()`, resting colours read inside a `pointer-events:
  none` container.
- **Test layers**:
  - Domain (Vitest, mutated; the **Break threshold** of 83 holds): every
    store.js rule translated.
  - Vitest: the **Contract** guards and **Channel** list; **Migration** 3 and
    the four `main/db/` modules against in-memory `node:sqlite`; `startApp`'s
    wiring with the fake Electron; the four `api/` modules against a stubbed
    **Bridge**; `formatCount`, `describeCount`; `useCategories` and
    `useSettleWrite` outside their providers.
  - **Story tests** with the **Accessibility check** for the helpers, the
    table base styles, the hook, the provider, the four components,
    CategoriesPage and the App.
  - **End-to-end tests**: `e2e/create-category.spec.ts` (phase 16),
    `e2e/rename-category.spec.ts` (phase 19), `e2e/merge-category.spec.ts`
    (phase 22), each RED in the phase that completes its flow.
- **Every phase: the RED checks** (story 65, Q34; the human's scope). Before
  the RED commit, `node_modules/.bin/prettier --check <files>`,
  `node_modules/.bin/eslint <files>`, `npm run typecheck` and `npm run
  lint:deps` run on the RED state. The only findings allowed are those caused
  by a module or export the ticket is still to build: the import typecheck
  cannot find, the untyped values ESLint reports because of it, and
  `not-to-unresolvable`. Every other finding is fixed first, and the RED
  report lists the ones left. Every ticket repeats this rule; "the RED checks
  pass" in the phases below means it.
- **Every phase: the rest.** Every new assertion is shown failing without its
  change before it is kept. The same agents write the code and its tests
  through the issue-loop's RED and GREEN steps, and every ticket says so.
  Phases 3, 11, 16, 19 and 22 change what a **User flow** runs through and
  finish with `npm run verify:full`; the others with `npm run verify`.
- **Gate files the phases name**: none, and nothing under `.claude/` (Q36).
- **Stop and report**: a gate file, a change to `.claude/`, a prototype rule
  that seems to need styling it lacks, a failing test that looks wrong, or a
  **Verify** failure outside the phase's files.

The phases follow the human's scope for the tickets (design log, Background):
one component per phase, the shared helpers and base styles first (phases
1–4), then each domain module and each **Channel** in main before the
component that calls it. After the shared part they form four vertical
slices, each ending in a phase the running app proves (P1): stored categories
on the Categories page (5–11), creating (12–16), renaming (17–19) and
deleting as a merge (20–22). Until phases 16, 19 and 22 land, the button each
one wires does nothing.

---

## Shared helpers and base styles

## Phase 1: Fake bridge options

**User stories**: 62, 65

### What to build

`installFakeBridge(handlers, options?)` takes `pending` and `failing`, lists
of **Channels** whose request never settles or rejects; both win over a
handler for the same **Channel**, and every such request is still recorded.
`installFakeAccounts` passes its own two options on instead of building them
itself and is unchanged for its callers (Q31).

### Acceptance criteria

- [ ] A RED commit adds the **Stories** and fails on them; the RED checks
      pass.
- [ ] `fakeBridge` **Stories**: a pending **Channel** that does not settle; a
      failing one that rejects; each winning over its handler; both recorded
      in the requests; the other **Channels** answered as before.
- [ ] `fakeAccounts` holds no pending or failing logic of its own, and every
      accounts and App **Story** passes unchanged.
- [ ] `npm run verify` is green.

---

## Phase 2: Table base styles

**User stories**: 9, 60, 65

### What to build

`renderer/styles/table/` gives the styled table, header cell, body row and
cell of Industry's `.table` with `dashcash-dark.css` over it (Q30): full
width, collapsed borders, 14 px; header cells 11 px, upper case,
letter-spaced, 60 % ink, a divider below, never wrapping; cells padded with
`--space-2` and the 8 % line below; a body row under the pointer tinted with
the text colour at 4 %, the one new **Token**. Header cells and cells take an
`$align` of left or right, left by default. YearTable keeps its own styles.

### Acceptance criteria

- [ ] A RED commit adds the **Story** and fails on it; the RED checks pass.
- [ ] **Stories**: the table's width and collapsed borders; a header cell's
      size, case, spacing, colour, divider and unbroken line; a cell's
      padding and line; left and right alignment by the position of the text;
      the body row's `:hover` rule at 4 %, and none on the header row.
- [ ] The 4 % tint is a new **Token** beside `hover` (6 %); every other value
      reuses an existing one.
- [ ] The **Story** imports nothing from the **Layers** above tokens
      (`lint:deps`); YearTable is unchanged.
- [ ] Every style rule has a **Story** that fails without it.
- [ ] `npm run verify` is green.

---

## Phase 3: Settle write hook

**User stories**: 55, 56, 57, 61, 65

### What to build

`hooks/useSettleWrite/` gives `useSettleWrite()`, which returns
`settle(send, error, onSuccess)` (Q32). While a write is pending it does
nothing and does not call `send`. A success removes the error snackbar with
the write's key, then calls `onSuccess`; a rejection shows the error snackbar
(tone error, the given key and title) and calls nothing. Either way the lock
is released. `onSuccess` is called also when the component that sent the
write has left the screen by then, as a merged **Category**'s dialog does.
AccountFormModal drops its local copy for the hook, its behaviour and its
**Stories** unchanged.

### Acceptance criteria

- [ ] A RED commit adds the unit test and the **Story** and fails on them;
      the RED checks pass.
- [ ] Unit test: `useSettleWrite()` outside a `SnackbarsProvider` throws,
      naming the provider.
- [ ] **Stories**: a success calling `onSuccess` once; a rejection showing
      the error with its key, tone and title and calling nothing; a second
      `settle` while pending not calling its `send`, and one after either
      outcome calling it; a retry that succeeds removing the error; an error
      with another key staying; `onSuccess` called after the sender was
      unmounted.
- [ ] AccountFormModal has no lock, `notify` or `dismissKey` of its own; its
      **Stories** pass unchanged, a pending save still blocking the delete.
- [ ] `npm run verify:full` is green, the three accounts **End-to-end tests**
      included.

---

## Phase 4: Counts

**User stories**: 4, 6, 47, 65

### What to build

`utils/formatCount/` gives `formatCount(count)`, a whole number with German
grouping. `utils/describeCount/` gives `describeCount(count, one, many)`, the
count through `formatCount` and its word (Q21, A1). Both join
`utils/index.ts`.

### Acceptance criteria

- [ ] A RED commit adds the unit tests and fails on them; the RED checks
      pass.
- [ ] `formatCount`: 0, 214, 999, 1.234, 1.234.567.
- [ ] `describeCount`: "0 rules", "1 rule", "2 rules", "1.234 transactions".
- [ ] `npm run verify` is green.

---

## Slice A: stored categories on the Categories page

## Phase 5: Category kinds

**User stories**: 3 (the domain), 65

### What to build

`packages/domain/src/categories/` exists, and `docs/conventions.md`'s domain
folder list names it. `categories/categoryKinds/` gives `CATEGORY_KINDS` in
CategoryList's order, `CategoryKind`, `CATEGORY_KIND_LABELS` ("Variable",
"Fixed", "Income") and `isCategoryKind` (Q6).

### Acceptance criteria

- [ ] A RED commit adds the domain tests and fails on them; the RED checks
      pass.
- [ ] Tests: the order of the kinds; each label exactly; `isCategoryKind` for
      each kind and for other strings, `undefined` and non-strings.
- [ ] `docs/conventions.md`'s folder structure lists `categories/` among the
      domain folders.
- [ ] The **Mutation score** stays at or above the **Break threshold**.
- [ ] `npm run verify` is green.

---

## Phase 6: Category colours

**User stories**: 29 (the domain), 65

### What to build

`categories/categoryColours/` gives `CategoryColour`, the ordered list
`CATEGORY_COLOURS` (1 to 40), `isCategoryColour`, and `COLOURS_BY_HUE`, the
picker's order from store.js `CAT_HUES` (Q7).

### Acceptance criteria

- [ ] A RED commit adds the domain tests and fails on them; the RED checks
      pass.
- [ ] Tests: the 40 colours in order; `isCategoryColour` for 1 and 40, and
      against 0, 41, 1.5, `NaN`, "1" and `undefined`; the exact hue order of
      Q7, each colour once.
- [ ] No colour value and no hue enters the domain.
- [ ] The **Mutation score** stays at or above the **Break threshold**.
- [ ] `npm run verify` is green.

---

## Phase 7: List in main

**User stories**: 8, 12, 18, 19, 59, 65

### What to build

The stored categories can be read from the **Database** over IPC. The
**Contract** gains `Category` and `categories:list`. `MIGRATIONS` gains
version 3 with the table and the Cash row, so a new **Database** and an
existing one both hold exactly the **Built-in category**. `listCategories`
returns every **Category** in creation order with both counts 0, and throws on
a row whose colour or kind is not one of the domain's, as `listAccounts` does
on a malformed row. `startApp` registers the handler. The db tests get their
row helper, `main/db/test-support/categoryRows/` (Q31).

### Acceptance criteria

- [ ] A RED commit adds the unit tests and fails on them; the RED checks
      pass.
- [ ] The **Channel** list holds `categories:list`.
- [ ] **Migration** tests: the list of versions and names; a new **Database**
      at version 3 has the table with Cash alone (`cash`, "Cash", 10,
      `variable`, built in); a version-2 **Database** migrates with its
      accounts, corrections and settings rows kept.
- [ ] `listCategories` against in-memory `node:sqlite`: Cash first, then the
      others in creation order; `builtIn` true for Cash alone; both counts 0;
      a colour of 0, 41 or 1.5 and an unknown kind each throw.
- [ ] `startApp` with the fake Electron answers `categories:list` from the
      opened **Database**.
- [ ] `npm run verify` is green.

---

## Phase 8: Fake categories story helper

**User stories**: 19, 65

### What to build

`renderer/test-support/fakeCategories/` gives
`installFakeCategories(categories, options?)`, in the shape of
`installFakeAccounts` (Q31): an in-memory copy that answers `categories:list`
with a copy, in order; `pending`, `failing` and `handlers` for every other
**Channel**; the **Fake bridge** with its recorded requests. It exports
`SAMPLE_CATEGORIES`, store.js's 17 with its transaction counts and its rules
counted per **Category**, and `ALL_COLOURS_TAKEN`, 40 invented categories
with one **Category colour** each: the 17 and 23 more with higher counts
(P2). The write **Channels** join it in phases 13, 17 and 20.

### Acceptance criteria

- [ ] A RED commit adds the helper's **Story** and fails on it; the RED
      checks pass.
- [ ] **Stories**: `categories:list` answering the categories in order, as a
      copy; a pending one; a failing one; another **Channel** answered from
      `options.handlers`; the recorded requests.
- [ ] `SAMPLE_CATEGORIES` holds the 17 with store.js's ids, names, kinds,
      colours 1 to 17 and counts (Groceries 214 and 2, Cash 21 and 1), Cash
      alone built in.
- [ ] `ALL_COLOURS_TAKEN` holds each **Category colour** exactly once, and
      Gifts (14) has the fewest transactions.
- [ ] No **Shipping code** imports the helper (`lint:deps`).
- [ ] `npm run verify` is green.

---

## Phase 9: Categories provider

**User stories**: 10, 11, 63, 65

### What to build

`features/categories/api/listCategories/` calls `categories:list`.
`features/categories/useCategories/` gives `CategoriesProvider` and
`useCategories()`, which so far returns `status` and `categories` (Q29). The
write functions join it with the modals that call them (phases 15, 18, 21).
`features/categories/index.ts` exports `CategoriesProvider`.

### Acceptance criteria

- [ ] A RED commit adds the `api/` unit test, the `useCategories` unit test
      and the provider's **Story**, and fails on them; the RED checks pass.
- [ ] `listCategories` returns the **Bridge**'s promise for
      `categories:list`.
- [ ] `useCategories()` outside a provider throws an error naming
      `CategoriesProvider`.
- [ ] **Stories**: `loading` while `categories:list` is pending; `ready` with
      the categories in order; `failed` when it rejects; one read at mount.
- [ ] `npm run verify` is green.

---

## Phase 10: CategoryList

**User stories**: 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 65

### What to build

CategoryList, 1:1 with the card of `CategoryList.dc.html` (Q19, Q20): a Card,
padding `lg`, kicker "Categories", the title from `describeCount`; the muted
13 px line "Renaming updates everywhere. Deleting merges into a replacement."
and the secondary sm *New category* (`plus`); the table on the base styles
with Name (Swatch 10 px, 10 px gap), Kind (neutral Tag, and an outline Tag
"Built-in"), Transactions and Rules (right-aligned, tabular, the rules muted)
and an unnamed 72 px column with the ghost sm icon Buttons *Rename*
(`pencil`) and *Delete and merge* (`merge`), 2 px apart. For the **Built-in
category** the second is disabled with the title "Built-in category, cannot
be deleted". `loading` renders nothing; `failed` renders only the inline
error Snackbar "Couldn't load your categories". The three buttons open
nothing yet.

### Acceptance criteria

- [ ] A RED commit adds the **Stories** and fails on them; the RED checks
      pass.
- [ ] **Stories**: the 17 samples in order, "17 categories", with their
      swatch colours, kind tags, counts and rules; a count of 1.234 grouped;
      Cash alone, "1 category", 0 and 0; Cash's "Built-in" tag and its
      disabled button with its title, every other row's enabled with "Delete
      and merge"; loading (nothing); a failed read (the Snackbar, no card).
- [ ] The counts' right alignment and the actions column are checked by
      position, never by a computed keyword.
- [ ] Every value comes from the **Theme**; every style rule has a **Story**
      that fails without it.
- [ ] `npm run verify` is green.

---

## Phase 11: CategoryList on the Categories page

**User stories**: 1, 11, 12, 63, 65

### What to build

The thinnest path from the **Database** to the screen.
`features/categories/index.ts` exports CategoryList; CategoriesPage shows it
under its title and subtitle, at the page's width (Q27); the App mounts
`CategoriesProvider` beside `AccountsProvider`. A fresh app shows the card
with Cash.

### Acceptance criteria

- [ ] A RED commit changes the **Stories** (CategoriesPage, App) and fails on
      them; the RED checks pass.
- [ ] CategoriesPage **Story**: the title, the subtitle, then the list; still
      no props.
- [ ] App **Stories** answer `categories:list` from the one **Fake bridge**
      that answers accounts; the Categories page shows the list; every
      existing App **Story** still passes.
- [ ] The two-column grid is left out and listed in the ticket's Notes; it
      arrives with RuleList (14).
- [ ] `npm run verify:full` is green.

---

## Slice B: creating a category

## Phase 12: Colour choice

**User stories**: 21, 32, 34, 36, 37 (the domain), 65

### What to build

`categories/chooseColour/` gives, over anything with an id, a colour and a
transaction count, `findColourOwner(categories, colour, exceptId?)`,
`areAllColoursTaken(categories, exceptId?)` and `pickNewColour(categories)`
(Q8): the first **Free colour** by number, else the colour of the
**Category** with the fewest transactions, the first of equals.

### Acceptance criteria

- [ ] A RED commit adds the domain tests and fails on them; the RED checks
      pass.
- [ ] `findColourOwner`: the owner, none, `exceptId` leaving the edited one
      out, the first of two that share.
- [ ] `areAllColoursTaken`: 39 taken, 40 taken, 40 with the edited category's
      own colour left out, and that colour shared by another.
- [ ] `pickNewColour`: 1 for an empty list; the lowest gap; all taken; equal
      counts.
- [ ] store.js's fallback to colour 1 needs no code of its own (Q8); the
      ticket's Notes say so.
- [ ] The **Mutation score** stays at or above the **Break threshold**.
- [ ] `npm run verify` is green.

---

## Phase 13: Create in main

**User stories**: 24, 25, 26, 58, 65

### What to build

The **Contract** gains `CategoryDraft`, `isCategoryDraft` and
`categories:create`. `createCategory` narrows the request with its guard,
throwing and writing nothing when it fails, and stores a new **Category**
under a `crypto.randomUUID()` id, not built in. `startApp` registers the
handler. The fake categories helper answers `categories:create` by appending
the category with the ids `c101`, `c102` … and both counts 0.

### Acceptance criteria

- [ ] A RED commit adds the unit tests and the helper's **Story** change, and
      fails on them; the RED checks pass.
- [ ] Guard tests: a valid draft passes; an empty or untrimmed name, a colour
      outside 1 to 40, an unknown kind and a missing field each fail. The
      **Channel** list holds `categories:create`.
- [ ] `createCategory` against in-memory `node:sqlite`: the row stored,
      `listCategories` returning it last with `builtIn` false; a taken name
      and a taken colour accepted; two creates with different ids; a refused
      request writing nothing.
- [ ] `startApp` answers `categories:create` on the opened **Database**.
- [ ] The helper's **Story** shows `c101`, then `c102`, in the next
      `categories:list`.
- [ ] `npm run verify` is green.

---

## Phase 14: ColourPicker

**User stories**: 29, 30, 31, 32, 33, 34, 36, 40, 65

### What to build

The **Colour picker**, 1:1 with the palette of `CategoryList.dc.html` (Q23):
ten 30 px buttons per row, 6 px apart, in `COLOURS_BY_HUE` order, each with a
16 px square of its colour, `aria-pressed`, and a name that is also its
title: "Used by Groceries" when another category owns the colour, else
"Colour 3", with " (selected)" for the value. The border is the divider,
accent-600 when selected, accent-400 under the pointer unless disabled. A
colour another category owns, unless it is the value, is dimmed to 45 %,
crossed out by the thin diagonal at 70 % and disabled with the `not-allowed`
cursor; once all are taken it stays crossed out but can be picked. `exceptId`
leaves the category being edited out.

### Acceptance criteria

- [ ] A RED commit adds the **Stories** and fails on them; the RED checks
      pass.
- [ ] **Stories**: no category, 40 free colours in four rows of ten in hue
      order; the 17 samples with 17 dimmed, crossed out, disabled and named
      by owner; the value's border, name and `aria-pressed`; `exceptId` with
      the category's own colour free; `ALL_COLOURS_TAKEN` with every colour
      pickable and still crossed out, the value apart.
- [ ] A press on a free colour reports `onChange` with its number once; a
      press on a disabled one reports nothing.
- [ ] The `:hover` border of a free, a selected and a disabled colour; the
      focus ring reached with `userEvent.tab()`, disabled colours skipped; a
      pick by keyboard.
- [ ] Every value comes from the **Theme**; every prop and style rule has a
      **Story** that fails without it.
- [ ] `npm run verify` is green.

---

## Phase 15: CategoryFormModal, create

**User stories**: 20, 21, 22, 23, 24, 27, 28, 35, 37, 38, 54, 55, 56, 57, 65

### What to build

CategoryFormModal for a new category (Q22, Q24, Q26): a Modal of the default
width titled "New category"; Name (Input, no placeholder); Colour (the
**Colour picker**, `pickNewColour` preselected) with the hint "Crossed-out
colours are taken; deleting a category frees its colour.", or once all are
taken "All 40 colours are in use. Sharing with Gifts.", naming the owner of
the value; Kind (Segmented, default size, "Variable" preselected). *Cancel*
closes; *Create* (primary, `check`) is disabled while the trimmed name is
empty. Create sends the trimmed name, the colour and the kind through
`useSettleWrite` and the provider's new `createCategory`
(`api/createCategory/`, then the re-read), and closes on success; a rejected
write keeps the form as entered. Each opening starts afresh.

### Acceptance criteria

- [ ] A RED commit adds the `api/createCategory` unit test and the
      **Stories** (modal, provider), and fails on them; the RED checks pass.
- [ ] Modal **Stories**: the defaults (empty name, colour 18 over the
      samples, "Variable"); *Create* disabled for "" and spaces, enabled for
      a name; each kind and a picked colour sent; the exact draft with a
      trimmed name in one `categories:create`, then `onClose`; both hints,
      the second following the picked colour; `ALL_COLOURS_TAKEN` preselecting
      colour 9; *Cancel*, the close button, Esc and the backdrop closing
      without a request; a second opening afresh; an empty `categoryId`
      creating.
- [ ] A rejected write keeps the form and shows "Couldn't create the
      category"; the retry that succeeds removes it; a second press while
      pending records no second request.
- [ ] Provider **Stories**: `createCategory` re-reads the list; a rejected
      write rejects; a failed re-read sets `failed` and still resolves.
- [ ] The hint without an owner is left out and listed in the ticket's Notes
      (Q24).
- [ ] Every value comes from the **Theme**; every prop and style rule has a
      **Story** that fails without it.
- [ ] `npm run verify` is green.

---

## Phase 16: Create a category from the Categories page

**User stories**: 20, 26, 27, 58, 65

### What to build

CategoryList owns CategoryFormModal: *New category* opens it for a new
category, `onClose` closes it, and the new row stands at the end of the table
at once. The **User flow** "Create a category" runs against the built app.

### Acceptance criteria

- [ ] A RED commit adds the CategoryList **Stories** and
      `e2e/create-category.spec.ts` with its helpers
      (`e2e/test-support/openCategories/`, `createCategory/`), and fails on
      them; the RED checks pass.
- [ ] CategoryList **Stories**: *New category* opens the form; *Create* adds
      the row at the end with 0 transactions and 0 rules, counts it in the
      title and closes the form; *Cancel* leaves the table unchanged.
- [ ] End-to-end test for creating a category in `e2e/`: Categories in the
      **Sidebar**, *New category*, a name, *Create*; the row is there after
      Cash, also after `relaunch()`.
- [ ] `npm run verify:full` is green.

---

## Slice C: renaming a category

## Phase 17: Update in main

**User stories**: 14, 42, 43, 65

### What to build

The **Contract** gains `CategoryUpdate`, `isCategoryUpdate` and
`categories:update`. `updateCategory` narrows the request, throwing and
writing nothing when it fails, and stores the name and the colour, never the
kind; the **Built-in category** may be updated; an unknown id changes nothing
and succeeds. `startApp` registers the handler. The fake categories helper
answers `categories:update` by replacing the name and colour in place.

### Acceptance criteria

- [ ] A RED commit adds the unit tests and the helper's **Story** change, and
      fails on them; the RED checks pass.
- [ ] Guard tests: a valid update passes; an empty or untrimmed name, a
      colour outside 1 to 40 and a missing or non-string id each fail. The
      **Channel** list holds `categories:update`.
- [ ] `updateCategory`: the name and colour stored, the kind, `built_in`, the
      other rows and the order kept, also when the request carries a kind;
      Cash renamed and recoloured, still built in; an unknown id changing
      nothing; a refused request writing nothing.
- [ ] `startApp` answers `categories:update` on the opened **Database**.
- [ ] The helper's **Story** shows an update in the next `categories:list`.
- [ ] `npm run verify` is green.

---

## Phase 18: CategoryFormModal, rename

**User stories**: 34, 41, 42, 43, 44, 54, 55, 56, 57, 65

### What to build

CategoryFormModal with a `categoryId` (Q22): titled "Rename category", filled
with the category's name and colour, its own colour free in the picker,
without Kind; the primary reads *Save*. Save sends the id, the trimmed name
and the colour through `useSettleWrite` and the provider's new
`updateCategory` (`api/updateCategory/`), and closes on success. An unknown
id renders nothing.

### Acceptance criteria

- [ ] A RED commit adds the `api/updateCategory` unit test and the
      **Stories** (modal, provider), and fails on them; the RED checks pass.
- [ ] Modal **Stories**: the filled form without Kind; the category's own
      colour pickable again after another was picked; *Save* disabled for an
      empty name; the exact request in one `categories:update`, then
      `onClose`; a second opening, and another `categoryId`, filled afresh;
      an unknown id rendering nothing.
- [ ] A rejected write keeps the form and shows "Couldn't save the changes";
      the retry that succeeds removes it; a second press while pending
      records no second request.
- [ ] Provider **Stories**: `updateCategory` re-reads the list; a rejected
      write rejects.
- [ ] Every value comes from the **Theme**; every prop and style rule has a
      **Story** that fails without it.
- [ ] `npm run verify` is green.

---

## Phase 19: Rename a category from the Categories page

**User stories**: 14, 39 (recolouring), 41, 43, 45, 65

### What to build

A row's *Rename* opens CategoryList's CategoryFormModal for that category;
*Save* closes it and the row shows the new name and colour in its place. The
colour it had is a **Free colour** again. The **User flow** "Rename a
category" runs against the built app.

### Acceptance criteria

- [ ] A RED commit adds the CategoryList **Stories** and
      `e2e/rename-category.spec.ts`, and fails on them; the RED checks pass.
- [ ] CategoryList **Stories**: *Rename* on a row opens "Rename category"
      filled with that category; *Save* updates the row in place and closes
      the form; Cash renamed keeps its "Built-in" tag; after a recolour, *New
      category* preselects the freed colour; *New category* after *Rename*
      opens the empty create form.
- [ ] End-to-end test for renaming a category in `e2e/`: create, *Rename*, a
      new name, *Save*; the row has the new name and the old name is gone.
- [ ] `npm run verify:full` is green.

---

## Slice D: deleting a category as a merge

## Phase 20: Merge in main

**User stories**: 16, 17, 52, 64, 65

### What to build

The **Contract** gains `CategoryMerge`, `isCategoryMerge` and
`categories:merge`. `mergeCategory` narrows the request, throwing and writing
nothing when it fails; it throws for the **Built-in category**, whatever the
replacement (A2); an unknown id on either side changes nothing and succeeds;
otherwise it deletes the category, in one transaction through
`runInTransaction`, where 14 and 15 will first move rules and transactions
(Q17). `startApp` registers the handler. The fake categories helper answers
`categories:merge` by removing the category and adding its counts to the
**Replacement category**.

### Acceptance criteria

- [ ] A RED commit adds the unit tests and the helper's **Story** change, and
      fails on them; the RED checks pass.
- [ ] Guard tests: two different string ids pass; equal ids, a missing or
      non-string id and an extra key each fail. The **Channel** list holds
      `categories:merge`.
- [ ] `mergeCategory`: the category gone, the others kept in order; Cash as
      the replacement; the **Built-in category** refused, also with an
      unknown replacement; an unknown id on either side changing nothing; a
      refused request writing nothing.
- [ ] `startApp` answers `categories:merge` on the opened **Database**, and a
      refused merge rejects.
- [ ] The helper's **Story** shows the category gone and its counts added to
      the replacement.
- [ ] `npm run verify` is green.

---

## Phase 21: CategoryMergeModal

**User stories**: 16, 46, 47, 48, 49, 50, 52, 53, 54, 55, 56, 57, 65

### What to build

CategoryMergeModal, 1:1 with the merge dialog of `CategoryList.dc.html`
(Q25): titled "Delete “Groceries”", subtitle "Nothing becomes uncategorised
silently."; the muted 14 px text "Its 214 transactions and 2 rules move to
the replacement category." through `describeCount`; "Replacement category", a
Select of every other category in list order, with its colour once chosen and
the placeholder "Pick a replacement"; *Cancel* and the danger *Delete and
merge* (`merge`), disabled until one is picked. It sends both ids through
`useSettleWrite` and the provider's new `mergeCategory`
(`api/mergeCategory/`), and closes on success, although the re-read has by
then removed the category it shows. Each opening starts with none picked; an
unknown id renders nothing.

### Acceptance criteria

- [ ] A RED commit adds the `api/mergeCategory` unit test and the **Stories**
      (modal, provider), and fails on them; the RED checks pass.
- [ ] Modal **Stories**: the title, subtitle and text for Groceries; the text
      with 1 transaction and 1 rule, and with 0 and 0; the options without
      the category itself, Cash and every kind among them; *Delete and merge*
      disabled until a replacement is picked, and again once the placeholder
      is picked; the picked one's swatch; the exact request in one
      `categories:merge`, then `onClose` once; *Cancel* closing without a
      request; a second opening with none picked; an unknown id rendering
      nothing.
- [ ] A rejected write keeps the dialog and its replacement and shows
      "Couldn't delete the category"; the retry that succeeds removes it; a
      second press while pending records no second request.
- [ ] Provider **Stories**: `mergeCategory` re-reads the list; a rejected
      write rejects.
- [ ] Every value comes from the **Theme**; every prop and style rule has a
      **Story** that fails without it.
- [ ] `npm run verify` is green.

---

## Phase 22: Delete and merge from the Categories page

**User stories**: 16, 39 (deleting), 46, 51, 53, 65

### What to build

A row's *Delete and merge* opens CategoryList's CategoryMergeModal for that
category; after the merge its row is gone, the replacement stays and carries
its counts, and its colour is a **Free colour** again. The **User flow**
"Merge a category" runs against the built app.

### Acceptance criteria

- [ ] A RED commit adds the CategoryList **Stories** and
      `e2e/merge-category.spec.ts`, and fails on them; the RED checks pass.
- [ ] CategoryList **Stories**: *Delete and merge* on a row opens the dialog
      for that category; the merge removes the row, adds its counts to the
      replacement's row, counts one less in the title and closes the dialog;
      *Cancel* leaves the table unchanged; after the merge, *New category*
      preselects the freed colour; a second merge opens with none picked.
- [ ] End-to-end test for merging a category in `e2e/`: create, *Delete and
      merge*, Cash as the replacement; the row is gone and Cash stays.
- [ ] `npm run verify:full` is green, all six category and account flows
      included.

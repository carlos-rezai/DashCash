# 13 categories: design log

## Grill-me, 2026-12-22

### Background

Features 01 to 12 are merged. Accounts (11) runs end to end: domain,
**Contract**, `main/db/`, provider, **Feature components**, **Page**.
`CategoriesPage` is empty and takes no props (08 Q24). No transaction and no
rule exists yet; rules are 14, the import 15 and 16.

Row 13 of `docs/feature-checklist.md`: "Kinds, 40 category colours, built-in
Cash category, CategoryList, create, rename, delete-as-merge".

The human's scope for the tickets, which every later planner follows:

- **one component per ticket**;
- **shared helpers and base styles come first**;
- **in every ticket the RED step runs Prettier, ESLint, typecheck and
  `lint:deps` before its commit** (Q34).

The human's corrections to 11 (its Implementation Results D1 to D4) hold here
too: no invented value in the app, an error state for a failed read, an error
snackbar for a failed write that the same action's success removes.

Source text: `lib/store.js`, `docs/design/SPEC.md`, `CategoryList.dc.html`,
`CategoriesPage.dc.html`, `Component Inventory.dc.html`, `docs/concept.md`.
Target language: `CLAUDE.md`, `docs/conventions.md`,
`docs/ubiquitous-language.md`, `docs/quality-gates.md` and the code.

State on 2026-12-22 (checked):

- The **Theme** has `color.category[1]` to `[40]` (06). No component reads
  them yet.
- `MIGRATIONS` has versions 1 (settings) and 2 (accounts);
  `runInTransaction` is shared (12).
- `.table` of Industry's `styles.css` lives only inside YearTable's own
  styles; seven more prototype files use the class, CategoryList first.
- `installFakeAccounts` holds the options `pending` and `failing`;
  `installFakeBridge` has neither.
- AccountFormModal holds the lock, the error snackbar and its dismissal of a
  pending write in a local function `settle`.
- `not-to-unresolvable` (12) makes `lint:deps` fail on an import of a module
  that does not exist.

### Problem

Let the user see, create, rename, recolour and delete **Categories**, each
with a **Category kind** and one of 40 **Category colours**, stored in the
**Database**, deleting always as a **Category merge**, 1:1 with
`CategoryList.dc.html`, on the Categories page.

### Questions and Answers

**Scope**

1. *Feature name and number?* `categories`, row 13; folder
   `docs/features/13-categories/`, branch `feat/13-categories`; row status
   `in-progress`.
2. *What is in?* The kinds, colours and colour choice in the domain; a
   **Migration** and four **Channels**; the provider, CategoryList with its
   create, rename and merge modals; CategoriesPage showing the list; shared
   helpers and table base styles; three **End-to-end tests** (Q33).
3. *What is out, and where does it go?* RuleList, rules, the built-in cash
   rule and the count of rules (14, 16); transactions, their count and their
   move in a merge (15); UncategorisedList and the sidebar counter (18);
   CompareTable (23); store.js's `base`, which only feeds the prototype's
   sample spending (`categorySpend`). The two additions to the
   gate-maintenance-2 row are made by the pipeline session, not here.
4. *Which test layers?* Vitest for the domain, the **Contract** guards, the
   **Migration**, the db modules, the handlers, `api/` and `utils/`; **Story
   tests** for the components, the provider, the page, the table styles and
   the story helpers; Playwright for the three **User flows**
   (`docs/conventions.md`, Test layers). The issue-loop's agents write both
   the code and its tests; the PRD says so (`CLAUDE.md`, Tests).

**Domain**

5. *Where do the category modules live?* **Assumption:** a new domain
   category folder `packages/domain/src/categories/`; the ticket that creates
   it adds `categories/` to the folder list in `docs/conventions.md`. Reason:
   none of the listed folders holds it, and 11 added `accounts/` the same way
   (11 Q6). The **Contract** needs the types, and it imports only the domain.
6. *The kinds?* store.js `kind` and CategoryList's `kindLabel`, in its order:
   ```ts
   export const CATEGORY_KINDS = ['variable', 'fixed', 'income'] as const;
   export type CategoryKind = (typeof CATEGORY_KINDS)[number];
   export const CATEGORY_KIND_LABELS: Readonly<Record<CategoryKind, string>>;
   // 'Variable', 'Fixed', 'Income'
   export function isCategoryKind(value: unknown): value is CategoryKind;
   ```
   in `categories/categoryKinds/`. The kind is chosen on create only (SPEC
   §4, Categories; `edit.isNew`).
7. *How is a colour kept?* **Assumption:** as its number 1 to 40, not a hex
   value: `CategoryColour`, the union of the 40 numbers, which indexes
   `theme.color.category` directly. `categories/categoryColours/` exports
   `CATEGORY_COLOURS` (1 to 40, golden-angle order), `isCategoryColour`, and
   `COLOURS_BY_HUE`, the order the picker shows, from store.js `CAT_HUES`:
   27 14 35 1 22 9 30 17 38 4 / 25 12 33 20 7 28 15 36 2 23 / 10 31 18 39 5
   26 13 34 21 8 / 29 16 37 3 24 11 32 19 40 6. Reason: store.js keeps the
   name of the variable (`var(--sb-cat-1)`), never its value; the values are
   **Tokens** and stay in the renderer.
8. *Who owns a colour, and which is preselected?* store.js `colorOwner`,
   `freeColor` and CategoryList's `create` and `allUsed`, in
   `categories/chooseColour/`:
   ```ts
   type ColouredCategory = {
     id: string; colour: CategoryColour; transactionCount: number;
   };
   findColourOwner(categories, colour, exceptId?)   // first match, or undefined
   areAllColoursTaken(categories, exceptId?): boolean
   pickNewColour(categories): CategoryColour
   ```
   `exceptId` leaves the category being edited out. `pickNewColour` gives the
   first **Free colour** in number order; with none, the colour of the
   category with the fewest transactions, the first of equals (SPEC, Category
   colours). store.js's last fallback, colour 1 for an empty list, is the
   first **Free colour** anyway, so it needs no code.
9. *What does "Each colour belongs to at most one category" enforce?* The
   form does, by disabling taken colours; main does not check. Once all 40
   are taken, sharing is allowed (SPEC, Category colours), so the
   **Database** holds no unique constraint.
10. *May two categories have the same name?* Yes: the prototype checks only
    that the trimmed name is not empty.

**The built-in Cash category**

11. *Which categories does a fresh app have?* **Assumption:** only Cash, the
    **Built-in category**, with store.js's values: id `cash`, name "Cash",
    colour 10, kind `variable`. The other 16 of store.js are sample data: they
    live in the story helper, never in the app. Reason: the row names only
    Cash as built in; 11 D1 (human): sample values appear only in **Stories**
    and fakes. Overturn by seeding a starter set in a further **Migration**.
12. *What may be done to it?* Rename and recolour, never delete (SPEC §4,
    Import, Cash). Its *delete* button is disabled with the title "Built-in
    category, cannot be deleted". It may be the **Replacement category** of
    another. Main refuses to merge it away (Q17).

**Main process and Contract**

13. *Which schema?* **Assumption:** **Migration** 3, `create the categories
    table`, which also inserts Cash, with literal values:
    ```sql
    CREATE TABLE categories (
      id TEXT PRIMARY KEY,         -- crypto.randomUUID() in main; 'cash'
      name TEXT NOT NULL,
      colour INTEGER NOT NULL,     -- 1 to 40
      kind TEXT NOT NULL,
      built_in INTEGER NOT NULL    -- 0 or 1
    );
    INSERT INTO categories VALUES ('cash', 'Cash', 10, 'variable', 1);
    ```
    The list is in creation order (`rowid`), Cash first. Values are checked
    in code, as in 11 (Q27). Reason: a **Migration** runs exactly once, for
    new and existing **Databases** alike; its literals never change, so it
    imports nothing from the domain. Rules and transactions will reference a
    category without `ON DELETE`, so the **Database** itself refuses a delete
    that would leave one without a category.
14. *Which Channels and types?* **Assumption:**
    ```ts
    export type Category = {
      id: string; name: string; colour: CategoryColour; kind: CategoryKind;
      builtIn: boolean; transactionCount: number; ruleCount: number;
    };
    export type CategoryDraft = {
      name: string; colour: CategoryColour; kind: CategoryKind;
    };
    export type CategoryUpdate = {
      id: string; name: string; colour: CategoryColour;
    };
    export type CategoryMerge = { id: string; replacementId: string };
    // 'categories:list':   { request: undefined;      response: Category[] }
    // 'categories:create': { request: CategoryDraft;  response: undefined }
    // 'categories:update': { request: CategoryUpdate; response: undefined }
    // 'categories:merge':  { request: CategoryMerge;  response: undefined }
    ```
    with one guard per request, used by main before writing: a name that is
    empty or not trimmed, a colour outside 1 to 40, an unknown kind, or a
    merge into itself fails and the request rejects. There is no delete
    **Channel**: deleting is always a merge (`docs/concept.md`, Categories).
    A `CategoryUpdate` carries no kind (Q6). The db modules are
    `listCategories`, `createCategory`, `updateCategory` and `mergeCategory`,
    each in its own folder, as 11 Q28.
15. *What do the counts hold before rules and transactions exist?*
    **Assumption:** 0, set by `listCategories`; 14 replaces `ruleCount` and
    15 `transactionCount` with counted rows. The two columns are built now.
    Reason: with no rules and no transactions 0 is the true count, and it is
    what the prototype shows for a new category (store.js `addCategory`:
    `tx: 0`), so nothing is invented (11 D1). Overturn by leaving both
    columns out until 14 and 15.
16. *An unknown id?* An update or merge that names no category, on either
    side, changes nothing and succeeds (store.js `mergeCategory`: `if (!f ||
    !t) return`; 11 Q28).
17. *What does a merge do in 13?* It deletes the category. Main throws for the
    **Built-in category**, writing nothing. 14 and 15 move the rules and
    transactions to the **Replacement category** first, in the same
    transaction (`runInTransaction`).

**Renderer: components**

18. *Which React components?* **Assumption:** four in
    `renderer/features/categories/`: `CategoryList`, `CategoryFormModal`
    (create and rename), `ColourPicker`, `CategoryMergeModal`. Reason:
    `CategoryList.dc.html` holds all four inline, but the human wants one
    component per ticket; AccountFormModal is the model for a modal of its
    own. What the user sees stays that of the one file. Overturn by merging
    them into CategoryList.
19. *CategoryList?* No props (SPEC §3). A Card, padding `lg`, kicker
    "Categories", title "17 categories"; a row with the muted 13 px line
    "Renaming updates everywhere. Deleting merges into a replacement." and
    the secondary sm Button "New category" with `plus`; the table with the
    columns Name (Swatch 10 px, gap 10 px), Kind (neutral Tag, and an outline
    Tag "Built-in"), Transactions (right, tabular), Rules (right, tabular,
    muted) and an unnamed 72 px one with two ghost sm icon Buttons, `pencil`
    "Rename" and `merge` "Delete and merge", 2 px apart. One row per
    category, in list order.
20. *Loading, failed, empty?* Loading renders nothing. **Assumption:** a
    failed read shows only the inline error Snackbar "Couldn't load your
    categories", without the card, as 11 D2 (human) set for accounts. An
    empty list cannot occur: Cash is always there.
21. *How do counts read?* **Assumption:** through two utils: `formatCount`
    (`Intl.NumberFormat('de-DE')`, "1.234") and `describeCount(count, one,
    many)` ("1 rule", "2 rules"). So a fresh app reads "1 category" and the
    merge text "Its 1 transaction and 1 rule move …", where the prototype
    writes "1 categories" and "1 transactions". Reason: the prototype handles
    the singular for rules only because its sample never has one category or
    one transaction; every number the sample shows reads the same. A fresh
    app always shows the one-category title. Overturn by dropping the
    singular of those two.
22. *CategoryFormModal?* Props `open`, `categoryId?` (absent or `''` =
    create), `onClose`. Titles "New category" and "Rename category", default
    width; Name (Input, no placeholder); Colour (ColourPicker, hint Q24); on
    create Kind (Segmented, default size, "Variable" preselected); "Cancel"
    and the primary with `check`, "Create" or "Save", disabled while the
    trimmed name is empty. Each opening starts afresh: create with name "",
    `pickNewColour`, `variable`; rename with the category's name and colour.
    An unknown id renders nothing, as AccountCard. Save sends the trimmed
    name, the colour and, on create, the kind, then closes.
23. *ColourPicker?* Props `value`, `categories`, `exceptId?`,
    `onChange(colour)`. A grid of ten 30 px columns, gap 6 px, in
    `COLOURS_BY_HUE` order; each a real button with `aria-pressed`, holding a
    16 px square of the colour. As `CategoryList.dc.html`:
    - its accessible name and title are "Used by Groceries" when another
      category owns the colour, else "Colour 3", with " (selected)" when it
      is the value;
    - border: divider, accent-600 when selected; under the pointer
      accent-400, unless disabled;
    - a colour another category owns, and that is not the value, is dimmed to
      45 % and crossed out by a thin diagonal (text colour at 70 %), and is
      disabled with the `not-allowed` cursor;
    - once `areAllColoursTaken`, those stay dimmed and crossed out but can be
      picked.
24. *The colour hint?* "Crossed-out colours are taken; deleting a category
    frees its colour."; once all are taken "All 40 colours are in use.
    Sharing with Groceries.", the owner of the value. The prototype's third
    text, without an owner, cannot occur: when all are taken, the value has an
    owner. It is left out and listed in the ticket's Notes.
25. *CategoryMergeModal?* Props `open`, `categoryId`, `onClose`. Title
    "Delete “Groceries”", subtitle "Nothing becomes uncategorised silently.";
    the muted text "Its 214 transactions and 2 rules move to the replacement
    category."; "Replacement category" (Select with every other category,
    its colour shown once chosen, placeholder "Pick a replacement"); "Cancel"
    and the danger "Delete and merge" with `merge`, disabled until one is
    picked. Each opening starts with none picked. All kinds are offered, as
    in the prototype. An unknown id renders nothing.
26. *A failed or pending write?* As the human set for accounts (11 D3, D4,
    A3): the modal stays open as entered, an error snackbar shows until
    dismissed, the same action's success removes it, and a second press
    during a pending write does nothing. **Assumption:** the keys and titles
    are `categories-create` "Couldn't create the category",
    `categories-update` "Couldn't save the changes", `categories-merge`
    "Couldn't delete the category".
27. *CategoriesPage?* It shows CategoryList under the title and subtitle and
    still takes no props. **Assumption:** the two-column grid of
    `CategoriesPage.dc.html` waits for RuleList (14): with one card it
    changes nothing visible (08 Q24; `CLAUDE.md`, Design), so until then the
    list has the page's width. The ticket's Notes list it.
28. *Accessibility?* Attributes no one sees are added only where the
    **Accessibility check** asks for them (06 Q10), such as a name for the
    Kind radio group or the unnamed column header. Nothing visible changes.

**Renderer: data**

29. *How do components read categories?* As 11 Q30 and A2:
    `features/categories/useCategories/` exports `CategoriesProvider` and
    `useCategories()`: `status`, `categories`, `createCategory`,
    `updateCategory`, `mergeCategory`, each write followed by a re-read. The
    App mounts the provider beside the accounts provider, because the import
    (16), compare (23) and uncategorised (18) read the same list. The calls
    sit in `features/categories/api/`.

**Shared helpers and base styles, built first**

30. *Where do the table base styles live?* **Assumption:**
    `renderer/styles/table/table.ts`, with its **Story** beside it, exports
    the styled table, header cell, body row and cell of Industry's `.table`
    with `dashcash-dark.css` over it: full width, collapsed borders, 14 px;
    header cells 11 px, upper case, spaced, 60 % ink, a divider below, never
    wrapping; cells padded `--space-2` with the 8 % line below; a body row
    under the pointer tinted with the text colour at 4 %, a new **Token**
    (YearTable's `--sb-hover` is 6 %). Cells take an `$align`. Reason: 06 Q13
    gave the class rules to the components that use them, when YearTable was
    the only one; RuleList, UncategorisedList, ImportedFiles, the wizard,
    CompareTable and ReminderSettings follow, and the human asks for base
    styles first. Every **Layer** may import `styles/`. A Table **Component**
    is not in the Component Inventory. YearTable keeps its own styles, which
    the refactor-loop may move onto these.
31. *Which story and test helpers?* **Assumption:**
    - `installFakeBridge(handlers, { pending, failing })`: the two options
      move there from `installFakeAccounts`, which passes them on, unchanged
      for its callers.
    - `test-support/fakeCategories/`: `installFakeCategories(categories,
      options?)` as `installFakeAccounts`, with `SAMPLE_CATEGORIES`,
      store.js's 17 with its `tx` as `transactionCount` and its rules counted
      per category as `ruleCount`. Created ids are `c101`, `c102` … Merge
      removes the category and adds its counts to the replacement. It starts
      with `categories:list`; each write **Channel** joins in the ticket that
      adds it in main.
    - `main/db/test-support/categoryRows/`, in the ticket of the
      **Migration**, its first user.
    - `e2e/test-support/openCategories/` and `createCategory/`, in the ticket
      of the first flow: they need the finished form (11's refactor plan:
      such helpers have no test of their own).
32. *Who settles a write?* **Assumption:** `hooks/useSettleWrite/`, the
    `settle` function of AccountFormModal as a hook, which AccountFormModal
    then uses, its **Stories** unchanged and green:
    ```ts
    useSettleWrite(): (
      send: () => Promise<unknown>,
      error: { key: string; title: string },
      onSuccess: () => void,
    ) => void   // does nothing while a write is pending
    ```
    Reason: both new modals need the same lock, error snackbar and dismissal;
    three copies would come straight back as refactor steps, and the human
    wants shared helpers first. Overturn by a local copy in each modal.

**Tickets**

33. *Which end-to-end tests?* **Assumption:** three **User flows**, each RED
    in the ticket that completes it: `create-category.spec.ts` (open
    Categories, *New category*, a name, *Create*; the row is there, also after
    `relaunch()`), `rename-category.spec.ts` (create, *Rename*, a new name,
    *Save*) and `merge-category.spec.ts` (create, *Delete and merge*, Cash as
    replacement; the row is gone, Cash stays). Reason: the pattern of 11 Q36;
    each crosses the page, IPC and the **Database**.
34. *What must the RED checks show?* **Assumption:** every ticket says: before
    the RED commit, `node_modules/.bin/prettier --check <files>`,
    `node_modules/.bin/eslint <files>`, `npm run typecheck` and `npm run
    lint:deps` run on the RED state. The only findings allowed are those
    caused by a module or export the ticket is still to build: the import
    typecheck cannot find, the untyped values ESLint reports because of it,
    and `not-to-unresolvable` in `lint:deps`. Every other finding is fixed
    first, and the RED report lists the ones left. Reason: the human asks for
    the four checks; a RED test imports code that does not exist (`tdd`
    skill), so they cannot all be clean.
35. *How are the tickets cut?* By the human's scope (Background): helpers and
    base styles, then the domain, then each **Channel** in main before the
    component that calls it, one component per ticket. Opening a modal from
    CategoryList is a ticket of its own, with the flow's **End-to-end test**.
36. *Gate files?* None is touched, nor anything under `.claude/`.
37. *What changes in the docs?* The checklist row's status,
    `docs/conventions.md` (Q5) and the glossary.

### Design

```mermaid
flowchart TB
  subgraph domain["packages/domain/categories"]
    k["categoryKinds"]
    c["categoryColours"] --> cc["chooseColour"]
  end
  subgraph main["Main process"]
    mig["db/migrations: 3, with Cash"]
    db["db: listCategories, createCategory, updateCategory, mergeCategory"]
  end
  contract["packages/contract: Category, guards, categories:list/create/update/merge"]
  subgraph renderer["Renderer"]
    page["CategoriesPage"] --> list["CategoryList"]
    list --> form["CategoryFormModal"] --> picker["ColourPicker"]
    list --> merge["CategoryMergeModal"]
    list --> table["styles/table"]
    form --> settle["hooks/useSettleWrite"]
    merge --> settle
    prov["useCategories"] --> api["api/*"]
  end
  contract --> k
  contract --> c
  form --> cc
  picker --> cc
  api -->|Bridge| db --> mig
```

| Path | Change |
| --- | --- |
| `packages/domain/src/categories/` | `categoryKinds/`, `categoryColours/`, `chooseColour/` ✅ |
| `packages/contract/src/channels/` | types, guards, four **Channels** ✅ |
| `main/db/migrations/`, `main/db/<four modules>/`, `main/startApp/` | schema with Cash, reads and writes, handlers ✅ |
| `renderer/features/categories/` | four components, `useCategories/`, `api/`, `index.ts` ✅ |
| `renderer/pages/CategoriesPage/`, `renderer/App/App/` | the list on the page; the provider ✅ |
| `renderer/styles/table/`, `renderer/hooks/useSettleWrite/`, `renderer/utils/formatCount/`, `describeCount/` | shared code ✅ |
| `renderer/test-support/fakeBridge/`, `fakeAccounts/`, `fakeCategories/` | story helpers ✅ |
| `renderer/tokens/theme/` | the row hover, the picker's literals ✅ |
| `e2e/create-category.spec.ts`, `rename-category.spec.ts`, `merge-category.spec.ts` | flows ✅ |

Alternatives:

- ✅ The colour as a number. ❌ A hex value: the **Database** would hold design
  values and a palette change would need a **Migration**.
- ✅ Only Cash seeded. ❌ store.js's 17: sample data in the app.
- ✅ One merge **Channel**. ❌ A delete **Channel** as well: it could leave
  transactions without a category.
- ✅ Table styles in `styles/`. ❌ A Table **Component**: not in the
  inventory. ❌ A copy per feature: six more to come.

### Implementation Plan

Shared first:

1. **Fake bridge** options `pending` and `failing`.
2. **Table base styles**.
3. **Settle write** hook, used by AccountFormModal.
4. **Counts**: `formatCount`, `describeCount`.

Then the thinnest end-to-end path, the stored Cash category on the page:

5. **Category kinds** (domain).
6. **Category colours** (domain).
7. **List in main**: **Migration** 3, `Category`, `categories:list`, handler.
8. **Fake categories** story helper.
9. **Categories provider**.
10. **CategoryList**: card, table, states.
11. **CategoriesPage** shows it; the App mounts the provider.

Create:

12. **Colour choice** (domain).
13. **Create in main**; the fake joins.
14. **ColourPicker**.
15. **CategoryFormModal**, create.
16. **CategoryList opens create**; "Create a category" RED.

Rename:

17. **Update in main**; the fake joins.
18. **CategoryFormModal**, rename.
19. **CategoryList opens rename**; "Rename a category" RED.

Merge:

20. **Merge in main**; the fake joins.
21. **CategoryMergeModal**.
22. **CategoryList opens merge**; "Merge a category" RED.

Until 16, 19 and 22 land, the button each wires does nothing.

### Trade-offs

- Easier: rules (14), the import (16), uncategorised (18) and compare (23)
  find a stored category with its kind and colour; six coming tables share
  one base style; every later write form shares one settle hook.
- Harder: both counts read 0 until 14 and 15; the merge must be extended by
  each feature that adds a table pointing at a category (the **Database**
  refuses the delete if one forgets); the list is page-wide until 14; the
  categories provider repeats the shape of the accounts provider.
- Out of scope: rules, transactions, the import, uncategorised, compare, a
  starter set of categories, changing a category's kind.

### Assumptions from write-a-prd

- **A1. A count in a sentence is grouped like one in the table.**
  **Assumption:** `describeCount` writes its number through `formatCount`, so
  the merge text reads "Its 1.234 transactions …" where the prototype's text
  would read "Its 1234 transactions …". Reason: Q21 names both utils but not
  whether one uses the other; the prototype's own table groups the same count
  as "1.234", and no count in the sample data reaches 1.000, so nothing the
  prototype shows changes. Overturn by writing the plain number in
  `describeCount`.
- **A2. The refusal to merge Cash away comes before the unknown id.**
  **Assumption:** `mergeCategory` throws for the **Built-in category**
  whatever the replacement, even one that names no category; only then does an
  unknown id on either side change nothing and succeed. Reason: Q16 and Q17
  each hold alone but not for Cash with an unknown replacement; the screen can
  send neither, and refusing is the safe answer. Overturn by looking for the
  two categories first.

### Assumptions from prd-to-plan

- **P1. The phases keep the ticket cut; the vertical slices are their
  groups.** **Assumption:** `plan.md` has one phase per step of the
  Implementation Plan (22 phases): the shared helpers and base styles first
  (1–4), then four vertical slices, each ending in a phase the running app
  proves: stored categories on the Categories page (5–11), creating (12–16),
  renaming (17–19) and deleting as a merge (20–22). The domain, helper and
  main phases are each verifiable alone by their own tests. Reason: the
  human's scope (Background) wants one component per ticket and the shared
  code first, which a phase through every layer would break; 11's plan cut
  its phases the same way (its P1). Overturn by merging each domain and main
  phase into the component phase that first uses it.
- **P2. The fake categories hold a full palette too.** **Assumption:**
  `test-support/fakeCategories/` also exports `ALL_COLOURS_TAKEN`, 40
  invented categories with one **Category colour** each: the 17 samples and
  23 more with higher transaction counts, so Gifts (14 transactions, colour 9)
  has the fewest. Reason: Q31 names only the 17, but the **Stories** of
  ColourPicker and of CategoryFormModal both need all 40 colours taken
  (Q23, Q24), and the human wants shared helpers before the components.
  Overturn by building the 40 inside each story file.

### Assumptions from prd-to-issues

- **I1. Each modal phase is two tickets: the form first, the write
  second.** **Assumption:** plan phases 15, 18 and 21 each become two
  tickets: `15-create-form.md` and `16-create-save.md`; `19-rename-form.md`
  and `20-rename-save.md`; `23-merge-dialog.md` and `24-merge-save.md`. The
  first builds the form with its states, the second the `api/` call, the
  provider's write, the request, the rejected write and the second press.
  Until its write ticket lands, the primary sends nothing. `categoryId`, with
  `''` as absent, joins CategoryFormModal in `19-rename-form.md`, the first
  ticket that needs it, not in phase 15. Each ticket still builds one
  component. Reason: each of these phases holds a unit test, provider
  **Stories** and about ten modal **Stories**, more than one issue-loop step
  writes within its 100k-token budget; 11 cut its modal the same way (its
  I1). Overturn by merging each pair back into its plan phase.
- **I2. Ticket numbers follow the build order, not the phase numbers.**
  **Assumption:** with I1 the 22 phases become 25 tickets: phases 1–14 are
  tickets 01–14; phase 15 is 15 and 16; phase 16 is 17; phase 17 is 18;
  phase 18 is 19 and 20; phase 19 is 21; phase 20 is 22; phase 21 is 23 and
  24; phase 22 is 25. The **End-to-end tests** are RED in tickets 17
  (`create-category`), 21 (`rename-category`) and 25 (`merge-category`).
  Tickets 03, 11, 17, 21 and 25 finish with `npm run verify:full`, as their
  phases do. Each ticket names its plan phase; `prd.md` and `plan.md` are not
  changed. Reason: prd-to-issues numbers tickets in dependency order.
  Overturn with I1.
- **I3. The RED checks also allow findings caused by a missing part of an
  existing module.** **Assumption:** Q34 allows the findings caused by "a
  module or export the ticket is still to build"; every ticket reads that to
  include a part an existing one is still to gain: a parameter, a prop, a
  field or a **Channel**. Reason: many tickets extend a module that exists,
  such as the second parameter of `installFakeBridge` (ticket 01),
  `categories:create` in `ChannelMap` (13) or `categoryId` on
  CategoryFormModal (19). Typecheck must report those on the RED state, and
  read literally Q34 would stop the first ticket. Nothing else is allowed.
  Overturn by having the RED step type such tests around the missing part.

## Implementation Results

- **D1. CategoryFormModal and CategoryMergeModal take an optional
  `onSuccess`** (review of ticket 25). Q22, Q25, `prd.md` ("Renderer
  components") and `plan.md` give both only `onClose`, called for a
  dismissal and for a write that went through. The Modal does not hold the
  focus, so by keyboard both can be open at once, and there the prototype
  treats the two differently: its one `close` closes both, `saveEdit` and
  `doMerge` close only their own. CategoryList therefore passes an `onClose`
  that closes both and an `onSuccess` that closes one. Without `onSuccess`,
  a write that went through calls `onClose`, as planned.

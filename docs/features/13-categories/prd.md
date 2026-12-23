# PRD: 13 categories

> Source: `design-log.md` (Grill-me, 2026-12-22, Q1–Q37; Assumptions from
> write-a-prd, A1–A2). Terms in bold are defined in
> `docs/ubiquitous-language.md`.

## Problem Statement

DashCash stores **Accounts**, but it has no word for what money is spent
on. The Categories **Page** shows only its title and subtitle: the user
cannot see, name, colour or tidy up a **Category**. Every later feature that
looks at spending (rules, the CSV import, uncategorised transactions, the
monthly comparison) files money under a **Category** and shows it in its
**Category colour**, so none of them can start before categories are stored.

Deleting is the delicate part. If a **Category** could simply disappear, its
transactions and rules would silently lose theirs.

## Solution

Row 13 of `docs/feature-checklist.md`, built 1:1 from `CategoryList.dc.html`
and `lib/store.js`:

1. **Shared helpers and base styles**, first: the **Fake bridge**'s pending
   and failing options, the table base styles, the hook that settles a write,
   and the two utils that write counts.
2. **The domain of categories**: the three **Category kinds**, the 40
   **Category colours** and the choice of a colour.
3. **Categories in the Main process**: **Migration** 3 with the built-in
   Cash category, and four **Channels**, `categories:list`,
   `categories:create`, `categories:update` and `categories:merge`, each in
   place before the component that calls it.
4. **The renderer**: the fake categories story helper, the categories
   provider, CategoryList on the Categories **Page**, ColourPicker,
   CategoryFormModal and CategoryMergeModal, one component per ticket.
5. **Three End-to-end tests**: creating, renaming and merging a category,
   each written RED in the ticket that completes its flow.

After this feature the Categories **Page** shows one card with a table of
the stored categories. A fresh app holds only Cash, the **Built-in
category**. *New category* creates one with a name, a colour and a kind;
*Rename* changes its name and colour; *Delete and merge* removes it after the
user picks a **Replacement category**. Everything survives a restart.

## User Stories

**Seeing the categories**

1. As the user, I want a table of my categories on the Categories page, so
   that I see at a glance what my money can be filed under.
2. As the user, I want each row to show the category's colour as a small
   square before its name, so that I recognise it by colour elsewhere.
3. As the user, I want each row to show the kind as a tag, "Variable",
   "Fixed" or "Income", so that I know which spending I could save on.
4. As the user, I want each row to show how many transactions the category
   holds, right-aligned with German grouping, so that I can compare sizes.
5. As the user, I want each row to show how many rules point at the category,
   so that I know what fills it.
6. As the user, I want the card's title to say how many categories I have,
   "17 categories" or "1 category", so that I read the count without
   counting.
7. As the user, I want the line "Renaming updates everywhere. Deleting merges
   into a replacement." above the table, so that I know what both actions do
   before I press them.
8. As the user, I want my categories in the order I created them, Cash first,
   so that the list does not jump about.
9. As the user, I want the row under my pointer lightly tinted, so that I
   follow it across to its buttons.
10. As the user, I want nothing shown while the categories load, so that I
    never see a wrong or half-filled table.
11. As the user, I want "Couldn't load your categories" shown in place of the
    card when they cannot be read, so that I do not take the failure for an
    empty list and create categories twice.

**The built-in Cash category**

12. As the user, I want a fresh app to hold one category, Cash, so that cash
    withdrawals have a place from the first import on.
13. As the user, I want Cash marked "Built-in", so that I understand why it
    behaves differently.
14. As the user, I want to rename Cash and give it another colour, so that it
    fits my wording like any other category.
15. As the user, I want Cash's delete button disabled, with the tooltip
    "Built-in category, cannot be deleted", so that I know why it does not
    react.
16. As the user, I want to pick Cash as the replacement for another category,
    so that it takes part in a merge like the others.
17. As the user, I want the app to refuse to delete Cash even when the screen
    is bypassed, so that the built-in cash rule never loses its category.
18. As an existing user, I want Cash added to my **Database** when I start the
    new version, with my accounts and settings unchanged, so that updating
    costs me nothing.
19. As the user, I want no invented sample categories in my app, so that
    everything I see is mine.

**Creating a category**

20. As the user, I want *New category* to open a form with a name, a colour
    and a kind, so that I create a category in one step.
21. As the user, I want the first **Free colour** preselected, so that a new
    category is easy to tell from the others without my choosing.
22. As the user, I want "Variable" preselected as the kind, so that the most
    common case needs no click.
23. As the user, I want *Create* disabled while the name is empty or only
    spaces, so that I cannot store a nameless category.
24. As the user, I want spaces around the name dropped when I save, so that
    " Books" and "Books" look the same.
25. As the user, I want to give two categories the same name if I choose to,
    so that the app does not argue about my wording.
26. As the user, I want the form to close and the new row to appear at the
    end of the table, with 0 transactions and 0 rules, so that I see it
    worked.
27. As the user, I want *Cancel*, the close button, Esc and a click on the
    backdrop to close the form and store nothing, so that I can change my
    mind.
28. As the user, I want the form empty again each time I open it, so that an
    abandoned draft does not come back.

**Choosing a colour**

29. As the user, I want to choose among 40 colours sorted by hue in four rows
    of ten, so that I find the shade I have in mind.
30. As the user, I want the chosen colour framed in the accent colour, so
    that I see my choice.
31. As the user, I want colours other categories use dimmed and crossed out,
    so that I see which are taken.
32. As the user, I want a taken colour's tooltip to name its owner, "Used by
    Groceries", so that I know which category to change if I want it.
33. As the user, I want a taken colour not to be selectable, so that each
    colour means one category.
34. As the user, I want a category's own colour to stay selectable while I
    edit it, so that I can go back to it after trying others.
35. As the user, I want the hint "Crossed-out colours are taken; deleting a
    category frees its colour." below the picker, so that I know how to get a
    colour back.
36. As the user with all 40 colours in use, I want the taken colours
    pickable again, still crossed out, so that creating a category is never
    blocked.
37. As the user with all 40 colours in use, I want the colour of the category
    with the fewest transactions preselected, so that sharing confuses me
    least.
38. As the user with all 40 colours in use, I want the hint "All 40 colours
    are in use. Sharing with Groceries.", following the colour I pick, so
    that I know whose colour I share.
39. As the user, I want a colour freed at once when its category is deleted or
    recoloured, so that I can use it for the next one.
40. As a keyboard or screen-reader user, I want every colour to be a real
    button with a name and a pressed state, so that I can choose one without
    seeing it.

**Renaming a category**

41. As the user, I want *Rename* on a row to open a form with that category's
    name and colour filled in, so that I change only what I want.
42. As the user, I want the rename form to leave out the kind, so that I
    cannot change what past comparisons were built on.
43. As the user, I want *Save* to store the name and the colour and to update
    the row in place, so that the order of my list stays.
44. As the user, I want *Save* disabled while the name is empty, so that a
    category never loses its name.
45. As the user, I want a rename to show everywhere the category appears, so
    that I rename once.

**Deleting as a merge**

46. As the user, I want *Delete and merge* on a row to open a dialog titled
    with the category's name, "Delete “Groceries”", so that I am sure which
    one I delete.
47. As the user, I want the dialog to say how many transactions and rules
    move, "Its 214 transactions and 2 rules move to the replacement
    category.", so that I know the size of what I do.
48. As the user, I want to pick the replacement among all my other
    categories, whatever their kind, so that I decide where everything goes.
49. As the user, I want no replacement preselected and the danger button
    disabled until I pick one, so that nothing moves by accident.
50. As the user, I want the picked replacement shown with its colour, so that
    I recognise it.
51. As the user, I want the category gone from the table after *Delete and
    merge*, and its replacement still there, so that I see the merge worked.
52. As the user, I want no way to delete a category without a replacement, so
    that "nothing becomes uncategorised silently" stays true.
53. As the user, I want *Cancel* to close the dialog and change nothing, so
    that I can step back.

**Failures and slow writes**

54. As the user, I want the form or dialog to stay open as I left it when
    storing fails, so that I can try again without typing again.
55. As the user, I want an error snackbar that says what failed, "Couldn't
    create the category", "Couldn't save the changes" or "Couldn't delete the
    category", staying until I dismiss it, so that I do not miss it.
56. As the user, I want that error gone once the same action succeeds, so that
    no stale error stays on screen.
57. As the user, I want a second press while a write is pending to do nothing,
    so that I never create a category twice.

**Keeping the data**

58. As the user, I want my categories, with their colours, to be there after a
    restart, so that I set them up once.
59. As the user, I want a **Database** row the app cannot read to end in the
    error state instead of a guessed colour or kind, so that the screen never
    lies.

**Developers and later features**

60. As a developer, I want one place for the base styles of Industry's
    `.table`, so that the tables of six coming features look the same without
    six copies.
61. As a developer, I want one hook that locks, sends, reports and closes a
    write, so that every write form behaves alike, AccountFormModal included.
62. As a developer, I want the **Fake bridge** to keep a **Channel** pending or
    make it fail by option, so that every feature's **Stories** can show both.
63. As a developer of rules, the import and the comparison, I want the stored
    categories from one provider in the App, so that every **Page** reads the
    same list.
64. As a developer of rules and transactions, I want the merge to run in one
    place in the **Main process**, so that I extend it by the rows my feature
    adds.
65. As the maintainer, I want every ticket's RED step to run Prettier,
    ESLint, the typecheck and `lint:deps` before its commit, so that a
    mistake in a test file is not found only after the build.

## Implementation Decisions

**Scope of a ticket** (Q33–Q36, the human's scope)

- One component per ticket; shared helpers and base styles first; then the
  domain; then each **Channel** in the **Main process** before the component
  that calls it. Opening a modal from CategoryList is a ticket of its own,
  with the flow's **End-to-end test**.
- Every ticket says: before the RED commit, `node_modules/.bin/prettier
  --check <files>`, `node_modules/.bin/eslint <files>`, `npm run typecheck`
  and `npm run lint:deps` run on the RED state. The only findings allowed are
  those caused by a module or export the ticket is still to build: the import
  typecheck cannot find, the untyped values ESLint reports because of it, and
  `not-to-unresolvable`. Every other finding is fixed first; the RED report
  lists the ones left.
- No gate file and nothing under `.claude/` is touched.

**Shared helpers and base styles** (Q21, Q30–Q32, A1)

- **Fake bridge options.** `installFakeBridge(handlers, options?)` takes
  `pending` and `failing`, lists of **Channels** that never settle or that
  reject; both win over a handler for the same **Channel**.
  `installFakeAccounts` passes its own two options on and is unchanged for its
  callers.
- **Table base styles**, a module of `styles/`: the styled table, header
  cell, body row and cell of Industry's `.table` with `dashcash-dark.css` over
  it. Full width, collapsed borders, 14 px; header cells 11 px, upper case,
  letter-spaced, 60 % ink, a divider below, never wrapping; cells padded with
  `--space-2` and the 8 % line below; a body row under the pointer tinted with
  the text colour at 4 %. Header cells and cells take an `$align`. Existing
  **Tokens** cover all but the 4 % tint, which is a new one. YearTable keeps
  its own styles.
- **`useSettleWrite()`**, a cross-feature hook, returns `settle(send, error,
  onSuccess)`. While a write is pending it does nothing and does not call
  `send`. A success removes the error snackbar with the write's key, then
  calls `onSuccess`; a rejection shows the error snackbar (tone error, the
  given key and title) and calls nothing. Either way the lock is released.
  AccountFormModal drops its local copy for the hook, its behaviour and its
  **Stories** unchanged.
- **`formatCount(count)`** writes a whole number with German grouping,
  "1.234". **`describeCount(count, one, many)`** writes the count and its
  word, "1 rule", "2 rules", "0 rules", the number through `formatCount`
  (A1).

**Domain** (Q5–Q10)

- A new folder `categories/` in `packages/domain`; the ticket that creates it
  adds it to the folder list in `docs/conventions.md`.
- **Category kinds**: the ordered list `variable`, `fixed`, `income`, its
  type, the labels "Variable", "Fixed", "Income", and the guard
  `isCategoryKind`.
- **Category colours**: the type `CategoryColour` (the union of the numbers 1
  to 40), the ordered list `CATEGORY_COLOURS`, the guard `isCategoryColour`,
  and `COLOURS_BY_HUE`, the picker's order from store.js `CAT_HUES`. Colour
  values are **Tokens** and stay in the renderer, which indexes
  `theme.color.category` with the number.
- **Colour choice**, over anything with an id, a colour and a transaction
  count: `findColourOwner(categories, colour, exceptId?)` gives the first
  category with that colour; `areAllColoursTaken(categories, exceptId?)`;
  `pickNewColour(categories)` gives the first **Free colour** by number, else
  the colour of the category with the fewest transactions, the first of
  equals. `exceptId` leaves the category being edited out.
- Names are not unique, and nothing in the domain or in main refuses a taken
  colour: the form does, by disabling it.

**Schema** (Q11, Q13)

- **Migration** 3, `create the categories table`: `id` (text key), `name`,
  `colour` (integer), `kind`, `built_in` (0 or 1), and the row `cash`, "Cash",
  colour 10, `variable`, built in. Its values are literals; it imports nothing
  from the domain. No unique constraint. List order is creation order.
- Later tables reference a category without `ON DELETE`, so the **Database**
  refuses a delete that would leave one of their rows without a category.

**Contract** (Q14, Q15)

- `Category` (id, name, colour, kind, `builtIn`, `transactionCount`,
  `ruleCount`), `CategoryDraft` (name, colour, kind), `CategoryUpdate` (id,
  name, colour) and `CategoryMerge` (id, `replacementId`).
- `categories:list` answers `Category[]`; `categories:create`,
  `categories:update` and `categories:merge` take the three requests and
  answer `undefined`. There is no delete **Channel**.
- One guard per request, in the manner of the accounts guards: a name that is
  a string, not empty and equal to its trim; a **Category colour**; a
  **Category kind** on a draft; a string id on an update; exactly the two
  string ids, different from each other, on a merge.

**Main process** (Q14–Q17, A2)

- `listCategories` returns the stored categories in creation order, with both
  counts 0 until 14 and 15 count real rows. It throws on a row whose colour or
  kind is not one of the domain's, as `listAccounts` does on a malformed row
  (11 D5), which ends in the error state.
- `createCategory` stores a draft under a `crypto.randomUUID()` id, not built
  in. `updateCategory` stores the name and the colour, never the kind; an
  unknown id changes nothing and succeeds.
- `mergeCategory` deletes the category, in one transaction through
  `runInTransaction`. It throws for the **Built-in category**, whatever the
  replacement (A2); an unknown id on either side changes nothing and succeeds.
  14 and 15 move rules and transactions there before the delete.
- Each write throws and stores nothing when its request fails its guard. The
  handlers are registered in `startApp`, each with its **Channel**.

**Renderer data** (Q29, Q31)

- `CategoriesProvider` and `useCategories()`: `status` (`loading`, `ready`,
  `failed`), `categories`, `createCategory`, `updateCategory`,
  `mergeCategory`, the same contract as the accounts provider: one read at
  mount, a re-read after each write; a write resolves once both settled and
  rejects only when the write rejects; a failed re-read sets `failed`;
  `useCategories()` outside the provider throws. The App mounts it beside the
  accounts provider. Each write joins it in the ticket of the modal that
  sends it. The calls through the **Bridge** stay in the feature.
- `installFakeCategories(categories, options?)` has the shape of
  `installFakeAccounts`: an in-memory copy that answers `categories:list`,
  the options `pending`, `failing` and `handlers` for every other
  **Channel**, and the **Fake bridge**'s recorded requests. Each write
  **Channel** joins in the ticket that adds it in main. Created ids are
  `c101`, `c102` …, with both counts 0; a merge removes the category and adds
  its counts to the replacement. `SAMPLE_CATEGORIES` holds store.js's 17 with
  its transaction counts and its rules counted per category.
- A **Story** of the App installs one **Fake bridge** that also answers
  `categories:list`.

**Renderer components** (Q18–Q28)

- **CategoryList**, no props: a Card, padding `lg`, kicker "Categories", the
  title from `describeCount`; the muted line and the secondary sm *New
  category* Button; the table on the base styles with Name, Kind,
  Transactions, Rules and an unnamed 72 px column holding two ghost sm icon
  Buttons, "Rename" and "Delete and merge", the second disabled with its
  own tooltip for the **Built-in category**. Loading renders nothing; a
  failed read renders only the inline error Snackbar. It owns which modal is
  open and for which category.
- **ColourPicker**: `value`, `categories`, `exceptId?`, `onChange(colour)`. A
  grid of ten 30 px buttons per row with 6 px between, in hue order, each with
  a 16 px square of its colour, `aria-pressed` and a name that is also its
  title: "Used by Groceries" when another category owns the colour, else
  "Colour 3", with " (selected)" for the value. The border is the divider,
  accent-600 when selected, accent-400 under the pointer unless disabled. A
  colour another category owns, unless it is the value, is dimmed to 45 %,
  crossed out by a thin diagonal at 70 % and disabled; once all colours are
  taken it can be picked.
- **CategoryFormModal**: `open`, `categoryId?`, `onClose`. Without an id, or
  with `''`, it creates; with one it renames. Titles "New category" and
  "Rename category", buttons "Create" and "Save", Kind (Segmented) on create
  only. Each opening starts afresh; an unknown id renders nothing.
- **CategoryMergeModal**: `open`, `categoryId`, `onClose`. Title "Delete
  “Groceries”", subtitle "Nothing becomes uncategorised silently.", the text
  with both counts through `describeCount`, the Select of every other category
  with its swatch, the danger *Delete and merge*. Each opening starts with
  none picked; an unknown id renders nothing.
- Both modals send through `useSettleWrite` with the keys and titles
  `categories-create` "Couldn't create the category", `categories-update`
  "Couldn't save the changes", `categories-merge` "Couldn't delete the
  category".
- **CategoriesPage** keeps its title and subtitle, takes no props and shows
  CategoryList at the page's width. The two-column grid arrives with RuleList
  (14).
- Copy is verbatim from the prototype, except the singular "1 category" and
  "1 transaction" (Q21). Every colour, size and spacing is a **Token**; an
  existing one is used before a new one is added. An attribute no one sees is
  added only where the **Accessibility check** asks for it.

## Testing Decisions

- A good test asserts what a caller or the user sees: a returned value, the
  rows in a table, the requests the **Fake bridge** recorded, a label, a
  colour, a position, an accessible name, a row that appears or goes. It never
  asserts internals or a computed CSS keyword the browser may rename.
- **Domain** (Vitest, mutated by **Mutation testing**): the kinds, their order
  and labels and their guard; the 40 colours, the guard's edges (0, 1, 40, 41,
  1.5, a string) and the exact hue order, each colour once; `findColourOwner`
  (owner, none, `exceptId`, the first of two), `areAllColoursTaken` (39, 40,
  the edited category's own colour), `pickNewColour` (empty list, a gap,
  all taken, equal counts).
- **Contract** (Vitest): the **Channel** list gains each **Channel**; each
  guard accepts a valid request and rejects each failure named above.
- **Main** (Vitest, in-memory `node:sqlite`): **Migration** 3 creates the
  table with Cash, and migrates a version-2 **Database** with its accounts and
  settings kept; `listCategories` (order, `builtIn`, counts 0, a malformed
  row); `createCategory`, `updateCategory` and `mergeCategory` (what is
  stored, rejected requests write nothing, unknown ids, the refusal of the
  **Built-in category**, Cash as a replacement); `startApp`'s handler wiring.
- **Renderer units** (Vitest): the `api/` calls against a stubbed bridge;
  `formatCount` and `describeCount` (0, 1, 2, 1.234); `useCategories` and
  `useSettleWrite` outside their providers throw.
- **Story tests** (Storybook, `play`, **Accessibility check**):
  - the **Fake bridge** options, with the accounts **Stories** unchanged;
  - the table base styles: header, cells, alignment, the row under the
    pointer;
  - `useSettleWrite`: success, rejection, a second press, the retry that
    removes the error, a different error that stays; AccountFormModal's
    **Stories** stay green unchanged;
  - the fake categories helper and the provider, each proved by its own
    **Story**: loading, ready, failed, the re-read after each write, a
    rejected write, a failed re-read;
  - CategoryList: the 17 samples, only Cash, loading, failed read, the
    **Built-in category**'s row, opening and closing each modal, the row that
    appears, changes or goes;
  - ColourPicker: a free grid, taken colours, the value, the edited
    category's own colour, all taken, a pick, a press on a disabled colour,
    hover, keyboard focus;
  - CategoryFormModal: create defaults, each kind, disabled and enabled,
    trimming, the hint with free colours and with all taken, cancel, a fresh
    second opening, rename filled and without Kind, unknown id, rejected
    write, second press;
  - CategoryMergeModal: the text in singular and plural, no replacement, a
    picked one with its swatch, the options without the category itself,
    cancel, a fresh second opening, unknown id, rejected write, second press;
  - CategoriesPage with the list; the App with a `categories:list` answer.
- The **Stories** of modules in `styles/` and `hooks/` import nothing from the
  **Layers** above tokens, which `lint:deps` enforces (11 D6).
- Hover is checked by reading the `:hover` rule, focus driven with
  `userEvent.tab()`, resting colours read inside a container with
  `pointer-events: none` (`CLAUDE.md`, `docs/conventions.md`).
- **End-to-end tests** (Playwright), the feature's three main **User flows**,
  each RED in the ticket that completes it:
  - "Create a category": open Categories, *New category*, a name, *Create*;
    the row is there, also after a relaunch;
  - "Rename a category": create, *Rename*, a new name, *Save*; the row has the
    new name;
  - "Merge a category": create, *Delete and merge*, Cash as the replacement;
    the row is gone and Cash stays.
- Every new assertion is shown failing without its change before it is kept;
  every prop and every style rule has a **Story** that fails without it
  (`CLAUDE.md`, Tests).
- Deterministic: invented data only (store.js's sample categories), fixed fake
  ids, no network, no order dependence.
- The same agents write the code and its tests through the issue-loop's RED
  and GREEN steps (`CLAUDE.md`, Tests).
- Prior art: the tests of `accountTypes` and `balanceToday` (domain), of the
  accounts guards, **Migration** 2, `updateAccount` and `startApp` (main); the
  **Stories** of `fakeBridge`, `fakeAccounts`, `useAccounts`, `useSnackbars`,
  AccountList, AccountFormModal, YearTable and AccountsPage; the three
  accounts **End-to-end tests** with their `openAccounts` and `createAccount`
  helpers.

## Out of Scope

- RuleList, rules, the built-in cash rule, the count of rules and the page's
  two-column grid (14, 16).
- Transactions, their count, and moving them in a merge (15).
- UncategorisedList and the sidebar counter (18); CompareTable (23).
- Changing a category's kind after it is created.
- A starter set of categories, and store.js's `base`, which only feeds the
  prototype's sample spending.
- A unique name or a unique colour enforced by main or the **Database**.
- A Table **Component**, and moving YearTable onto the table base styles.
- The two additions to the gate-maintenance-2 row of
  `docs/feature-checklist.md`, which the pipeline session makes.

## Further Notes

- Both counts read 0 until 14 and 15. That is the true count, not a
  placeholder (Q15).
- Until the tickets that open the modals land, the buttons of CategoryList do
  nothing.
- Left out and listed in the tickets' Notes: the hint "All 40 colours are in
  use." without an owner, which cannot occur (Q24), and the page's grid, which
  changes nothing with one card (Q27).
- Each later feature that adds a table pointing at a category must extend the
  merge; if one forgets, the **Database** refuses the delete and the user sees
  "Couldn't delete the category".
- The feature PR's description lists the design log's assumptions under
  "Assumptions" (`docs/conventions.md`).

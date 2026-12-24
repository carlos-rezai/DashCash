# PRD: 16 rules

> Source: `design-log.md` (Grill-me, 2026-12-24, Q1–Q39; Assumptions from
> write-a-prd, A1–A4). Terms in bold are defined in
> `docs/ubiquitous-language.md`.

## Problem Statement

DashCash stores **Categories**, but nothing says which transaction belongs to
which one. The user would have to file every REWE and every AMAZON row by
hand, month after month. The Categories **Page** already promises "the one
rule list that fills them", and shows none; its *Rules* column reads 0 for
every category.

The import (18) and Uncategorised (20) both need to suggest a **Category** for
a transaction. Bank texts make that harder than comparing names: the same
merchant arrives with a legal suffix, a branch number or in capitals, and for
PayPal and Klarna the **Merchant** is always the provider, so only the
**Purpose** says what was bought.

## Solution

Row 16 of `docs/feature-checklist.md`, built 1:1 from `RuleList.dc.html`,
`CategoriesPage.dc.html` and `lib/store.js`:

1. **Shared helpers and base styles**, first: one hook that reads a stored
   list, used by the categories and the accounts provider, and the table's
   count cell and row of icon buttons.
2. **Rules in the Main process**: **Migration** 4 and four **Channels**,
   `rules:list`, `rules:create`, `rules:update` and `rules:delete`; real rule
   counts per category; a **Category merge** that moves the rules.
3. **The renderer**: RuleList beside CategoryList on the Categories **Page**,
   with search, filter, an edit modal and delete.
4. **The matching in the domain**: the **Normalised merchant**, the **Rule
   field** of a transaction and the one **Rule** that decides it, ready for 18
   and 20.
5. **Two End-to-end tests**: editing and deleting a rule, each written RED in
   the ticket that completes its flow.

After this feature the Categories **Page** has two columns: the categories,
and one list of all rules. The prototype has no button that creates a rule, so
in a fresh app the list is empty until the import (18) stores the first ones.

## User Stories

**Seeing the rules**

1. As the user, I want one table of all my rules on the Categories page, so
   that I know everything that files my transactions.
2. As the user, I want each row to show how the rule compares, "Exact" in the
   accent colour or "Contains" outlined, so that I tell an approved merchant
   from a keyword at a glance.
3. As the user, I want each row to show the pattern exactly as it is stored,
   so that I recognise what I or the import saved.
4. As the user, I want each row to show which text the rule reads,
   "Merchant", "Purpose · PayPal", "Purpose · Klarna" or "Merchant +
   purpose", so that I understand why it matches.
5. As the user, I want each row to show the category's colour and name, so
   that I see where the money goes.
6. As the user, I want each row to show its hits, right-aligned with German
   grouping, so that I see which rules do the work.
7. As the user, I want the card's title to count my rules, "13 rules · one
   list" or "1 rule · one list", so that I know there is no second list
   elsewhere.
8. As the user, I want a line above the table that explains the normalised
   merchant name and the purpose text of PayPal and Klarna, so that I can
   write a pattern that works.
9. As the user, I want the newest rule at the top, so that I find what I just
   saved.
10. As the user, I want the row under my pointer lightly tinted, so that I
    follow it across to its buttons.
11. As the user of a fresh app, I want an empty table titled "0 rules · one
    list" and no invented rules, so that everything I see is mine.
12. As the user, I want nothing shown in the rules' place while they load, so
    that I never see a wrong or half-filled table.
13. As the user, I want "Couldn't load your rules" in place of the card when
    the rules or their categories cannot be read, so that I do not take the
    failure for an empty list.
14. As the user, I want my categories still shown when only the rules cannot
    be read, so that one failure does not take the whole page.
15. As the user, I want categories and rules side by side in a wide window and
    below each other in a narrow one, so that both stay readable.

**Searching and filtering**

16. As the user, I want to search the rules by pattern, so that I find the
    rule for one merchant.
17. As the user, I want the same search to look at the category's name, so
    that I find everything that fills Groceries.
18. As the user, I want capitals and spaces around my query to make no
    difference, so that "amazon " finds "AMAZON".
19. As the user, I want to show only exact or only contains rules, so that I
    check the approved merchants or the keywords alone.
20. As the user, I want the search and the filter to work together, so that I
    narrow the list further.
21. As the user, I want "No rules match “…”." with my query when the search
    finds nothing, so that I know why the table is empty.
22. As the user, I want the title to go on counting all rules while I search,
    so that I do not think rules are gone.

**Editing a rule**

23. As the user, I want *Edit rule* on a row to open a form with that rule's
    four values filled in, so that I change only what I want.
24. As the user, I want to switch between "Exact" and "Contains" and read a
    hint that explains the chosen one, so that I pick the right one.
25. As the user, I want to correct the pattern, so that a rule that never
    matched starts to work.
26. As the user, I want to choose the field among "Merchant", "Purpose ·
    PayPal" and "Purpose · Klarna", so that the rule reads the text that says
    something.
27. As the user, I want to choose the category among all of mine, each with
    its colour, so that I redirect a rule in one step.
28. As the user, I want the form to tell me that the change applies to future
    imports and that past transactions keep their category, so that nothing
    changes behind my back.
29. As the user, I want *Save rule* disabled while the pattern is empty or
    only spaces, so that I cannot store a rule that means nothing.
30. As the user, I want spaces around the pattern dropped and everything else
    kept as typed, so that "LIDL" stays "LIDL".
31. As the user, I want the form to close and the row to change in its place,
    so that I see it worked and the order stays.
32. As the user, I want *Cancel*, the close button, Esc and a click on the
    backdrop to close the form and store nothing, so that I can change my
    mind.
33. As the user, I want the form to start from the stored values each time I
    open it, so that an abandoned draft does not come back.
34. As the user, I want to keep two equal rules if I made them, so that the
    app does not argue about my list.

**Deleting a rule**

35. As the user, I want *Delete rule* on a row to remove the rule at once, so
    that tidying up is quick.
36. As the user, I want to delete a second rule while the first delete is
    still on its way, so that one slow write does not hold me up.
37. As the user, I want the category's rule count to drop with the rule, so
    that both columns tell the same story.

**The built-in cash rule**

38. As the user, I want the built-in rule marked "Built-in", so that I
    understand why it behaves differently.
39. As the user, I want its delete button disabled, with the tooltip
    "Built-in cash rule, cannot be deleted", so that I know why it does not
    react.
40. As the user, I want to edit the built-in rule and find its field "Merchant
    + purpose" selected, so that saving does not silently change it.
41. As the user, I want the app to refuse to delete the built-in rule even
    when the screen is bypassed, so that cash withdrawals always have a rule.

**Rules and categories together**

42. As the user, I want each category's *Rules* count to be the real number,
    so that I know what fills it.
43. As the user, I want the rules of a category I delete to move to its
    replacement, so that they go on working.
44. As the user, I want the moved rules to show the replacement's name at
    once, so that I see where they went.
45. As the user, I want a renamed or recoloured category to show its new name
    and colour in the rule list, so that I rename once.
46. As the user, I want a rule moved to another category to change both
    categories' counts, so that the counts stay true.

**Matching a transaction (applied by 18 and 20)**

47. As the user, I want "REWE Markt GmbH" and "rewe markt 4471" to count as
    the same merchant, so that one rule covers every branch.
48. As the user, I want a keyword to match anywhere in the text, whatever its
    capitals, so that "AMAZON" catches "Amazon EU S.A.R.L.".
49. As the user, I want names with umlauts kept whole, "Käse Müller" as "käse
    müller", so that German merchants match.
50. As the user, I want a PayPal or Klarna payment matched by its purpose, so
    that Spotify through PayPal is a subscription and not "PayPal".
51. As the user, I want a merchant rule never to match a PayPal or Klarna
    payment, so that one rule cannot file everything I pay that way.
52. As the user, I want an exact rule to win over a contains rule, and the
    newest to win among equals, so that my last correction decides.
53. As the user, I want a pattern with nothing left after normalising to match
    nothing, so that a rule "4471" does not file every transaction.
54. As the user, I want a transaction no rule matches to get no suggestion, so
    that the app never guesses.

**Failures and slow writes**

55. As the user, I want the form to stay open as I left it when saving fails,
    so that I can try again without typing again.
56. As the user, I want an error snackbar, "Couldn't save the rule" or
    "Couldn't delete the rule", staying until I dismiss it, so that I do not
    miss it.
57. As the user, I want that error gone once the same action succeeds, so that
    no stale error stays on screen.
58. As the user, I want a rule to stay in the table when its delete fails, so
    that the screen shows what is stored.
59. As the user, I want a second press while a write is pending to do nothing,
    so that nothing is sent twice.

**Keeping the data**

60. As the user, I want my rules, my edits and my deletions to survive a
    restart, so that I teach the app once.
61. As an existing user, I want the rules added to my **Database** when I start
    the new version, with my accounts, categories and settings unchanged, so
    that updating costs me nothing.
62. As the user, I want a rule never to point at a category that does not
    exist, so that no suggestion leads nowhere.
63. As the user, I want a stored rule the app cannot read to end in the error
    state instead of a guessed match or field, so that the screen never lies.

**Developers and later features**

64. As a developer, I want one hook that reads a stored list at start and
    again on demand, so that the third list needs no third copy.
65. As a developer, I want the table's count cell and row of icon buttons
    shared, so that coming tables look the same without copies.
66. As a developer of the import, I want one function that names the rule for a
    merchant and a purpose, so that the wizard only calls it.
67. As a developer of Uncategorised, I want one function that says which
    **Rule field** a transaction has, so that "Save as exact rule" and the
    matching agree.
68. As a developer of the import and Uncategorised, I want `rules:create`
    ready in main, so that both store a rule the same way.
69. As the maintainer, I want every ticket small enough for one issue-loop
    step, so that no step runs over its 100k-token budget as 14 of 25 did in
    13.
70. As the maintainer, I want every ticket's RED step to run Prettier, ESLint,
    the typecheck and `lint:deps` before its commit, so that a mistake in a
    test file is not found only after the build.

## Implementation Decisions

**Scope of a ticket** (Background, decided by the human; Q36–Q38, A4)

These bind the plan and the tickets:

- **One component per ticket**, and shared helpers and base styles first.
  Then each **Channel** in the **Main process** before the component that calls
  it. Opening a modal from its list is a ticket of its own, with the flow's
  **End-to-end test**.
- **Smaller than in 13**, where 14 of the 25 test-writing steps went over the
  100k-token budget. A ticket writes the tests of only one of these: one domain
  module; one db module with its **Channel**; the **Migration**; one helper or
  hook; or one state group of one component. RuleList is cut into its table, its
  search and filter, and its delete; RuleFormModal into its form and its save.
  A plan step that holds two of them becomes two tickets.
- **A ticket names what to read** (A4). It lists by name the existing tests and
  **Stories** it extends or updates, and one existing test to follow. The files
  that grow with every **Channel** or story are over 1.000 lines long (the
  **Contract**'s and `startApp`'s tests, the **Stories** of CategoryList,
  CategoryFormModal and the App), so a step reads only the named parts.
- **RED checks.** Every ticket says: before the RED commit,
  `node_modules/.bin/prettier --check <files>`, `node_modules/.bin/eslint
  <files>`, `npm run typecheck` and `npm run lint:deps` run on the RED state.
  The only findings allowed are those caused by a module, export, prop, field
  or **Channel** the ticket is still to build: the import or part typecheck
  cannot find, the untyped values ESLint reports because of it, and
  `not-to-unresolvable`. Every other finding is fixed before the commit; the
  RED report lists the ones left.
- No gate file and nothing under `.claude/` is touched.

**Shared helpers and base styles** (Q33, Q34)

- **`useStoredList(read)`**, a cross-feature hook: `status` (`loading`,
  `ready`, `failed`), `items` (empty unless ready) and `reRead`, which never
  rejects and keeps its identity. It reads once at mount; a read, first or
  later, ends in ready or failed; a re-read keeps the old items on screen until
  it settles. The categories and the accounts provider move onto it, one ticket
  each, their state, behaviour and **Stories** unchanged.
- **Table base styles** gain CategoryList's right-aligned tabular count cell,
  its row of icon buttons (right, 2 px apart) and its 72 px head cell. The two
  **Tokens** are renamed after the table. CategoryList uses them and looks as
  before.

**Domain**, a new folder `rules/` in `packages/domain` (Q5–Q13, A1)

- **Rule matches**: the ordered list `exact`, `contains`, its type, the labels
  "Exact" and "Contains", the guard `isRuleMatch`.
- **Rule fields**: the ordered list `merchant`, `paypalPurpose`,
  `klarnaPurpose`, `merchantAndPurpose`, its type, the labels "Merchant",
  "Purpose · PayPal", "Purpose · Klarna" and "Merchant + purpose", the guard
  `isRuleField`.
- **`normaliseMerchant(text)`**: lower case; without digits; then without the
  legal suffixes `gmbh`, `ag`, `s.a.r.l.`, `se`, `e.k.`, `kg`, `inc` and `pbc`
  as whole words, a word being letters and digits of any alphabet; runs of
  spaces as one and none at the ends. Normalising twice changes nothing. It
  takes a **Purpose** or a **Pattern** too. It departs from store.js's
  expression in the three places the design log names (Q8).
- **`pickRuleField(merchant)`**: `paypalPurpose` when the merchant contains
  "paypal", else `klarnaPurpose` when it contains "klarna", in any case, else
  `merchant`. Never `merchantAndPurpose`.
- **`findMatchingRule(rules, { merchant, purpose })`**: the one deciding rule,
  or `undefined`. A `merchantAndPurpose` rule reads the merchant and the purpose
  of every transaction, joined by a space and normalised as one text (A1); any
  other rule applies only when its field is the transaction's, and reads the
  normalised merchant or purpose. The normalised pattern must equal the text
  (`exact`) or be contained in it (`contains`); an empty one matches nothing.
  Exact before contains, then list order, so the newest.
- Nothing in the app calls the last three yet: 18 and 20 do.

**Schema** (Q14, Q15)

- **Migration** 4, `create the rules table`: `id` (text key), `match_type`,
  `pattern`, `field`, `category_id` (references a category, without `ON
  DELETE`) and `built_in` (0 or 1). No row, no unique constraint. The
  **Database** itself then refuses a rule on an unknown category, and the delete
  of a category that still has rules.
- List order is newest first.

**Contract** (Q16, Q17)

- `Rule` (id, match, pattern, field, `categoryId`, `builtIn`, `hits`),
  `RuleDraft` (match, pattern, field, `categoryId`), `RuleUpdate` (a draft with
  an id) and `RuleDelete` (the id alone).
- `rules:list` answers `Rule[]`; `rules:create`, `rules:update` and
  `rules:delete` take the three requests and answer `undefined`.
- One guard per request, in the manner of the categories' and accounts' guards:
  a **Rule match**, a **Rule field**, a pattern that is a string, not empty and
  equal to its trim, and a string `categoryId`; a string id on an update;
  exactly the one string id on a delete.

**Main process** (Q16–Q20)

- `listRules` returns the stored rules, newest first, with **Hits** 0 until
  transactions exist (17, 18). It throws on a row whose match or field is not
  one of the domain's, as `listCategories` does on a malformed row, which ends
  in the error state.
- `createRule` stores a draft under a `crypto.randomUUID()` id, not built in.
  Two equal rules are allowed.
- `updateRule` stores the four values, of a built-in rule too, and never
  whether it is built in. An id that names no rule throws.
- `deleteRule` throws for a built-in rule; an unknown id changes nothing and
  succeeds.
- Each write throws and stores nothing when its request fails its guard, and so
  does a create or update whose category does not exist.
- `listCategories` counts each category's rules. `mergeCategory` moves the
  rules, a built-in one included, to the **Replacement category** before it
  deletes, in the same transaction; its refusals stay as they are.
- The handlers are registered in `startApp`, each with its **Channel**.

**Renderer data** (Q17, Q32, Q35, A2, A3)

- `CategoriesProvider` reads both lists, each through `useStoredList`.
  `useCategories()` keeps its state. A new `useRules()` gives `status`,
  `rules`, `updateRule` and `deleteRule`, and throws outside the provider.
- At mount the provider reads the categories and the rules, asked in that order
  and without waiting for each other (A2). Creating or updating a category
  re-reads the categories; a merge, a rule's update and a rule's delete re-read
  the rules, then the categories, also when the first of the two reads fails.
  A write resolves once its re-reads have settled and rejects only when the
  write rejects, then without a re-read.
- The two statuses are independent: failed rules leave CategoryList as it is.
- The calls through the **Bridge** stay in the feature. `rules:create` has none
  until 18.
- Existing **Stories** that pin the provider's exact requests get `rules:list`
  added, in a ticket that names them: those of `useCategories`,
  CategoryFormModal and CategoryMergeModal. A **Story** of the App that installs
  its own **Fake bridge** also answers `rules:list`.
- `installFakeCategories` takes an option `rules`, none by default. It answers
  `rules:list`, and `rules:update` and `rules:delete` from the ticket that adds
  each in main, refusing what main refuses. A merge also moves the rules. It
  keeps the `ruleCount`s it is given and only adds and takes off what a write
  moves (A3), so every existing **Story** stays as it is. `SAMPLE_RULES` holds
  store.js's 13 with their hits, the built-in one first.

**Renderer components**, in the categories feature (Q21–Q30)

- **RuleList**, no props: a Card, padding `lg`, kicker "Rules", the title from
  `describeCount` with " · one list". In it, from the top:
  - a wrapping row, gap `--space-3`: the sm search Input (icon `search`,
    placeholder "Search pattern or category"), growing from at least 200 px, and
    the sm Segmented "All", "Exact", "Contains";
  - the muted 13 px line "Matching runs on the normalised merchant name (lower
    case, legal suffixes and reference numbers removed). For PayPal and Klarna
    it uses the purpose text.";
  - the table on the base styles: Match (90 px; Tag, accent or outline),
    Pattern (tabular figures; 6 px after it, wrapping, the outline Tag
    "Built-in"), Field (muted), Category (Swatch 10 px, gap 8 px, name), Hits
    (count cell, muted, through `formatCount`) and the unnamed 72 px column with
    two ghost sm icon Buttons, `pencil` "Edit rule" and `trash` "Delete rule",
    the second disabled on a built-in rule and titled "Built-in cash rule,
    cannot be deleted";
  - with a query and no row, the muted 14 px line "No rules match “…”." below
    the table's head, with the query as typed. No row and no query: the head
    alone.
- A category the list does not hold reads "None" with a transparent swatch, and
  the search does not find it by that word, as in the prototype.
- The search looks for the trimmed query, in any case, in the pattern as stored
  and in the category's name. Search and filter are not kept across visits.
- Loading and failed: failed when either read failed, showing only the inline
  error Snackbar "Couldn't load your rules"; else nothing while either loads.
- Each row settles its own delete through `useSettleWrite`, so a pending one
  blocks only itself. Delete asks no question.
- **RuleFormModal**: `open`, `ruleId`, `onClose`. Title "Edit rule", subtitle
  "Applies to future imports; past transactions keep their category." Match type
  (Segmented **md**) with the hint "A merchant you approved once." or "A keyword
  anywhere in the field, e.g. AMAZON."; Pattern (Input); Field and Category
  (Selects) in two equal columns, gap `--space-3`; "Cancel" and the primary
  "Save rule" with `check`. Field offers the prototype's three, and "Merchant +
  purpose" as a fourth only for a rule that has it. *Save rule* is disabled
  while the trimmed pattern is empty. Each opening starts from the stored
  values; an id that names no rule renders nothing.
- RuleList opens it through `useDialog`, so a save that finishes late closes
  only the form it was sent from. There is one dialog, so no `onSuccess` prop.
- Both writes go through `useSettleWrite` with the keys and titles
  `rules-update` "Couldn't save the rule" and `rules-delete` "Couldn't delete
  the rule".
- **CategoriesPage** keeps its title and subtitle, takes no props and shows
  CategoryList and RuleList in a grid of columns at least 520 px wide that share
  the width and wrap, gap `--space-6`, aligned at the top. RuleList is exported
  from the feature.
- Copy is verbatim from the prototype, except the singular "1 rule" (Q24).
  Every colour, size and spacing is a **Token**; an existing one is used before
  a new one is added. An attribute no one sees is added only where the
  **Accessibility check** asks for it. A prototype rule that changes nothing
  visible is left out and listed in its ticket's Notes.

## Testing Decisions

- A good test asserts what a caller or the user sees: a returned value, the
  rows in a table, the requests the **Fake bridge** recorded, a label, a colour,
  a position, an accessible name, a row that changes or goes. It never asserts
  internals or a computed CSS keyword the browser may rename.
- **Domain** (Vitest, mutated by **Mutation testing**):
  - matches and fields: order, labels, guards with an unknown word, a wrong
    case and a non-string;
  - `normaliseMerchant`: capitals, each of the eight suffixes, a suffix inside
    a word ("Agentur", "Sekt") kept, one at the end after a full stop, umlauts,
    digits, a suffix with digits ("AG24"), spaces, an empty text, and twice
    equal to once;
  - `pickRuleField`: PayPal, Klarna and neither, in any case, and both in one
    name;
  - `findMatchingRule`: equal and contained for each field, provider and
    non-provider transactions, a pattern in capitals or with a suffix, an empty
    normalised pattern, an empty purpose, exact over a newer contains, the first
    of two equals, no match, no rules, and store.js's `importSample` rows with
    their suggestions, the cash withdrawal left out (18).
- **Contract** (Vitest): the **Channel** list gains each **Channel**; each guard
  accepts a valid request and rejects each failure named above.
- **Main** (Vitest, in-memory `node:sqlite`): **Migration** 4 creates the empty
  table and migrates a version-3 **Database** with its accounts, categories and
  settings kept; `listRules` (order, `builtIn`, hits 0, a malformed row);
  `createRule`, `updateRule` and `deleteRule` (what is stored, rejected requests
  and unknown categories write nothing, unknown ids, the refusal for the
  built-in rule, two equal rules); `listCategories` with several, one and no
  rules; `mergeCategory` moving the rules, a built-in one included, and moving
  none when it refuses or an id is unknown; `startApp`'s handler wiring.
- **Renderer units** (Vitest): the `api/` calls against a stubbed bridge;
  `useRules` outside its provider throws.
- **Story tests** (Storybook, `play`, **Accessibility check**):
  - `useStoredList`: loading, ready, failed, a re-read that changes the items,
    a failed re-read, and one after a failure; the **Stories** of both providers
    stay green unchanged;
  - the table's count cell, row of buttons and head cell; CategoryList's
    **Stories** stay green unchanged;
  - the fake categories helper with rules, and the provider: both reads at
    mount, one loading or failed while the other is ready, the re-reads after a
    merge and after each rule write, a rejected write;
  - RuleList's table: the 13 samples, one rule, none, loading and failed for
    each of the two reads, the built-in row, a category it does not know;
  - RuleList's search and filter: by pattern, by category, in any case, with
    spaces, each filter, both together, no match, the title that stays;
  - RuleList's edit and delete: opening and closing, the row that changes or
    goes, the counts of CategoryList beside it, a rejected delete, a second
    press, two deletes at once, a retry that removes the error, a late save that
    leaves a later form open;
  - RuleFormModal: filled from the rule, each hint, each field, the built-in
    rule's fourth field, disabled and enabled, trimming, cancel, a fresh second
    opening, unknown id, rejected write, second press;
  - CategoriesPage: two columns when wide, one when narrow, aligned at the top;
    the App with a `rules:list` answer.
- The **Stories** of modules in `styles/` and `hooks/` import nothing from the
  **Layers** above tokens, which `lint:deps` enforces.
- Hover is checked by reading the `:hover` rule, focus driven with
  `userEvent.tab()`, resting colours read inside a container with
  `pointer-events: none` (`CLAUDE.md`, `docs/conventions.md`).
- **End-to-end tests** (Playwright), the feature's two main **User flows**, each
  RED in the ticket that completes it:
  - "Edit a rule": *Edit rule*, a new pattern, *Save rule*; the row has it, also
    after a relaunch;
  - "Delete a rule": *Delete rule*; the row is gone, also after a relaunch.

  No page creates a rule yet, so a shared helper stores one on Cash through the
  **Bridge** with `rules:create` and relaunches the app, which then reads it at
  start.
- Every new assertion is shown failing without its change before it is kept;
  every prop and every style rule has a **Story** that fails without it
  (`CLAUDE.md`, Tests).
- Deterministic: invented data only (store.js's samples), no network, no order
  dependence.
- The issue-loop's agents write both the code and its tests, in its RED and
  GREEN steps (`CLAUDE.md`, Tests).
- Prior art: the tests of `categoryKinds` and `chooseColour` (domain), of the
  categories' guards, **Migration** 3, `updateCategory`, `mergeCategory`,
  `deleteAccount` and `startApp` (main); the **Stories** of `useCategories`,
  `useSettleWrite`, `useDialog`, the table base styles, `fakeCategories`,
  CategoryList, CategoryFormModal and CategoriesPage; the three categories
  **End-to-end tests** with their helpers.

## Out of Scope

- Creating a rule on a page; "Save as exact rule" (20).
- The stored built-in cash rule and how its three keywords are matched, applying
  rules to rows, the rule a manual change saves, and a source tag (18).
- Transactions, and **Hits** above 0 (17, 18).
- Changing the category of past transactions when a rule changes.
- Warning about equal, contradicting or useless rules; sorting the table;
  ordering rules by hand; regular expressions.
- A confirmation before a delete, and an undo.
- A provider of its own for the rules, and a Table **Component**.
- The two additions to the gate-maintenance-2 row of
  `docs/feature-checklist.md`, which the pipeline session makes.

## Further Notes

- A real app shows "0 rules · one list" above an empty table until 18. That is
  the true state, not a placeholder (Q3).
- **Hits** read 0 until 17 and 18; the true count, as the categories'
  transactions are (Q19).
- Until the tickets that wire them land, RuleList's two buttons do nothing.
- `rules:create` and the matching have no caller in the app until 18 and 20;
  their own tests, the **Mutation run** and, for `rules:create`, the two
  **End-to-end tests** prove them.
- Tickets that change the code behind a **User flow**, the two provider moves
  included, finish with `npm run verify:full`.
- The feature PR's description lists the design log's assumptions under
  "Assumptions" (`docs/conventions.md`).

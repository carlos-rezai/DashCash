# 16 rules: design log

## Grill-me, 2026-12-24

### Background

Features 01 to 15 are merged. Categories (13) runs end to end: domain,
**Contract**, `main/db/`, provider, **Feature components**, **Page**. The
Categories page shows only CategoryList; `ruleCount` is always 0. No
transaction exists yet: the import is 17 and 18, UncategorisedList 20.

Row 16 of `docs/feature-checklist.md`: "Merchant normalisation, exact and
contains rules, PayPal and Klarna purpose matching, RuleList".

**Decided by the human**, not assumptions; every later planner follows them:

- **one component per ticket**;
- **shared helpers and base styles come first**;
- **smaller tickets than in 13**, where 14 of the 25 test-writing steps went
  over the 100k-token budget;
- **in every ticket the RED step runs Prettier, ESLint, typecheck and
  `lint:deps` before its commit**.

The human's corrections to 11 (its Implementation Results D1 to D4) hold here
too: no invented value in the app, an error state for a failed read, an error
snackbar for a failed write that the same action's success removes.

Source text: `lib/store.js`, `docs/design/SPEC.md`, `RuleList.dc.html`,
`CategoriesPage.dc.html`, `UncategorisedList.dc.html`, `docs/concept.md`.
Target language: `CLAUDE.md`, `docs/conventions.md`,
`docs/ubiquitous-language.md`, `docs/quality-gates.md` and the code.

State on 2026-12-24 (checked):

- `MIGRATIONS` has versions 1 to 3; `openDatabase` turns foreign keys on, and
  SQLite then refuses to delete a category a row still references.
- `categories:merge` only deletes the category; `listCategories` returns both
  counts as 0.
- The accounts and the categories provider repeat one shape: read at mount,
  keep `loading`, `ready` or `failed`, re-read after a write.
- `styles/table`, `styles/modalActions`, `hooks/useDialog`,
  `hooks/useSettleWrite`, `describeCount`, `formatCount` and the story helpers
  of 13 and 14 exist and are reused.
- The **Layer rule** lets only `main/db/` import `node:sqlite`, so an
  **End-to-end test** cannot write to the **Database** itself.

### Problem

Store **Rules**, let the user search, filter, edit and delete them on the
Categories page, 1:1 with `RuleList.dc.html`, and give the domain the matching
that the import (18) and Uncategorised (20) will apply.

### Questions and Answers

**Scope**

1. *Feature name and number?* `rules`, row 16; folder
   `docs/features/16-rules/`, branch `feat/16-rules`; row status
   `in-progress`.
2. *What is in?* The normalisation and the matching in the domain; a
   **Migration** and four **Channels**; real rule counts and rules that move in
   a **Category merge**; RuleList with its edit modal; the two columns of the
   Categories page; shared helpers and base styles; two **End-to-end tests**
   (Q31).
3. *What is out, and where does it go?* The stored built-in cash rule and how
   its three keywords are matched, applying rules to rows, creating a rule by
   a manual change and propagating it (18, whose row names them);
   transactions, so also the counting of **Hits** (17, 18); "Save as exact
   rule" (20). The prototype has no button that creates a rule, so RuleList
   has none (`RuleList.dc.html`): in the running app the list stays empty until
   18.
4. *Which test layers?* As 13 Q4: Vitest for the domain, the guards, the
   **Migration**, the db modules, the handlers and `api/`; **Story tests** for
   the components, the hook, the provider, the page and the styles; Playwright
   for the two **User flows**. The issue-loop's agents write both the code and
   its tests; the PRD says so (`CLAUDE.md`, Tests).

**Domain, `packages/domain/src/rules/`**

5. *The two match types?* store.js `match`, RuleList's labels and hints, in
   `rules/ruleMatches/`:
   ```ts
   export const RULE_MATCHES = ['exact', 'contains'] as const;
   export type RuleMatch = (typeof RULE_MATCHES)[number];
   export const RULE_MATCH_LABELS: Readonly<Record<RuleMatch, string>>;
   // 'Exact', 'Contains'
   export function isRuleMatch(value: unknown): value is RuleMatch;
   ```
6. *The fields?* store.js `field` and RuleList's `fieldOpts`, in
   `rules/ruleFields/`. **Assumption:** they are kept as keys with a label,
   not as the shown text:
   ```ts
   export const RULE_FIELDS = [
     'merchant', 'paypalPurpose', 'klarnaPurpose', 'merchantAndPurpose',
   ] as const;
   export type RuleField = (typeof RULE_FIELDS)[number];
   export const RULE_FIELD_LABELS: Readonly<Record<RuleField, string>>;
   // 'Merchant', 'Purpose · PayPal', 'Purpose · Klarna', 'Merchant + purpose'
   export function isRuleField(value: unknown): value is RuleField;
   ```
   The fourth is the field of the built-in cash rule (store.js `u0`). Reason:
   the kinds and types of 11 and 13 are kept the same way, and a changed label
   then needs no **Migration**. Overturn by storing the labels.
7. *How is a merchant normalised?* `rules/normaliseMerchant/`, store.js
   `normalise`: lower case; without the legal suffixes `gmbh`, `ag`,
   `s.a.r.l.`, `se`, `e.k.`, `kg`, `inc` and `pbc` as whole words; without
   digits; runs of spaces as one, none at the ends. "REWE Markt GmbH" becomes
   "rewe markt". The purpose text goes through the same function
   (`UncategorisedList.dc.html`).
8. *store.js's expression has three slips. Copy them?* **Assumption:** no:
   - its `\b` after a full stop never matches at the end, so "AMAZON EU
     S.A.R.L." keeps its suffix; ours gives "amazon eu";
   - its `\b` takes an umlaut for a word's end, so "Käse Müller" becomes
     "kä müller"; ours keeps "käse müller", a word being letters and digits of
     any alphabet;
   - it removes digits after the suffixes, so "Bahn AG24" becomes "bahn ag" and
     only a second pass gives "bahn"; ours removes digits first, so
     normalising twice changes nothing.

   Reason: store.js lists the suffixes it fails to remove, and RuleList tells
   the user "legal suffixes and reference numbers removed". Checked on every
   merchant and purpose of store.js: only "AMAZON EU S.A.R.L." differs.
   Overturn by copying the expression.
9. *Which field does a transaction have?* `rules/pickRuleField/`:
   `pickRuleField(merchant): RuleField` gives `paypalPurpose` when the merchant
   contains "paypal", else `klarnaPurpose` when it contains "klarna", in any
   case, else `merchant` (`UncategorisedList.dc.html`, `via`). 20 uses it too.
10. *Which text does a rule read?* A `merchant` rule the normalised merchant,
    a `paypalPurpose` or `klarnaPurpose` rule the normalised purpose, a
    `merchantAndPurpose` rule both, joined by a space. **Assumption:** the
    first three apply only to transactions with that field (Q9), so a
    `merchant` rule never matches a PayPal or Klarna transaction. Reason: "For
    PayPal and Klarna it uses the purpose text" (`RuleList.dc.html`;
    `docs/concept.md`, Rules): the payee is always the provider and says
    nothing. Overturn by letting `merchant` rules read every merchant.
11. *When does a rule match?* `exact`: its pattern equals the text;
    `contains`: the text contains it ("A keyword anywhere in the field").
    **Assumption:** the pattern is normalised for the comparison too, and one
    that has nothing left matches nothing. Reason: the text is lower case
    without suffixes and numbers, so "AMAZON" or an edited "REWE Markt GmbH"
    could never match otherwise, and an empty keyword is contained in every
    text. Overturn by comparing in lower case only.
12. *Which rule wins when several match?* `rules/findMatchingRule/`:
    ```ts
    type MatchableRule = { match: RuleMatch; pattern: string; field: RuleField };
    findMatchingRule<Rule extends MatchableRule>(
      rules: readonly Rule[],
      transaction: { merchant: string; purpose: string },
    ): Rule | undefined
    ```
    **Assumption:** an exact rule before a contains rule, then the first in
    list order, so the newest (Q15). Reason: a manual change saves an exact
    rule because the suggestion was wrong (SPEC §4, Import step 3); next time
    it must win over the contains rule that gave the wrong one, and over an
    older exact one. Overturn by list order alone. Checked: Q7 to Q12 together
    give every row of store.js's `importSample` its `suggestion`, except the
    cash withdrawal, which needs 18's keywords.
13. *Who calls this in 16?* Nobody in the app: the row asks for the matching,
    and 18 and 20 apply it. The domain tests and the **Mutation run** prove it.

**Main process and Contract**

14. *Which schema?* **Assumption:** **Migration** 4, `create the rules table`,
    without a row:
    ```sql
    CREATE TABLE rules (
      id TEXT PRIMARY KEY,          -- crypto.randomUUID() in main
      match_type TEXT NOT NULL,
      pattern TEXT NOT NULL,
      field TEXT NOT NULL,
      category_id TEXT NOT NULL REFERENCES categories(id),
      built_in INTEGER NOT NULL     -- 0 or 1
    );
    ```
    Reason: as 13 Q13; without `ON DELETE` the **Database** itself refuses a
    delete that would leave a rule without a category. The 13 rules of store.js
    are sample data and live in the story helper (11 D1). `built_in` is there
    for 18's cash rule, since RuleList shows it.
15. *In which order?* Newest first: store.js puts a new rule at the front
    (`unshift`), so `ORDER BY rowid DESC`.
16. *Which Channels and types?* **Assumption:**
    ```ts
    export type Rule = {
      id: string; match: RuleMatch; pattern: string; field: RuleField;
      categoryId: string; builtIn: boolean; hits: number;
    };
    export type RuleDraft = {
      match: RuleMatch; pattern: string; field: RuleField; categoryId: string;
    };
    export type RuleUpdate = RuleDraft & { id: string };
    export type RuleDelete = { id: string };
    // 'rules:list':   { request: undefined;  response: Rule[] }
    // 'rules:create': { request: RuleDraft;  response: undefined }
    // 'rules:update': { request: RuleUpdate; response: undefined }
    // 'rules:delete': { request: RuleDelete; response: undefined }
    ```
    with one guard per request, used by main before writing: an empty or
    untrimmed pattern, an unknown match or field, or a missing id rejects. The
    db modules are `listRules`, `createRule`, `updateRule` and `deleteRule`,
    each in its own folder (13 Q14).
17. *Why `rules:create`, when no page calls it yet?* **Assumption:** it is
    built in the **Contract** and in main only, with no `api/` call. Reason: it
    is the other half of store.js `saveRule`, which SPEC §3 lists for RuleList;
    18 and 20 send it; and it is the only way an **End-to-end test** can have a
    rule to edit or delete (Q31). Overturn by leaving it to 18, together with
    the two end-to-end tests.
18. *What does a write refuse?* An update of an id that names no rule throws
    and stores nothing (14 tickets 01 and 02), and so does a create or update
    whose category does not exist (the foreign key). A delete of an unknown id
    changes nothing and succeeds (store.js `deleteRule`). Main refuses to
    delete a built-in rule (SPEC §4, Import, Cash); it may be edited, since
    RuleList leaves its *edit* button enabled. Two equal rules are allowed:
    store.js checks nothing.
19. *What do **Hits** hold?* **Assumption:** 0, set by `listRules`, until
    transactions exist (17, 18). Reason: 13 Q15: with no transaction 0 is the
    true count, and store.js starts a new rule with `hits: 0`. Overturn by
    leaving the column out until 18.
20. *What changes for categories?* `listCategories` counts the rules of each
    category; `mergeCategory` moves them, a built-in one included, to the
    **Replacement category** before it deletes, in the same transaction
    (store.js `mergeCategory`; 13 Q15, Q17). Its refusals stay as they are.

**Renderer: components**, in `renderer/features/categories/` (SPEC §1)

21. *Which React components?* **Assumption:** two: `RuleList` and
    `RuleFormModal`, the edit modal. Reason: one component per ticket
    (Background), and the split of 13 Q18. What the user sees stays that of
    `RuleList.dc.html`. Overturn by one component.
22. *RuleList?* No props (SPEC §3). A Card, padding `lg`, kicker "Rules",
    title "13 rules · one list", then:
    - a row that wraps, gap `--space-3`: the search (Input sm, icon `search`,
      placeholder "Search pattern or category"), growing from at least 200 px,
      and Segmented (sm) "All", "Exact", "Contains";
    - the muted 13 px line "Matching runs on the normalised merchant name
      (lower case, legal suffixes and reference numbers removed). For PayPal
      and Klarna it uses the purpose text.";
    - the table: Match (90 px; Tag, "Exact" accent, "Contains" outline),
      Pattern (tabular figures; after 6 px, wrapping, an outline Tag "Built-in"
      on a built-in rule), Field (muted), Category (Swatch 10 px, gap 8 px,
      name), Hits (right, tabular, muted) and an unnamed 72 px column with two
      ghost sm icon Buttons 2 px apart: `pencil` "Edit rule" and `trash`
      "Delete rule", which on a built-in rule is disabled and reads "Built-in
      cash rule, cannot be deleted".

    A category the list does not hold reads "None" with a transparent swatch,
    as in the prototype; the app never stores such a rule (Q18).
23. *Search and filter?* The trimmed query, in any case, is looked for in the
    pattern and in the category's name; the filter also applies. The title
    counts all rules, not the shown ones. No row and a query: the table's head
    and below it "No rules match “…”.", with the query as typed. No row and no
    query: the head alone, so a fresh app shows "0 rules · one list" above an
    empty table. Nothing here is kept across visits.
24. *How do counts read?* **Assumption:** the title through `describeCount`
    ("1 rule · one list"), **Hits** through `formatCount` ("1.234"). Reason:
    13 Q21 and A1; every number of the sample reads as in the prototype.
    Overturn by the plain numbers.
25. *Loading and failed?* **Assumption:** RuleList needs the rules and the
    categories. If either read failed it shows only the inline error Snackbar
    "Couldn't load your rules", without the card; else, while either is
    loading, nothing. Reason: 11 D2 (human) and 13 Q20; a rule without its
    category's name would read "None". Overturn by showing the rules alone.
26. *RuleFormModal?* Props `open`, `ruleId`, `onClose`. Title "Edit rule",
    subtitle "Applies to future imports; past transactions keep their
    category.", default width. Match type (Segmented **md**; hint "A merchant
    you approved once." or "A keyword anywhere in the field, e.g. AMAZON.",
    following the choice); Pattern (Input); Field and Category side by side in
    two equal columns, gap `--space-3` (Selects; every category, its colour
    shown); "Cancel" and the primary "Save rule" with `check`. Each opening
    starts from the stored values; an id that names no rule renders nothing.
    Save sends the four values, the pattern trimmed but otherwise as typed
    (store.js keeps "LIDL"), and closes once stored.
27. *An empty pattern?* **Assumption:** "Save rule" is disabled while the
    trimmed pattern is empty, as in CategoryFormModal. Reason: the prototype
    checks nothing here, but SPEC §5 says forms validate and main refuses the
    pattern, so the button could only fail. Overturn by an enabled button and
    the error snackbar.
28. *The field of the built-in rule?* **Assumption:** the Field Select offers
    the prototype's three, and "Merchant + purpose" as a fourth only when the
    edited rule has that field. Reason: in the prototype the Select is then
    blank; in React it would show "Merchant", a wrong value. Overturn by the
    three options alone.
29. *Delete, and failing writes?* The trash button deletes at once, without a
    question (`RuleList.dc.html`). Pending and failed writes follow 13 Q26: the
    modal stays open as entered, a second press during a pending write does
    nothing, the error snackbar stays until dismissed or until the same action
    succeeds. Each row settles its own delete, so a pending one does not block
    the others. **Assumption:** the keys and titles are `rules-update`
    "Couldn't save the rule" and `rules-delete` "Couldn't delete the rule".
30. *CategoriesPage?* The grid of `CategoriesPage.dc.html`, which 13 Q27 left
    to this feature: CategoryList and RuleList in columns of at least 520 px
    that share the width and wrap, gap `--space-6`, aligned at the top. Still
    no props. The rules that change nothing visible are listed in the ticket's
    Notes.
31. *Which end-to-end tests?* **Assumption:** two **User flows**, each RED in
    the ticket that completes it: `edit-rule.spec.ts` (*Edit rule*, a new
    pattern, *Save rule*; the row has it, also after `relaunch()`) and
    `delete-rule.spec.ts` (*Delete rule*; the row is gone, also after
    `relaunch()`). A helper in `e2e/test-support/` creates the rule, on Cash,
    through the **Bridge** with `rules:create` and relaunches the app, which
    then reads it at start. Reason: as 13 Q33, one test per flow; no page
    creates a rule yet (Q3). The rules that move in a merge are proved in
    `main/db/`.

**Renderer: data**

32. *Which provider?* **Assumption:** CategoriesProvider reads both lists;
    there is no provider of its own for the rules. `useCategories()` keeps its
    state; a new `useRules()` in `features/categories/useRules/` gives
    `status`, `rules`, `updateRule` and `deleteRule`. Creating or updating a
    category re-reads the categories; a merge re-reads the rules, then the
    categories; a rule's update or delete re-reads both. Reason: the lists
    change each other, a merge the rules and a rule the `ruleCount`; two
    providers would each need the other. Reading the rules first keeps every
    rule's category in the list at every moment. So the provider sends one more
    request: existing **Stories** that pin its exact requests get `rules:list`
    added, in a ticket that names them. Overturn by a RulesProvider of its own.
33. *A shared hook for the lists?* 13's refactor plan left the question to the
    third list. **Assumption:** yes, `hooks/useStoredList/`, which the
    categories and the accounts provider then use too, their **Stories**
    unchanged and green:
    ```ts
    useStoredList<Item>(read: () => Promise<Item[]>): {
      status: 'loading' | 'ready' | 'failed';
      items: Item[];
      reRead: () => Promise<void>;   // never rejects; keeps its identity
    }
    ```
    Reason: shared helpers first (Background). Overturn by a third copy.

**Shared base styles and story helpers**

34. *Which base styles?* **Assumption:** CategoryList's right-aligned count
    cell, its row of icon buttons and its 72 px head cell move into
    `styles/table/`, their two **Tokens** renamed after the table; CategoryList
    looks as before. Reason: RuleList has the same three, and shared styles come
    first. Overturn by a copy in RuleList.
35. *Which story helpers?* **Assumption:** `installFakeCategories` also keeps
    rules, given by an option `rules` (none by default), since both lists
    change together. It answers `rules:list`, and `rules:update` and
    `rules:delete` from the ticket that adds each in main; both and a merge
    keep the `ruleCount`s right, and an update of an unknown id rejects, as in
    main. It exports `SAMPLE_RULES`, store.js's 13 with their hits, the
    built-in one first. `main/db/test-support/ruleRows/` joins with the
    **Migration**. Overturn by a fake of its own for the rules.

**Tickets**

36. *How are the tickets cut?* By the human's scope (Background): shared code,
    the domain, then each **Channel** in main before the component that calls
    it; form, write and opening the form in separate tickets from the start
    (13 I1). **Assumption:** for smaller steps, a ticket writes the tests of
    one domain module, one db module with its **Channel**, or one component
    state group, and RuleList is cut into its table, its search and filter, and
    its delete. Reason: 13's over-budget steps wrote long stories files.
37. *Which findings may the RED checks still show?* **Assumption:** those of 13
    Q34 and I3: only findings caused by a module, export, prop, field or
    **Channel** the ticket is still to build; everything else is fixed first,
    and the RED report lists the ones left. Reason: the human asks for the four
    checks, and a RED test names code that does not exist.
38. *Gate files?* None is touched, nor anything under `.claude/`. The two
    additions to the gate-maintenance-2 row of the checklist are the pipeline
    session's, not this feature's.
39. *What changes in the docs?* The checklist row's status and the glossary;
    `docs/conventions.md` already lists the domain's `rules/`.

### Design

```mermaid
flowchart TB
  subgraph domain["packages/domain/rules"]
    rm["ruleMatches"]
    rf["ruleFields"] --> prf["pickRuleField"]
    nm["normaliseMerchant"] --> fmr["findMatchingRule"]
    prf --> fmr
    rm --> fmr
  end
  subgraph main["Main process"]
    mig["db/migrations: 4, rules"]
    db["db: listRules, createRule, updateRule, deleteRule"] --> mig
    cat["db: listCategories counts, mergeCategory moves"] --> mig
  end
  contract["packages/contract: Rule, guards, rules:list/create/update/delete"]
  subgraph renderer["Renderer"]
    page["CategoriesPage: two columns"] --> clist["CategoryList"]
    page --> rlist["RuleList"] --> form["RuleFormModal"]
    rlist --> prov["CategoriesProvider: useCategories, useRules"]
    prov --> stored["hooks/useStoredList"]
    prov --> api["api/*"]
  end
  contract --> rm
  contract --> rf
  api -->|Bridge| db
  later["18, 20"] -.-> fmr
```

| Path | Change |
| --- | --- |
| `packages/domain/src/rules/` | `ruleMatches/`, `ruleFields/`, `normaliseMerchant/`, `pickRuleField/`, `findMatchingRule/` ✅ |
| `packages/contract/src/channels/` | types, guards, four **Channels** ✅ |
| `main/db/migrations/`, `main/db/<four modules>/`, `main/startApp/` | table, reads and writes, handlers ✅ |
| `main/db/listCategories/`, `main/db/mergeCategory/` | count the rules; move them ✅ |
| `renderer/hooks/useStoredList/` | the read of a stored list; both providers on it ✅ |
| `renderer/styles/table/`, `renderer/tokens/theme/` | count cell, row of buttons, its head cell ✅ |
| `renderer/features/categories/` | `RuleList/`, `RuleFormModal/`, `useRules/`, `api/`, `useCategories/`, `index.ts` ✅ |
| `renderer/pages/CategoriesPage/` | the two columns ✅ |
| `renderer/test-support/fakeCategories/`, `main/db/test-support/ruleRows/` | rules in the helpers ✅ |
| `e2e/edit-rule.spec.ts`, `e2e/delete-rule.spec.ts`, `e2e/test-support/` | flows ✅ |

Alternatives:

- ✅ One provider for both lists. ❌ A second provider: a merge and a rule
  write would each have to reach into the other.
- ✅ `ruleCount` counted by main. ❌ Counted in the renderer from the rules:
  the **Contract** already carries it (13 Q14, Q15).
- ✅ No rule in a fresh app. ❌ store.js's samples: sample data in the app.
  ❌ The cash rule now: row 18 names it, with the import that needs it.
- ✅ Edit and delete only. ❌ A "New rule" button: the prototype has none.

### Implementation Plan

Shared first:

1. **`useStoredList`** hook.
2. **CategoriesProvider** on it.
3. **AccountsProvider** on it.
4. **Table base styles**: count cell, row of buttons; CategoryList on them.

Then the thinnest end-to-end path, stored rules on the page:

5. **Rule matches and fields** (domain).
6. **List in main**: **Migration** 4, `Rule`, `rules:list`, handler.
7. **Fake rules** in the categories story helper.
8. **Provider** reads the rules; `useRules`.
9. **RuleList**: card, table, loading, failed, empty.
10. **CategoriesPage** in two columns.
11. **Search and filter** in RuleList.

Rules and categories in main:

12. **Create in main**.
13. **Count** in `listCategories`.
14. **Move** in `mergeCategory`; the provider re-reads the rules.

Edit:

15. **Update in main**; the fake joins.
16. **RuleFormModal**, the form.
17. **RuleFormModal**, the save.
18. **RuleList opens it**; "Edit a rule" RED.

Delete:

19. **Delete in main**; the fake joins.
20. **RuleList deletes**; "Delete a rule" RED.

Matching (domain), for 18 and 20:

21. **`normaliseMerchant`**.
22. **`pickRuleField`**.
23. **`findMatchingRule`**.

Until 18 and 20 land, the button each wires does nothing.

### Trade-offs

- Easier: the import (18) and Uncategorised (20) find the matching, the field,
  the stored rules and `rules:create` ready; a fourth stored list needs no new
  provider logic; later tables share the row of buttons.
- Harder: a real app shows an empty rule list until 18; `rules:create` and the
  matching have no caller in the app until then; **Hits** read 0; a write to a
  rule re-reads two lists.
- Out of scope: creating a rule on a page, the stored cash rule and its
  keywords, applying rules, transactions, **Hits** above 0, warning about
  equal or useless rules.

### Assumptions from write-a-prd

- **A1. Merchant and purpose are normalised as one text.** **Assumption:** for
  a `merchantAndPurpose` rule, `findMatchingRule` joins the **Merchant** and
  the **Purpose** by a space and then normalises the result. Reason: Q10 says
  both are normalised and joined, but not what an empty purpose gives; joined
  last, "rewe markt" would keep a space at its end and an exact rule could never
  equal it. With both texts present the result is the same. Overturn by joining
  the two normalised texts.
- **A2. The order of the provider's reads.** **Assumption:** at mount it asks
  for the categories, then the rules, without waiting for the first answer.
  After a merge, a rule's update and a rule's delete it re-reads the rules, waits,
  then re-reads the categories, also when the first of the two reads fails.
  Reason: Q32 orders the two re-reads only for a merge and says nothing about
  the mount or a failed one; one order for all three writes is one function, and
  **Stories** pin the exact requests, so it must be fixed. Neither list waits
  for the other at start, so CategoryList appears as early as before. Overturn
  by reading both at once after a rule's write.
- **A3. The fake categories keep the rule counts they are given.**
  **Assumption:** `installFakeCategories` does not count its `rules`; a rule's
  update moves one from the old category's `ruleCount` to the new one's, a
  delete takes one off, a merge adds them up as today. Reason: Q35 wants the
  counts right and no rules by default, but the 17 sample categories carry
  counts of store.js's rules that existing **Stories** show without giving any
  rule; counting would turn them all to 0. With `SAMPLE_RULES` both ways agree.
  Overturn by counting, and giving those **Stories** the sample rules.
- **A4. A ticket names the tests to read, and one kind of test to write.**
  **Assumption:** beyond Q36, the **Migration** is a piece of its own beside
  the db module, and a helper or hook another; a plan step that holds two pieces
  becomes two tickets; and every ticket lists by name the existing tests and
  **Stories** it extends or updates and one test to follow. Reason: the human
  wants smaller tickets than in 13; the files each new **Channel** or state
  extends have grown to between 1.080 and 1.710 lines, so reading them whole
  takes a large part of a step's budget. Overturn by the cut of the
  Implementation Plan alone.

### Assumptions from prd-to-plan

- **P1. One phase is one ticket; the vertical slices are groups of phases.**
  **Assumption:** `plan.md` has 31 phases, cut by the PRD's "Scope of a ticket":
  the shared helpers and base styles (1–4), then stored rules on the Categories
  page (5–14), rules and categories in main (15–18), editing (19–24), deleting
  (25–28) and matching (29–31). A step of the Implementation Plan that holds two
  pieces is two phases: rule matches and rule fields; the **Migration** and the
  list; the merge in main and the provider's re-reads after it. The provider's
  `updateRule` and `deleteRule` are phases of their own, not part of the modal's
  save and of RuleList's delete, and a disabled *Save rule* belongs to the save.
  Reason: a phase through every layer would break the human's scope, and 13's
  plan cut its phases the same way (its P1). Overturn by merging neighbouring
  phases.
- **P2. The fake's answer to an update and a delete is a phase of its own.**
  **Assumption:** `installFakeCategories` answers `rules:update` and
  `rules:delete` in the phase right after the one that adds each in main (20, 26),
  not in the same ticket as Q35 and the PRD's "Renderer data" say. Reason: the
  PRD's "Scope of a ticket" lets a ticket write the tests of a db module with its
  **Channel** or of one helper, not of both, and the main ticket already extends
  the two longest test files, 1.243 and 1.661 lines. Overturn by merging 20 into
  19 and 26 into 25.
- **P3. The two provider moves have no RED commit.** **Assumption:** phases 2 and
  3 change no behaviour, so no test can fail first. The unchanged **Stories** and
  two temporary breaks prove each; the four RED checks run before its one commit.
  Its tickets say so, as those of 14 without a RED commit did (tickets 22 and 24).
  Reason: the PRD wants one ticket per provider with its **Stories** unchanged.
  The issue-loop expects a RED commit for every ticket, so its driver must read
  the ticket here. Overturn by moving a provider in phase 1, whose hook has
  failing **Stories**.
- **P4. RuleList's loading and failed states are a phase of their own.**
  **Assumption:** phase 11 builds the card and the table, phase 12 the two read
  states; in between, RuleList shows the rules the hook holds whatever the status.
  Reason: the PRD cuts RuleList into its table, its search and filter, and its
  delete, but also allows one state group a ticket; CategoryList's **Stories** for
  both together are its longest. RuleList is on no page until phase 13. Overturn
  by merging 12 into 11.

### Assumptions from prd-to-issues

- **I1. Five phases are two tickets each, so 31 phases become 36 tickets.**
  **Assumption:** each of these held more than one step's budget:
  - phase 10: the provider asks for the rules, with the pinned requests of three
    **Stories** files (ticket 10); `useRules` hands them out (11). In between
    nothing reads the answer;
  - phase 11: RuleList's card and rows (12); the row's buttons and the **Built-in
    rule** (13);
  - phase 14: the search (16); the filter and the row the two share (17). In
    between the search stands alone, as wide as the card;
  - phase 15: `RuleDraft` and its guard in the **Contract** (18); the **Channel**,
    `createRule` and the handler (19);
  - phase 22: the modal with match type and pattern, its opening and closing (26);
    its field and category (27).

  Reason: the human wants steps that stay inside 100k tokens. The first cut of
  CategoryList and of CategoryFormModal in 13 wrote 774 and 584 lines of
  **Stories** in one step, the provider ticket here touches three files of up to
  1.216 lines, and the create ticket would test a guard, a db module and a
  handler. The saves (28) and the two tickets with an **End-to-end test** (29,
  33) stay whole: their second half would pass as soon as the first is built, so
  it could not be RED. Overturn by merging the two tickets of a pair.
- **I2. An existing end-to-end test changes with the second table.**
  **Assumption:** ticket 15 lets `e2e/create-category.spec.ts` read the rows of
  the categories' table alone; what it expects of them stays. Reason: it counts
  the rows of every table on the Categories page, which the plan does not
  mention, and RuleList's head would be one more. Overturn by giving the two
  tables accessible names, which the prototype does not have.
- **I3. `useStoredList` takes a `read` that keeps its identity.**
  **Assumption:** the hook handles no `read` that changes between renders.
  Reason: Q33 is silent on it, and every caller passes a module's function.
  Overturn by keeping the latest `read` in a ref.
- **I4. "Merchant + purpose" depends on the stored field.** **Assumption:** the
  fourth option of Q28 stays offered in the open form after another field is
  chosen, since the stored rule still has it. Reason: otherwise a wrong click
  could be undone only by *Cancel*. Overturn by offering it only while it is
  selected.
- **I5. Ticket 26 is split during the build, so 36 tickets become 37.**
  **Assumption:** 26 keeps the edit form with match type and pattern; its opening
  and closing move to ticket 37, which is built between 26 and 27. The new ticket
  takes the next free number, since the later ones are already named in tickets.
  Nothing is added or dropped. Reason: the first **Stories** of a new visible
  component went over 100k tokens in ticket 12. In between, the form is always
  open and closing it does nothing; no page shows it before ticket 29. Overturn
  by merging 37 into 26.

### Input for the refactor

Decided by the human during the build, for `refactor-plan.md`:

- **R1. The hidden page copies of the App's Stories share the App's providers.**
  `App.stories.tsx` renders each page a second time, hidden, to compare the App
  with, and its `withPageProviders` lists that copy's providers by hand. The
  copies should use the same provider list as the real App (`App.tsx`), so that
  a new provider can't be missing there again. Reason: in ticket 33 RuleList
  began to need a `SnackbarsProvider`; the App had one, the hidden copy did not,
  and `NavigateToCategories` failed only in the full story run.

## Implementation Results

- **D1. normaliseMerchant composes its text, and a combining mark is part of a
  word** (review of ticket 34). Q7, Q8, `prd.md` ("Domain") and `plan.md`
  (Phase 29) name no composing, and Q8, the PRD and the plan take a word to be
  letters and digits of any alphabet. The code composes (NFC) after lower case
  and the digits and before the suffixes, and takes no suffix from beside a
  combining mark. Composing is one more place where it departs from store.js.
  Reason: bank data can spell an umlaut as a letter and a combining mark, and
  both spellings are one text. Composing comes after lower case and the digits,
  since each of these can leave a mark beside a letter it composes with ("J"
  with U+030C composes only in lower case, "Mu24" with U+0308 and "ller" only
  without its digits); composed earlier, normalising twice would change such a
  text. A mark is part of a word, so "se" after a lower-cased "İ", which is "i"
  and a mark, stays. Without that, and with the composing, "normalising twice
  changes nothing" breaks: "kg" taken from between U+0307 and U+0323 leaves two
  marks that the next call puts in the other order.

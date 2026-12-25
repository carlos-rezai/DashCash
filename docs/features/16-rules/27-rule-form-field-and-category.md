---
status: done
---
# RuleFormModal, field and category

## Parent PRD

`prd.md`

## What to build

The two Selects of the edit modal, 1:1 with the Modal of `RuleList.dc.html` (plan
Phase 22, second half; PRD Implementation Decisions "Renderer components"; design
log Q26, Q28, I1).

In `apps/desktop/src/renderer/features/categories/RuleFormModal/`, between the
pattern and the actions, in two equal columns, gap `--space-3`
(`RuleFormModal.styles.ts`):

- FormField "Field": Select with the prototype's three, "Merchant", "Purpose ·
  PayPal" and "Purpose · Klarna" (`RULE_FIELD_LABELS`). "Merchant + purpose" is
  a fourth, last option only when the edited rule is stored with that field, and
  then stays offered while another one is chosen.
- FormField "Category": Select with every category in list order, each with its
  colour `theme.color.category[colour]`, the chosen one's shown (`showSwatch`).
- Both start from the stored values, at each opening and for another `ruleId`.

*Save rule* still does nothing. Every value is a **Theme** token.

The RED step updates ticket 26's **Stories** where they pin the form's fields as
a whole, and changes nothing else in them.

**Read**: `RuleFormModal.tsx` and `RuleFormModal.stories.tsx` of ticket 26, which
this ticket extends and follows; `SelectProps` in
`primitives/Select/Select.tsx`; for the two columns, `Grid` of
`AccountFormModal.styles.ts`.

Touches no gate file and nothing under `.claude/`; a step that seems to need
one stops and reports it. The issue-loop's agents write both the code and its
tests (`CLAUDE.md`, Tests).

**RED checks.** Before the RED commit, the RED step runs these four on the RED
state, with `<files>` the files it wrote or changed:

- `node_modules/.bin/prettier --check <files>`
- `node_modules/.bin/eslint <files>`
- `npm run typecheck`
- `npm run lint:deps`

The only findings allowed are those caused by a module, export, prop, field or
**Channel** this ticket is still to build: the import or part typecheck cannot
find, the untyped values ESLint reports because of it, and
`not-to-unresolvable`. Every other finding is fixed before the commit, and the
RED report lists the ones left.

## Acceptance criteria

- [x] A RED commit adds the **Stories** and fails on them; the RED checks pass.
- [x] **Stories**: an ordinary rule's field and category filled in, with exactly
      three fields; the **Built-in rule** with four, "Merchant + purpose"
      selected and still offered after another one is chosen; every category in
      list order; the chosen category's colour shown, following the choice; a
      second opening after a change, and another `ruleId`, from the stored
      values.
- [x] The two equal columns and their gap are checked by position; every style
      rule has a **Story** that fails without it; the **Accessibility check**
      passes.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `26-rule-form-match-and-pattern.md`
- Blocked by `37-rule-form-opening-and-closing.md`

## User stories addressed

- User stories 23, 26, 27, 33, 40, 69, 70

## Notes

**Prototype rule left out**: `minmax(0, …)` around both columns. It changes
nothing visible: `TwoColumns` passes with `1fr 1fr`, also with a very long
category name (checked with a 400-character name; the columns stay equal).

**Correction of a Story** (`aeee69b`, approved by the human): the helper `choose`
of `RuleFormModal.stories.tsx` selects the option element, not its name.
`selectOptions` compares a string with the option's value or its HTML, where `&`
is `&amp;`, so "Phone & internet" matched no option.

**Other Stories that select an option by a name containing `&`**: none today.

- Those that could, because they pass a name of the sample categories, which
  include "Phone & internet", all in
  `features/categories/CategoryList/CategoryList.stories.tsx`: the helper
  `mergeInto` (line 394), `CancellingMerge` (1402), `MergingKeepsRename` (1512),
  `SavingKeepsMerge` (1538), `LateMergeKeepsTheNextMerge` (1619, 1630); they
  pass "Groceries" or "Cash".
- By a fixed text without `&`, not from the categories:
  `DeleteNeedsAReplacement` in `CategoryMergeModal.stories.tsx`, the account
  types and "Postbank Giro" in `AccountFormModal.stories.tsx`, `Choosing` in
  `Select.stories.tsx`.

Left unchanged in this ticket by the human's decision.

**Each style rule removed once**:

| Removed | Stories that fail |
| --- | --- |
| `display: grid` | `Layout`, `TwoColumns` |
| `grid-template-columns` | `Layout`, `TwoColumns` |
| `gap` | `TwoColumns` |

**Each wrong version tried once**:

| Wrong version | Stories that fail |
| --- | --- |
| field not filled in | `StoredField`, `BuiltInRule`, `SwitchingRuleShowsItsField` |
| category not filled in | `StoredCategory`, `StoredCategoryColour`, `SwitchingRuleShowsItsCategory` |
| fourth field always offered | `ChoosingEachField`, `BuiltInRuleWithAnotherField`, `StoredField`, `ExactRule`, `ContainsRule`, `ChoosingEachMatch` |
| fourth field never offered | `BuiltInRule`, `FourthFieldStaysOffered`, `OrdinaryRuleWithTheFourthField` |
| offered by `builtIn` | `OrdinaryRuleWithTheFourthField`, `BuiltInRuleWithAnotherField` |
| offered only while selected | `FourthFieldStaysOffered` |
| fourth field not last | `BuiltInRule`, `FourthFieldStaysOffered`, `OrdinaryRuleWithTheFourthField` |
| a field missing ("Purpose · PayPal") | `ChoosingEachField`, `BuiltInRule`, `StoredField` and seven more |
| categories sorted | `CategoriesInListOrder`, `StoredCategory`, `ExactRule`, `ContainsRule`, `ChoosingEachMatch` |
| colours missing | `StoredCategoryColour`, `ColourFollowsTheChoice`, `StoredCategory` |
| colour not shown (no `showSwatch`) | `StoredCategoryColour`, `ColourFollowsTheChoice`, `StoredCategory` |
| the two columns swapped | `TwoColumns`, `ExactRule`, `ContainsRule`, `ChoosingEachMatch` |
| field not editable | `ChoosingEachField`, `FourthFieldStaysOffered`, `ReopeningRestoresTheField`, `SwitchingRuleShowsItsField` |
| category not editable | `ColourFollowsTheChoice`, `ReopeningRestoresTheCategory`, `SwitchingRuleShowsItsCategory` |

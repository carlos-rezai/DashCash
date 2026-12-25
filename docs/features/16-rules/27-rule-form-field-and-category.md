---
status: in-progress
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

- [ ] A RED commit adds the **Stories** and fails on them; the RED checks pass.
- [ ] **Stories**: an ordinary rule's field and category filled in, with exactly
      three fields; the **Built-in rule** with four, "Merchant + purpose"
      selected and still offered after another one is chosen; every category in
      list order; the chosen category's colour shown, following the choice; a
      second opening after a change, and another `ruleId`, from the stored
      values.
- [ ] The two equal columns and their gap are checked by position; every style
      rule has a **Story** that fails without it; the **Accessibility check**
      passes.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `26-rule-form-match-and-pattern.md`
- Blocked by `37-rule-form-opening-and-closing.md`

## User stories addressed

- User stories 23, 26, 27, 33, 40, 69, 70

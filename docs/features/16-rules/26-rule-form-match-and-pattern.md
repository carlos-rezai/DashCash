---
status: done
---
# RuleFormModal, match type and pattern

## Parent PRD

`prd.md`

## What to build

The edit modal of RuleList with its first two fields, 1:1 with the Modal of
`RuleList.dc.html` (plan Phase 22, first half; PRD Implementation Decisions
"Renderer components"; design log Q26, I1, I5). How it opens and closes follows
in `37-rule-form-opening-and-closing.md`, built right after this ticket.

`apps/desktop/src/renderer/features/categories/RuleFormModal/` with
`RuleFormModal.tsx` and `RuleFormModal.stories.tsx` (titled
`Features/RuleFormModal`). Its one prop is `ruleId: string`; until ticket 37 it
is always open and closing it does nothing. It reads `useRules()`.

- A Modal of the default width titled "Edit rule", subtitle "Applies to future
  imports; past transactions keep their category."
- FormField "Match type": Segmented **md** with `RULE_MATCH_LABELS` in
  `RULE_MATCHES` order, as wide as its options, not as the field. The hint is "A
  merchant you approved once." for `exact` and "A keyword anywhere in the field,
  e.g. AMAZON." for `contains`, and follows the choice.
- FormField "Pattern": Input.
- `ModalActions`: *Cancel* (secondary) and *Save rule* (primary, `check`). *Save
  rule* does nothing until `28-rule-form-save.md`; `27-rule-form-field-and-category.md`
  puts Field and Category between the pattern and the actions.
- The form starts from the stored values. An id that names no rule, and an empty
  one, render nothing.

Every value is a **Theme** token. A name for the radio group is added only if the
**Accessibility check** asks for one.

Every **Story** installs its data with `installFakeCategories` and
`SAMPLE_RULES`, renders inside a `CategoriesProvider` composed in this story
file, and opens the modal once the rules are ready, as the app does.

**Read**: `CategoryFormModal.tsx`. Follow, named parts only since the file is
over 1.000 lines long, `CategoryFormModal.stories.tsx`'s `WhenReady`,
`renderInProvider`, `Rename`, `Layout` and `UnknownCategory`.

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
- [x] **Stories**: title, subtitle, labels, hint and buttons in order; an exact and
      a contains rule each with its match and pattern filled in; each hint after
      its choice; the Segmented 36 px high and at its own width, by position; an
      unknown id and an empty id each rendering nothing.
- [x] Every prop and every style rule has a **Story** that fails without it; the
      **Accessibility check** passes.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `11-use-rules-hook.md`

## User stories addressed

- User stories 23 (match and pattern), 24, 28, 69, 70

## Notes

The issue-loop's agents wrote both the code and its tests.

Each wrong version, tried once on the finished component, and the **Stories** that
fail on it (all of `Features/RuleFormModal`):

| Wrong version | Failing **Stories** |
| --- | --- |
| title wrong | all seven |
| subtitle wrong | ExactRule, ContainsRule, ChoosingEachMatch |
| exact hint wrong | ExactRule, ChoosingEachMatch, TypingAPattern |
| contains hint wrong | ContainsRule, ChoosingEachMatch |
| label "Match type" wrong | ExactRule, ContainsRule, Layout, ChoosingEachMatch, TypingAPattern |
| label "Exact" wrong | ExactRule, ContainsRule, ChoosingEachMatch, TypingAPattern |
| label "Contains" wrong | ExactRule, ContainsRule, ChoosingEachMatch, TypingAPattern |
| label "Pattern" wrong | ExactRule, ContainsRule, Layout, ChoosingEachMatch, TypingAPattern |
| label "Cancel" wrong | ExactRule, ContainsRule, Layout, ChoosingEachMatch |
| label "Save rule" wrong | ExactRule, ContainsRule, Layout, ChoosingEachMatch |
| hint fixed to the stored match | ChoosingEachMatch |
| options reversed | ExactRule, ContainsRule, ChoosingEachMatch, TypingAPattern |
| Segmented as wide as the field | Layout |
| Segmented size sm | ExactRule, ContainsRule, Layout, ChoosingEachMatch, TypingAPattern |
| pattern not filled in | ExactRule, ContainsRule, ChoosingEachMatch |
| pattern not editable | TypingAPattern |
| match not filled in | ContainsRule |
| *Cancel* and *Save rule* swapped | ExactRule, ContainsRule, Layout, ChoosingEachMatch |
| `check` icon missing | ExactRule |
| an unknown id renders a form | UnknownRule |
| an empty id renders a form | EmptyRuleId |

Prototype rules of this ticket's part of the Modal left out: none. Its Field and
Category row is `27-rule-form-field-and-category.md`'s.

No **Story** can fail without *Cancel*'s `variant="secondary"`, the Button's
default; the ticket names it, so it stays. The radio group has no name: the
**Accessibility check** passes without one.

---
status: open
---
# RuleFormModal, match type and pattern

## Parent PRD

`prd.md`

## What to build

The edit modal of RuleList with its first two fields, and how it opens and
closes, 1:1 with the Modal of `RuleList.dc.html` (plan Phase 22, first half; PRD
Implementation Decisions "Renderer components"; design log Q26, I1).

`apps/desktop/src/renderer/features/categories/RuleFormModal/` with
`RuleFormModal.tsx` and `RuleFormModal.stories.tsx` (titled
`Features/RuleFormModal`). Props: `open: boolean`, `ruleId: string`,
`onClose: () => void`. It reads `useRules()`.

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
- *Cancel*, the Modal's close button, Esc and a click on the backdrop call
  `onClose`.
- Each opening, and another `ruleId`, starts from the stored values. An id that
  names no rule, and an empty one, render nothing.

Every value is a **Theme** token. A name for the radio group is added only if the
**Accessibility check** asks for one.

Every **Story** installs its data with `installFakeCategories` and
`SAMPLE_RULES`, renders inside a `CategoriesProvider` composed in this story
file, and opens the modal once the rules are ready, as the app does.

**Read**: `CategoryFormModal.tsx`. Follow, named parts only since the file is
over 1.000 lines long, `CategoryFormModal.stories.tsx`'s `WhenReady`,
`renderInProvider`, `Reopening`, `Switching`, `Rename`, `Layout`, `Cancel`,
`CloseButton`, `Escape`, `BackdropClick`, `UnknownCategory` and
`SwitchingCategoryStartsAfresh`.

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
- [ ] **Stories**, the form: title, subtitle, labels, hint and buttons in order; an
      exact and a contains rule each with its match and pattern filled in; each
      hint after its choice; the Segmented 36 px high and at its own width, by
      position.
- [ ] **Stories**, opening and closing: *Cancel*, the close button, Esc and the
      backdrop each calling `onClose` once and sending no request; a second
      opening after an edit, and another `ruleId`, from the stored values; an
      unknown id, an empty id and `open` false each rendering nothing.
- [ ] Every prop and every style rule has a **Story** that fails without it; the
      **Accessibility check** passes.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `11-use-rules-hook.md`

## User stories addressed

- User stories 23 (match and pattern), 24, 28, 32, 33, 69, 70

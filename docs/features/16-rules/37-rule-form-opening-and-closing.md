---
status: done
---
# RuleFormModal, opening and closing

## Parent PRD

`prd.md`

## What to build

How the edit modal of RuleList opens and closes (plan Phase 22, first half; PRD
Implementation Decisions "Renderer components"; design log Q26, I5). Built right
after `26-rule-form-match-and-pattern.md` and before
`27-rule-form-field-and-category.md`.

`RuleFormModal.tsx` in
`apps/desktop/src/renderer/features/categories/RuleFormModal/` gains the props
`open: boolean` and `onClose: () => void`, both required:

- *Cancel*, the Modal's close button, Esc and a click on the backdrop call
  `onClose`.
- `open` false renders nothing.
- Each opening, and another `ruleId` while it is open, starts from the stored
  values.

*Save rule* still does nothing.

The RED step passes the two props in ticket 26's **Stories** and changes nothing
else in them.

**Read**: `RuleFormModal.tsx` and `RuleFormModal.stories.tsx` of ticket 26, which
this ticket extends and follows; `CategoryFormModal.tsx`. Follow, named parts
only since the file is over 1.000 lines long, `CategoryFormModal.stories.tsx`'s
`Reopening`, `Switching`, `Cancel`, `CloseButton`, `Escape`, `BackdropClick` and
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

- [x] A RED commit adds the **Stories** and fails on them; the RED checks pass.
- [x] **Stories**: *Cancel*, the close button, Esc and the backdrop each calling
      `onClose` once and sending no request; a second opening after an edit, and
      another `ruleId`, from the stored values; `open` false rendering nothing.
- [x] Every prop has a **Story** that fails without it; the **Accessibility
      check** passes.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `26-rule-form-match-and-pattern.md`

## User stories addressed

- User stories 32, 33, 69, 70

## Notes

Each wrong version was tried once against the **Stories** of
`RuleFormModal.stories.tsx`, then taken back.

- *Cancel* without `onClose`: `Cancel`, `ReopeningRestoresTheMatch`,
  `ReopeningRestoresThePattern` fail.
- The Modal without it: `CloseButton`, `Escape`, `BackdropClick` fail.
- `onClose` called twice: `Cancel`, `CloseButton`, `Escape`, `BackdropClick`
  fail.
- *Save rule* closing too: no **Story** fails. It is ticket 28's, which gives
  *Save rule* its behaviour.
- `open` ignored: `Closed`, `ReopeningRestoresTheMatch`,
  `ReopeningRestoresThePattern` fail.
- The form kept mounted while closed: `ReopeningRestoresTheMatch`,
  `ReopeningRestoresThePattern` fail.
- No key: `SwitchingRuleShowsItsMatch`, `SwitchingRuleShowsItsPattern` fail.
- A request sent on closing: `Cancel`, `CloseButton`, `Escape`,
  `BackdropClick` fail on the check that only `categories:list` and
  `rules:list` were sent.

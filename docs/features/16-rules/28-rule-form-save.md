---
status: in-progress
---
# RuleFormModal, the save

## Parent PRD

`prd.md`

## What to build

*Save rule* stores the edited rule (plan Phase 23; PRD Implementation Decisions
"Renderer components"; design log Q26, Q27, Q29).

In `apps/desktop/src/renderer/features/categories/RuleFormModal/RuleFormModal.tsx`:

- *Save rule* is disabled while the trimmed pattern is empty.
- It sends `{ id, match, pattern, field, categoryId }`, the pattern trimmed but
  otherwise as typed, through `useSettleWrite` and `updateRule` of `useRules()`,
  with the key `rules-update` and the title "Couldn't save the rule", and calls
  `onClose` once stored.
- A rejected write keeps the form open as entered. While the write is pending a
  second press does nothing, and nothing on screen changes.

The **Stories** now render inside a `SnackbarsProvider` with the shared
`Notifications` of `test-support/`.

**Read**: `RuleFormModal.tsx` and `RuleFormModal.stories.tsx`, which this ticket
extends; the shared `Notifications`, `findNotifications`, `waitForSnackbars` and
`OtherSnackbars` in `renderer/test-support/`. Follow, named parts only since the
file is over 1.000 lines long, `CategoryFormModal.stories.tsx`'s `SaveNeedsAName`,
`RenameSave`, `RejectedRenameSave`, `RenameSaveAfterRejectedSave` and
`RenameSecondPressWhilePending`.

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
- [ ] **Stories**, stored: *Save rule* disabled for "" and for spaces, enabled for a
      text; one `rules:update` with the exact request after each of the four
      values was changed, the pattern's capitals kept and its outer spaces
      dropped, then `onClose` once; the **Built-in rule** saved unchanged keeping
      its field; a pattern equal to another rule's accepted.
- [ ] **Stories**, not stored: a rejected write keeps the form as entered and shows
      the error snackbar with a close button only; the retry that succeeds
      removes it and leaves other snackbars; a second press while pending sends
      no second request.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `25-update-rule-in-the-provider.md`
- Blocked by `27-rule-form-field-and-category.md`

## User stories addressed

- User stories 25, 29, 30, 31 (the form), 34, 40, 55, 56, 57, 59, 69, 70

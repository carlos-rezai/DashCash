---
status: done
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

- [x] A RED commit adds the **Stories** and fails on them; the RED checks pass.
- [x] **Stories**, stored: *Save rule* disabled for "" and for spaces, enabled for a
      text; one `rules:update` with the exact request after each of the four
      values was changed, the pattern's capitals kept and its outer spaces
      dropped, then `onClose` once; the **Built-in rule** saved unchanged keeping
      its field; a pattern equal to another rule's accepted.
- [x] **Stories**, not stored: a rejected write keeps the form as entered and shows
      the error snackbar with a close button only; the retry that succeeds
      removes it and leaves other snackbars; a second press while pending sends
      no second request.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `25-update-rule-in-the-provider.md`
- Blocked by `27-rule-form-field-and-category.md`

## User stories addressed

- User stories 25, 29, 30, 31 (the form), 34, 40, 55, 56, 57, 59, 69, 70

## Notes

Each wrong version was tried once against the rule form **Stories** and put
back. Every one fails at least one of them.

| Wrong version | Stories that fail |
| --- | --- |
| The button never disabled | `SaveNeedsAPattern` |
| Disabled for "" only | `SaveNeedsAPattern` |
| Pattern sent untrimmed | `Save`, `SaveEditedInReverse`, `SaveClosesOnceStored`, `SecondPressWhilePending`, `RejectedSave`, `SaveAfterRejectedSave` |
| Pattern lower-cased | as untrimmed, and `SaveBuiltInRuleUnchanged` |
| Inner spaces collapsed | as untrimmed |
| Match type sent as stored | as untrimmed |
| Pattern sent as stored | as untrimmed, and `SaveAPatternOfAnotherRule` |
| Field sent as stored | as untrimmed |
| Category sent as stored | as untrimmed, and `SaveAPatternOfAnotherRule` |
| Choosing a field resets the category | `SaveEditedInReverse` |
| Choosing a category resets the field | `Save`, `SaveClosesOnceStored`, `SecondPressWhilePending`, `UnchangedWhilePending`, `RejectedSave`, `SaveAfterRejectedSave` |
| Choosing a field clears the pattern | `Save`, `SaveClosesOnceStored`, `SecondPressWhilePending`, `UnchangedWhilePending`, `RejectedSave`, `SaveAfterRejectedSave` |
| Closed at the press | `SaveClosesOnceStored`, `SecondPressWhilePending`, `RejectedSave`, `SaveAfterRejectedSave` |
| Closed after a rejected write | `RejectedSave`, `SaveAfterRejectedSave` |
| `onClose` called twice | `Save`, `SaveEditedInReverse`, `SaveBuiltInRuleUnchanged`, `SaveAPatternOfAnotherRule`, `SaveClosesOnceStored`, `SecondPressWhilePending`, `SaveAfterRejectedSave` |
| A second request while pending | `SecondPressWhilePending` |
| Button disabled while pending | `UnchangedWhilePending` |
| Values reset while pending | `UnchangedWhilePending`, `RejectedSave`, `SaveAfterRejectedSave` |
| Another snackbar key | `SaveAfterRejectedSave` |
| Another title | `RejectedSave`, `SaveAfterRejectedSave` |
| An equal rule refused | `SaveAPatternOfAnotherRule` |
| Built-in rule's field changed | `SaveBuiltInRuleUnchanged` |

The second request while pending was made in `useSettleWrite`, which was put
back too.

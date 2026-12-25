---
status: done
---
# Delete a rule from the list

## Parent PRD

`prd.md`

## What to build

The **User flow** "Delete a rule" (plan Phase 28; PRD Implementation Decisions
"Renderer components", Testing Decisions; design log Q29, Q31).

- A row's *Delete rule* deletes the rule at once through `deleteRule` of
  `useRules()`, without a question. Each row settles its own delete through
  `useSettleWrite`, with the key `rules-delete` and the title "Couldn't delete
  the rule", so a pending one blocks only itself.
- A rejected delete keeps the row and shows the error; the retry that succeeds
  removes it.
- `e2e/delete-rule.spec.ts`, "Delete a rule", RED in this ticket: with one rule
  stored by the helper of ticket 29, open Categories, *Delete rule* on its row;
  the row is gone, also after `relaunch()`.

The **Stories** that need snackbars render inside a `SnackbarsProvider` with the
shared `Notifications` of `test-support/`. The RED step runs only these RuleList
**Stories** and this one spec.

**Read**: `RuleList.tsx`, and of `RuleList.stories.tsx`, which this ticket
extends, its setup and ticket 29's **Stories**. Follow, named parts only,
`CategoryMergeModal.stories.tsx`'s `RejectedMerge`, `MergeAfterRejectedMerge` and
`SecondPressWhilePending`; `edit-rule.spec.ts` with its helper.

Touches no gate file and nothing under `.claude/`: `e2e/` is not a gate file; a
step that seems to need `playwright.config.*`, or any other gate file, stops and
reports it. The issue-loop's agents write both the code and its tests
(`CLAUDE.md`, Tests).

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

- [x] A RED commit adds the RuleList **Stories** and `e2e/delete-rule.spec.ts`, and
      fails on them; the RED checks pass.
- [x] RuleList **Stories**, deleted: *Delete rule* removes the row, counts one less
      in the title and in CategoryList beside it, and opens no dialog; a press on
      the built-in row's button sends nothing; a second press while pending sends
      no second request; a second rule deleted while the first is pending, both
      gone once it settles.
- [x] RuleList **Stories**, not deleted: a rejected delete keeps the row and shows
      the error; the retry that succeeds removes row and error.
- [x] End-to-end test for deleting a rule in `e2e/` (`e2e/delete-rule.spec.ts`)
      against the **App build**.
- [x] `npm run verify:full` is green, the account, category and rule flows
      included.

## Blocked by

- Blocked by `29-edit-a-rule-from-the-list.md`
- Blocked by `32-delete-rule-in-the-provider.md`

## User stories addressed

- User stories 35, 36, 37, 56, 57, 58, 59, 60, 69, 70

## Notes

- A row's button is `DeleteRuleButton`, a part inside `RuleList.tsx`: a folder
  of its own would need a stories file, which the RED commit has not.
- The code and its tests are both written by the issue-loop's agents.
- Each wrong version was tried once and put back. RuleList **Stories** that
  fail:
  - the first rule deleted whatever the row: `DeletingARule`,
    `SecondDeletePressWhilePending`, `TwoDeletesAtOnce`,
    `BuiltInRuleIsNotDeleted`, `RejectedDelete`, `DeleteAfterRejectedDelete`;
  - a question asked first, in a dialog: the same six;
  - the row hidden at once and put back after a rejection:
    `SecondDeletePressWhilePending`, `TwoDeletesAtOnce`;
  - one pending flag for the whole list: `TwoDeletesAtOnce`;
  - no pending guard: `SecondDeletePressWhilePending`, `TwoDeletesAtOnce`;
  - the built-in button enabled and wired: `BuiltInRuleIsNotDeleted`,
    `RowButtons`;
  - a rejection swallowed: `RejectedDelete`, `DeleteAfterRejectedDelete`;
  - another snackbar key: `DeleteAfterRejectedDelete`;
  - another title: `RejectedDelete`, `DeleteAfterRejectedDelete`.
- End-to-end: with main answering `rules:delete` without deleting the rule and
  the **App build** rebuilt, `e2e/delete-rule.spec.ts` fails after the delete.
- `aac0427`, after the RED commit and approved by the human, corrects the
  **Story** `NavigateToCategories` in `App.stories.tsx`: `withPageProviders`
  now wraps its hidden copy of the Categories page in a `SnackbarsProvider`
  (import and comment updated, no check changed). A row's delete settles
  through `useSnackbars`, which throws outside that provider, so the copy
  could not render.
- Known gap, not fixed here by the human's decision: when the search or the
  filter hides a row while its delete is pending and shows it again, the row is
  mounted anew and has lost its pending guard, so a second press sends a second
  `rules:delete`. It does no harm, since an unknown id succeeds without a
  change. Found by reading the code and confirmed by a trial in the review; no
  **Story** covers it.

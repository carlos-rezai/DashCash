---
status: in-progress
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

- [ ] A RED commit adds the RuleList **Stories** and `e2e/delete-rule.spec.ts`, and
      fails on them; the RED checks pass.
- [ ] RuleList **Stories**, deleted: *Delete rule* removes the row, counts one less
      in the title and in CategoryList beside it, and opens no dialog; a press on
      the built-in row's button sends nothing; a second press while pending sends
      no second request; a second rule deleted while the first is pending, both
      gone once it settles.
- [ ] RuleList **Stories**, not deleted: a rejected delete keeps the row and shows
      the error; the retry that succeeds removes row and error.
- [ ] End-to-end test for deleting a rule in `e2e/` (`e2e/delete-rule.spec.ts`)
      against the **App build**.
- [ ] `npm run verify:full` is green, the account, category and rule flows
      included.

## Blocked by

- Blocked by `29-edit-a-rule-from-the-list.md`
- Blocked by `32-delete-rule-in-the-provider.md`

## User stories addressed

- User stories 35, 36, 37, 56, 57, 58, 59, 60, 69, 70

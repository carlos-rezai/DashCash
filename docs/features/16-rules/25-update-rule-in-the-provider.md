---
status: done
---
# updateRule in the provider

## Parent PRD

`prd.md`

## What to build

A changed rule and both categories' counts are right at once (plan Phase 21; PRD
Implementation Decisions "Renderer data"; design log Q32, A2).

In `apps/desktop/src/renderer/features/categories/`:

- `api/updateRule/updateRule.ts`, with its unit test against a stubbed
  **Bridge** (`stubBridge`): calls `window.dashcash.invoke('rules:update',
  update)` and returns its promise.
- `useRules()` gains `updateRule(update: RuleUpdate): Promise<void>`: it sends
  the update, then re-reads both lists as a merge does since ticket 22, the rules
  first, then the categories, also when the first of the two reads fails. It
  resolves once both have settled and rejects only when the write rejects, then
  without a re-read. It is the same function after the lists change.

**Read**: `useRules.tsx`, `useRules.stories.tsx`, which this ticket extends; the
merge **Stories** of `useCategories.stories.tsx` (`MergeReReads`,
`MergeWaitsForTheReRead`, `RejectedMergeDoesNotReRead`) and
`FunctionsKeptWhenTheListChanges`, named parts only; `updateCategory.test.ts` in
`api/`, the one to follow.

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

- [x] A RED commit adds the `api/updateRule` unit test and the `useRules`
      **Stories** and fails on them; the RED checks pass.
- [x] `updateRule` in `api/` sends one request on `rules:update` with the update
      it is given and returns the **Bridge**'s promise itself.
- [x] **Stories**: the write, then `rules:list`, then `categories:list`; the
      changed rule in its place and both categories' counts; the promise pending
      until both re-reads have settled; a rejected write rejecting without a
      re-read, the rules kept; `updateRule` the same function after the lists
      change.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `22-provider-after-a-merge.md`
- Blocked by `24-fake-rule-update.md`

## User stories addressed

- User stories 46, 69, 70

## Notes

Wrong versions of `updateRule`, each tried once on the GREEN code and reverted.
Story names are from `useRules.stories.tsx`.

| Wrong version | Fails |
| --- | --- |
| Both re-reads in parallel | `UpdateRuleReReadsTheRulesFirst` |
| The categories first | `UpdateRuleReReads`, `UpdateRuleReReadsTheRulesFirst`, `UpdateRuleWaitsForBothReReads`, `FailedRulesReReadAfterUpdateRule` |
| Neither re-read awaited (order kept) | `UpdateRuleWaitsForBothReReads` |
| Only the rules re-read awaited | `UpdateRuleWaitsForBothReReads` |
| The categories skipped after a failed rules re-read | `FailedRulesReReadAfterUpdateRule` |
| A rejected write re-reading | `RejectedUpdateRuleDoesNotReRead` |
| The rejection swallowed | `RejectedUpdateRuleDoesNotReRead` |
| A new function on each render | `UpdateRuleKeptWhenTheListsChange` |
| The draft sent without its id | `updateRule.test.ts` "sends one request on rules:update, with the update it is given", `UpdateRuleReReads`, `UpdateRuleKeptWhenTheListsChange` |

The re-read in `useStoredList` never rejects, so for the fifth row it was also
made to rethrow for that one trial; without that the version cannot be written.

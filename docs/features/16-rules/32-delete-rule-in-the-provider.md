---
status: done
---
# deleteRule in the provider

## Parent PRD

`prd.md`

## What to build

A deleted rule is gone and its category counts one less at once (plan Phase 27;
PRD Implementation Decisions "Renderer data"; design log Q32, A2).

In `apps/desktop/src/renderer/features/categories/`:

- `api/deleteRule/deleteRule.ts`, with its unit test against a stubbed
  **Bridge** (`stubBridge`): `deleteRule(id: string)` calls
  `window.dashcash.invoke('rules:delete', { id })` and returns its promise.
- `useRules()` gains `deleteRule(id: string): Promise<void>`: it deletes the rule
  and then re-reads both lists exactly as `updateRule` does. It is the same
  function after the lists change.

**Read**: `useRules.tsx`; of `useRules.stories.tsx`, which this ticket extends,
ticket 25's **Stories** of `updateRule`, the ones to follow; `deleteAccount.ts`
and `deleteAccount.test.ts` in the accounts' `api/`.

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

- [x] A RED commit adds the `api/deleteRule` unit test and the `useRules`
      **Stories** and fails on them; the RED checks pass.
- [x] `deleteRule` in `api/` sends one request on `rules:delete` with the id alone
      and returns the **Bridge**'s promise itself.
- [x] **Stories**: the write, then `rules:list`, then `categories:list`; the rule
      gone and its category's count one less; the promise pending until both
      re-reads have settled; a rejected write rejecting without a re-read, the
      rule kept; `deleteRule` the same function after the lists change.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `25-update-rule-in-the-provider.md`
- Blocked by `31-fake-rule-delete.md`

## User stories addressed

- User stories 37, 69, 70

## Notes

The builder and the RED step are both issue-loop agents, so the code and its
tests come from the loop.

Wrong versions, each tried once against the green state and put back. Names are
the **Stories** of `useRules.stories.tsx` that fail.

| Wrong version | Fails |
| --- | --- |
| Rule removed from the list on screen before the write is stored | `RejectedDeleteRuleDoesNotReRead` |
| No `rules:list` | `DeleteRuleReReads`, `DeleteRuleReReadsTheRulesFirst`, `DeleteRuleWaitsForBothReReads`, `FailedRulesReReadAfterDeleteRule`, `FailedCategoriesReReadAfterDeleteRule`, `DeleteRuleKeptWhenTheListsChange` |
| No `categories:list` | the same six |
| The two in the other order | `DeleteRuleReReads`, `DeleteRuleReReadsTheRulesFirst`, `DeleteRuleWaitsForBothReReads`, `FailedRulesReReadAfterDeleteRule` |
| The second not awaited | `DeleteRuleWaitsForBothReReads` |
| A rejection swallowed | `RejectedDeleteRuleDoesNotReRead` |
| A re-read after a rejection | `RejectedDeleteRuleDoesNotReRead` |
| A new function when the lists change | `DeleteRuleKeptWhenTheListsChange` |
| An extra field in the request | `DeleteRuleReReads`, and the unit test "sends one request on rules:delete, with the id alone" |

One gap, found by a further variant of the first row: with the rule removed
before the write is stored and **put back when the write rejects**, all 22
**Stories** pass. The first row fails only because the plain removal does not
put the rule back. No **Story** holds `rules:delete` and looks at the list while
it is pending, so none pins that the list is unchanged until the write is
stored. The code does not remove the rule early.

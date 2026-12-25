---
status: done
---
# The fake answers a rule's delete

## Parent PRD

`prd.md`

## What to build

The categories' story helper answers `rules:delete` as main does (plan Phase 26;
PRD Implementation Decisions "Renderer data"; design log Q35, A3, P2).

`installFakeCategories` in
`apps/desktop/src/renderer/test-support/fakeCategories/fakeCategories.ts`:

- `rules:delete` removes the rule and takes one off its category's `ruleCount`;
- the **Built-in rule** rejects and stays;
- an unknown id succeeds without a change.

**Read**: `fakeCategories.ts`; of `fakeCategories.stories.tsx`, which this ticket
extends, ticket 24's **Stories** of `rules:update`, the ones to follow.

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

- [x] A RED commit adds the helper's **Stories** and fails on them; the RED checks
      pass.
- [x] **Stories**: the next `rules:list` without the rule, the others in order, the
      passed rules unchanged; one less in its category's count in the next
      `categories:list`, no other count changed; the rejection for the **Built-in
      rule** and the unknown id each changing nothing.
- [x] The helper's existing **Stories** are unchanged and green.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `24-fake-rule-update.md`
- Blocked by `30-delete-a-rule-in-main.md`

## User stories addressed

- User stories 37 (the helper), 69, 70

## Notes

Each wrong version tried once during GREEN in `fakeCategories.ts`, then
restored, with the 41 **Stories** of `fakeCategories.stories.tsx`.

| Wrong version | Failing **Story** |
| --- | --- |
| the **Built-in rule** never refused | `RefusesADeleteOfTheBuiltInRule` |
| the **Built-in rule** recognised by its pattern | `RefusesADeleteOfTheBuiltInRule` |
| the **Built-in rule** kept silently | `RefusesADeleteOfTheBuiltInRule` |
| the **Built-in rule** removed before the rejection | `RefusesADeleteOfTheBuiltInRule` |
| every rule of the category removed | `RemovesADeletedRule` |
| the order changed | `RemovesADeletedRule` |
| no count changed | `TakesADeletedRuleOffItsCategorysCount` |
| another category's count changed | `TakesADeletedRuleOffItsCategorysCount` |
| an unknown id rejecting | `IgnoresARuleDeleteOfAnUnknownId` |
| an unknown id removing a rule | `IgnoresARuleDeleteOfAnUnknownId` |
| the passed rules not copied | `LeavesThePassedRulesUnchangedByADelete`, `LeavesThePassedRulesUnchangedByAnUpdate`, `LeavesThePassedRulesUnchangedByAMerge`, `KeepsItsOwnCopyOfTheRules` |

The count's step is shared with `rules:update`.

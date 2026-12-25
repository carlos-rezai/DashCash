---
status: done
---
# Rule draft and its guard

## Parent PRD

`prd.md`

## What to build

The request that creates a rule, and the check main will make of it (plan Phase
15, the **Contract**'s half; PRD Implementation Decisions "Contract"; design log
Q16, I1). The **Channel** follows in `19-create-a-rule-in-main.md`; nothing calls
the guard until then.

`packages/contract/src/channels/channels.ts`:

```ts
export type RuleDraft = {
  match: RuleMatch; pattern: string; field: RuleField; categoryId: string;
};
export function isRuleDraft(value: unknown): value is RuleDraft;
```

`isRuleDraft` accepts an object with one of the domain's **Rule matches**, a
pattern that is a string, not empty and equal to its trim, one of the domain's
**Rule fields**, and a string `categoryId`. Capitals and inner spaces of a
pattern are fine.

The tests of `23-update-a-rule-in-main.md` reuse the list of failures, so it is a
constant beside the valid draft, as `CATEGORY_FAILURES` is.

**Read**, named parts only, found by grep, since `channels.test.ts` is over 1.000
lines long: `VALID_CATEGORY_DRAFT`, `CATEGORY_FAILURES`,
`describe('isCategoryDraft')`, `CATEGORY_DRAFT_IS_TYPED` and "exports the guard
isCategoryDraft", which are the ones to follow. In `channels.ts`:
`isCategoryDraft` and its helper.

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

- [x] A RED commit adds the guard's tests and fails on them; the RED checks pass.
- [x] Accepted: a valid draft; the other match; each of the four fields; a pattern
      with capitals and inner spaces.
- [x] Refused, one test each: an unknown match and one in another case; an unknown
      field and a label instead of a key; an empty pattern, one of spaces, one
      with a space before and one after; a pattern and a `categoryId` that are no
      strings; each of the four keys missing; a value that is no object.
- [x] `RuleDraft` is typed as above, and the package exports type and guard.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `08-rules-list-in-main.md`

## User stories addressed

- User stories 62 (the request), 68 (the request), 69, 70

## Notes

- The guard asks only for a string `categoryId`, so an empty one is accepted: it
  leaves it to main to check which category the id names.
- Each condition of `isRuleDraft` was broken once; the tests of
  `describe('isRuleDraft')` that then failed:

  | Condition removed | Failing tests |
  | --- | --- |
  | `typeof value !== 'object'` | refuses undefined |
  | `value === null` | refuses null |
  | `Array.isArray(value)` | refuses an array carrying the draft fields |
  | `isRuleMatch(match)` | refuses an unknown match, a match in another case, a null match, a draft with no match |
  | `typeof pattern === 'string'` | refuses a pattern that is no string, a null pattern, a draft with no pattern |
  | `pattern !== ''` | refuses an empty pattern |
  | `pattern === pattern.trim()` | refuses a pattern of spaces only, with a leading space, with a trailing space |
  | `isRuleField(field)` | refuses an unknown field, a field label instead of its key, a null field, a draft with no field |
  | `typeof categoryId === 'string'` | refuses a category id that is no string, a null category id, a draft with no category id |

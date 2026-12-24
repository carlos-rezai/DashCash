---
status: done
---
# Rule matches

## Parent PRD

`prd.md`

## What to build

The two **Rule matches** in the domain, from store.js `match` and RuleList's
labels (plan Phase 5; PRD Implementation Decisions "Domain"; design log Q5).

`packages/domain/src/rules/ruleMatches/ruleMatches.ts`, with its test; the
folder `rules/` holds nothing else yet:

```ts
export const RULE_MATCHES = ['exact', 'contains'] as const;
export type RuleMatch = (typeof RULE_MATCHES)[number];
export const RULE_MATCH_LABELS: Readonly<Record<RuleMatch, string>>;
export function isRuleMatch(value: unknown): value is RuleMatch;
```

The labels are "Exact" and "Contains".

**Read**: follow `packages/domain/src/categories/categoryKinds/`, module and
test.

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

- [x] A RED commit adds the domain tests and fails on them; the RED checks pass.
- [x] Tests: the order of `RULE_MATCHES`; each label exactly, and no other;
      `isRuleMatch` for each match, and against an unknown word, a label, a name
      on `Object.prototype`, `undefined` and a non-string.
- [x] The **Mutation score** stays at or above the **Break threshold**, shown by
      a **Mutation run** narrowed to the module
      (`npm run test:mutation -- --mutate "<file>"`).
- [x] `npm run verify` is green.

## Blocked by

None, can start immediately.

## User stories addressed

- User stories 2 (the domain), 69, 70

## Notes

- **Mutation score** 100.00 (4 of 4 mutants killed, **Break threshold** 83),
  from a **Mutation run** narrowed to
  `packages/domain/src/rules/ruleMatches/ruleMatches.ts`.
- `packages/domain/src/rules/.gitkeep` is removed: the module replaces it.

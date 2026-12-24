---
status: done
---
# Rule fields

## Parent PRD

`prd.md`

## What to build

The four **Rule fields** in the domain, from store.js `field` and RuleList's
`fieldOpts`, kept as keys with a label (plan Phase 6; PRD Implementation
Decisions "Domain"; design log Q6).

`packages/domain/src/rules/ruleFields/ruleFields.ts`, with its test:

```ts
export const RULE_FIELDS = [
  'merchant', 'paypalPurpose', 'klarnaPurpose', 'merchantAndPurpose',
] as const;
export type RuleField = (typeof RULE_FIELDS)[number];
export const RULE_FIELD_LABELS: Readonly<Record<RuleField, string>>;
export function isRuleField(value: unknown): value is RuleField;
```

The labels are "Merchant", "Purpose · PayPal", "Purpose · Klarna" and
"Merchant + purpose".

**Read**: follow `packages/domain/src/rules/ruleMatches/` of ticket 05, module
and test.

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
- [x] Tests: the order of `RULE_FIELDS`; each label exactly, and no other;
      `isRuleField` for each field, and against a label, a wrong case, a name on
      `Object.prototype`, `undefined` and a non-string.
- [x] The **Mutation score** stays at or above the **Break threshold**, shown by
      a **Mutation run** narrowed to the module
      (`npm run test:mutation -- --mutate "<file>"`).
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `05-rule-matches.md` (the module to follow)

## User stories addressed

- User stories 4 (the domain), 69, 70

## Notes

- **Mutation score** 100.00 (6 of 6 mutants killed, **Break threshold** 83),
  from a **Mutation run** narrowed to
  `packages/domain/src/rules/ruleFields/ruleFields.ts`.

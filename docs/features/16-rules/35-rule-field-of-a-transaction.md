---
status: in-progress
---
# The rule field of a transaction

## Parent PRD

`prd.md`

## What to build

One function says which **Rule field** a transaction has, so that the matching
and "Save as exact rule" (20) agree (plan Phase 30; PRD Implementation Decisions
"Domain"; design log Q9). Nothing in the app calls it yet: ticket 36 does.

`packages/domain/src/rules/pickRuleField/pickRuleField.ts`, with its test:
`pickRuleField(merchant: string): RuleField` gives `paypalPurpose` when the
merchant contains "paypal", else `klarnaPurpose` when it contains "klarna", in
any case, else `merchant`. It never gives `merchantAndPurpose`.

**Read**: `via` in `docs/design/prototype/UncategorisedList.dc.html`; follow
`ruleFields.test.ts` of ticket 06.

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

- [ ] A RED commit adds the domain tests and fails on them; the RED checks pass.
- [ ] Tests: PayPal and Klarna each in several cases and inside a longer name;
      neither; both in one name, in either order, as `paypalPurpose`; an empty
      merchant as `merchant`.
- [ ] The **Mutation score** stays at or above the **Break threshold**, shown by
      a **Mutation run** narrowed to the module
      (`npm run test:mutation -- --mutate "<file>"`).
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `06-rule-fields.md`

## User stories addressed

- User stories 50 (the field), 67, 69, 70

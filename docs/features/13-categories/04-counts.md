---
status: in-progress
---
# Counts

## Parent PRD

`prd.md`

## What to build

The two utils that write a count (plan Phase 4; PRD Implementation Decisions
"Shared helpers and base styles"; design log Q21, A1), each in its own
folder under `apps/desktop/src/renderer/utils/` with its unit test, both
exported from `utils/index.ts`:

- `formatCount/formatCount.ts`: `formatCount(count: number): string`, a whole
  number with German grouping (`Intl.NumberFormat('de-DE')`), "1.234".
- `describeCount/describeCount.ts`: `describeCount(count: number, one:
  string, many: string): string`, the count through `formatCount`, a space
  and its word: `one` for exactly 1, else `many`.

Touches no gate file and nothing under `.claude/`; a step that seems to
need one stops and reports it. The issue-loop's agents write both the code
and its tests (`CLAUDE.md`, Tests).

**RED checks.** Before the RED commit, the RED step runs these four on the
RED state, with `<files>` the files it wrote or changed:

- `node_modules/.bin/prettier --check <files>`
- `node_modules/.bin/eslint <files>`
- `npm run typecheck`
- `npm run lint:deps`

The only findings allowed are those caused by a module or export this
ticket is still to build, or by a part one is still to gain (a parameter, a
prop, a field, a **Channel**; design log I3): the import or part typecheck
cannot find, the untyped values ESLint reports because of it, and
`not-to-unresolvable`. Every other finding is fixed before the commit, and
the RED report lists the ones left.

## Acceptance criteria

- [ ] A RED commit adds the unit tests and fails on them; the RED checks
      pass.
- [ ] `formatCount`: "0", "214", "999", "1.234", "1.234.567".
- [ ] `describeCount`: "0 rules", "1 rule", "2 rules", "1.234 transactions".
- [ ] `utils/index.ts` exports both.
- [ ] `npm run verify` is green.

## Blocked by

None — can start immediately.

## User stories addressed

- User stories 4, 6, 47, 65

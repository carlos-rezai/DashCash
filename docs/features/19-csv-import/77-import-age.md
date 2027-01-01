---
status: in-progress
---
# The age of an import

## Parent PRD

`prd.md`

## What to build

How long ago an account's last file came in, in store.js's words (plan Phase 55; PRD
Implementation Decisions "Last import"; design log Q32, A6). First used by
`79-last-import-on-the-card.md`.

`packages/domain/src/import/describeImportAge/describeImportAge.ts`, with its test:
`describeImportAge(lastImport: string, today: string): string`, both days
'YYYY-MM-DD':

- the same day: "today"; the day before: "yesterday"; else "3 days ago", in calendar
  days;
- a day after `today`, as after a clock set back: "today".

It counts days without the computer's time zone, so a change of the clocks adds or
loses none. An account without an import is the card's case, not this function's.
store.js's limits and its stale mark stay in 28.

**Read**: `importAge` in `docs/design/prototype/lib/store.js` (grep it); follow
`describeGoal.test.ts` in `packages/domain/src/accounts/describeGoal/`.

Touches no gate file and nothing under `.claude/`. The issue-loop's agents write
both the code and its tests (`CLAUDE.md`, Tests). **Stop and report**, without a
workaround, when a step seems to need a gate file or a change under `.claude/`,
when a failing test looks wrong, or when **Verify** fails outside this ticket's
files.

**RED checks.** Before the RED commit, the RED step runs these five on the RED
state, with `<files>` the files it wrote or changed:

- `node_modules/.bin/prettier --check <files>`
- `node_modules/.bin/eslint <files>`
- `npm run typecheck`
- `npm run lint:deps`
- `npm run test:stories`, the full story suite

The only findings allowed are those caused by a module, export, prop, field or
**Channel** this ticket is still to build: what typecheck cannot find, the
untyped values ESLint reports because of it, and `not-to-unresolvable`. This
ticket has no **Story**, so in the story suite nothing may fail. Every other
finding is fixed before the commit, and the RED report lists the ones left.

## Acceptance criteria

- [ ] A RED commit adds the unit tests and fails on them; the RED checks pass.
- [ ] Tests: 0, 1, 2 and 3 days; 400 days; a later day.
- [ ] Tests: over the end of a month, of a year and of a February with 29 days; over
      both changes of the clocks.
- [ ] The **Mutation score** of the domain files this ticket changes, from a run with
      `--mutate` on them alone (design log, correction C19), is at or above the **Break
      threshold**. The full run stays with the feature PR and the **Daily**.
- [ ] Every new assertion was seen failing without its change.
- [ ] `npm run verify` is green.

## Blocked by

None, can start immediately.

## User stories addressed

- User stories 69, 77, 78

## Notes

The build lists here what it left out or decided, and why.

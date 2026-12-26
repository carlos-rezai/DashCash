---
status: done
---
# A day from its ISO text

## Parent PRD

`prd.md`

## What to build

The days main sends as 'YYYY-MM-DD' become a day the renderer can format (plan
Phase 2; PRD Implementation Decisions "Shared helpers and base styles"; design log
Q35). First used by `45-balance-check-notice.md` and `46-duplicate-list.md`.

`apps/desktop/src/renderer/utils/readIsoDay/readIsoDay.ts`, with its test:
`readIsoDay(text: string): Date`, the day at local midnight, the reverse of
`formatIsoDay`. The barrel `utils/index.ts` exports it. The text always comes from
main, already checked, so an invalid one needs no handling.

**Read**: `formatIsoDay.ts` and, the one to follow, `formatIsoDay.test.ts` in
`apps/desktop/src/renderer/utils/formatIsoDay/`, time zones included.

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

- [x] A RED commit adds the unit tests and fails on them; the RED checks pass.
- [x] Tests: a day in summer time and one in winter time, 1 January, 31 December
      and 29 February, each at local midnight (hours, minutes, seconds and
      milliseconds 0) and back to its text through `formatIsoDay`.
- [x] Tests: the same day in the time zones of `formatIsoDay`'s test, and in one
      west of Greenwich.
- [x] The barrel exports it, checked as its neighbours check it.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

None, can start immediately.

## User stories addressed

- User stories 25, 77, 78

## Notes

The build lists here what it left out or decided, and why.

- `readIsoDay` adds `T00:00` to the text: a date-time without a zone is read as
  local time, a date alone as UTC.

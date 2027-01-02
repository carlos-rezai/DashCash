---
status: done
---
# A bank's day

## Parent PRD

`prd.md`

## What to build

The three ways German banks write a day are read, and a day that does not exist is
not (plan Phase 9; PRD Implementation Decisions "Domain: reading a file"; design
log Q13). Days and months with one digit are read too, in every bank's file:
correction C9 (design log, "Further corrections by the human"), which wins over the
PRD and the plan. First used by `13-import-rows.md`.

`packages/domain/src/import/parseBankDay/parseBankDay.ts`, with its test:
`parseBankDay(text: string): string | null`.

- "25.10.2026", "25.10.26" (always 20xx) and "2026-10-25" give '2026-10-25'.
- In the two forms with full stops, day and month each have one digit or two, in any
  mix: "5.7.2026", "05.7.2026", "5.07.2026" and "5.7.26" give '2026-07-05'. The year
  has two digits or four. The ISO form keeps two digits for month and day.
- Only a day the calendar has. Outer spaces are dropped. Anything else is `null`.
- It works without the clock and without the local time zone. The **Contract**'s
  `isIsoDay` cannot be used here: the domain imports nothing outside itself.

**Read**: design log Q13 and C9; follow
`packages/domain/src/money/parseEuros/parseEuros.test.ts`.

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
- [x] Tests: each of the three forms; 1 January and 31 December; 29 February in a
      leap year; outer spaces.
- [x] Tests, one digit: "5.7.2026", "05.7.2026", "5.07.2026", "5.7.26", and "5.10.2026"
      and "25.7.2026" with one digit in one place only.
- [x] `null` for: 29 February in another year, day 31 of a short month, also as
      "31.6.2026", month 13, month 0, day 0, "0.7.2026", day 32, a day or a month of
      three digits, a year of one or three digits, an empty text, a word, a day with
      more text before or after it, "2026/10/25" and "2026-7-5".
- [x] The **Mutation score** stays at or above the **Break threshold**.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

None, can start immediately.

## User stories addressed

- User stories 21, 77, 78

## Notes

The build lists here what it left out or decided, and why.

- Nothing is left out.
- Whether the calendar has a day is read from a `Date` in UTC that must give the same
  day back, as `isIsoDay` does: it needs no clock, no local time zone and no table of
  month lengths. The time zone rests on the `Z` in the text that is read, and a test
  reads a day in Europe/Berlin and in America/Los_Angeles. The clock needs no test:
  ESLint forbids `Date.now()` and `new Date()` without an argument in
  `packages/domain`.
- The time zone test needs `pool: 'forks'` in `stryker.config.js`: in a worker thread,
  the default of Stryker's Vitest runner, a test cannot set the time zone. The human
  approved this change of a gate file, and of the test in `gates/mutationTesting/` that
  pins it, for this ticket only. Full runs with 4 workers on the same machine:

  | Pool | Duration | Mutation score |
  | --- | --- | --- |
  | `threads`, the last run before the change | about 18 minutes | 87.23 |
  | `forks`, with the time zone test | 17 minutes 41 seconds | 87.23 |

- The same agents of the issue-loop wrote the code and its tests.

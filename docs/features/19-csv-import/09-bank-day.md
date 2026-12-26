---
status: open
---
# A bank's day

## Parent PRD

`prd.md`

## What to build

The three ways German banks write a day are read, and a day that does not exist is
not (plan Phase 9; PRD Implementation Decisions "Domain: reading a file"; design
log Q13). First used by `11-import-rows.md`.

`packages/domain/src/import/parseBankDay/parseBankDay.ts`, with its test:
`parseBankDay(text: string): string | null`.

- "25.10.2026", "25.10.26" (always 20xx) and "2026-10-25" give '2026-10-25'.
- Only a day the calendar has; day and month with two digits, as the banks write
  them. Outer spaces are dropped. Anything else is `null`.
- It works without the clock and without the local time zone. The **Contract**'s
  `isIsoDay` cannot be used here: the domain imports nothing outside itself.

**Read**: design log Q13; follow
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

- [ ] A RED commit adds the unit tests and fails on them; the RED checks pass.
- [ ] Tests: each of the three forms; 1 January and 31 December; 29 February in a
      leap year; outer spaces.
- [ ] `null` for: 29 February in another year, day 31 of a short month, month 13,
      month 0, day 0, day 32, an empty text, a word, a day with more text before or
      after it, and a day written "2026/10/25".
- [ ] The **Mutation score** stays at or above the **Break threshold**.
- [ ] Every new assertion was seen failing without its change.
- [ ] `npm run verify` is green.

## Blocked by

None, can start immediately.

## User stories addressed

- User stories 21, 77, 78

## Notes

The build lists here what it left out or decided, and why.

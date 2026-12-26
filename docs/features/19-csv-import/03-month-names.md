---
status: done
---
# Month names

## Parent PRD

`prd.md`

## What to build

The Summary step reads "Spending · Oct to date" and "in September" (plan Phase 3;
PRD Implementation Decisions "Shared helpers and base styles"; design log Q35).
First used by `59-summary-figures.md`.

`apps/desktop/src/renderer/utils/formatMonthName/formatMonthName.ts`, with its
test:

```ts
export function formatMonthName(day: Date, form: 'long' | 'short' = 'long'): string;
```

- `long`: the full English month, "September".
- `short`: "Oct", read from the list `formatDay.ts` already has and now exports;
  never a second list of short names.
- The barrel `utils/index.ts` exports the function, not the list.

**Read**: `formatDay.ts` and, the one to follow, `formatDay.test.ts` in
`apps/desktop/src/renderer/utils/formatDay/`.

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
- [x] Tests: each of the twelve full names, also without the second argument; each
      of the twelve short names, equal to the month `formatDay` writes for the same
      day.
- [x] The barrel exports it, checked as its neighbours check it.
- [x] `formatDay`'s tests are unchanged and green.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

None, can start immediately.

## User stories addressed

- User stories 41, 77, 78

## Notes

The build lists here what it left out or decided, and why.

- The full name comes from `toLocaleDateString('en-GB', { month: 'long' })`, so no
  second month list is written. The short name stays on `formatDay.ts`'s `MONTHS`:
  `Intl` writes "Sept" in `en-GB`.
- `?? ''` on the short name only satisfies `noUncheckedIndexedAccess`; a valid day
  never reaches it.
- No test covers that there is one list of short names, or that the barrel leaves
  the list out; both follow the ticket's text.

---
status: open
---
# The import plan: rows and period

## Parent PRD

`prd.md`

## What to build

The plan reads the file's rows and says how many there are and what they cover (plan
Phase 20, second half; PRD Implementation Decisions "Main process"; design log Q14,
I1). Which of them are new follows in `22-duplicates-in-the-plan.md`.

`apps/desktop/src/main/db/planImport/planImport.ts`: `ImportPlan` gains

```ts
rows: ImportRow[];                 // the readable rows, in file order
rowCount: number;                  // with the Unreadable rows
unreadableCount: number;
period: { from: string; to: string } | null;
```

- The rows come from `readImportRows` with the plan's mapping. `rowCount` is the
  readable rows plus the **Unreadable rows**; a footer left out does not count.
- `period` runs from the earliest to the latest day of the readable rows, whichever
  way the file runs; `null` without one.

**Read**: `planImport.ts` and `planImport.test.ts`, which this ticket extends and
follows; `readImportRows.ts` in `packages/domain/src/import/`.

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
- [ ] Tests, rows: the readable rows in file order; an **Unreadable row** in both
      counts and not in `rows`; a footer in neither; the rows read with a mapping
      of the request, not the profile's.
- [ ] Tests, period: a file with the newest row first, one with it last and an
      unsorted one; one row; none readable, `null`.
- [ ] Ticket 20's tests change only by the new fields.
- [ ] Every new assertion was seen failing without its change.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `11-import-rows.md`
- Blocked by `20-import-plan-of-a-bank.md`

## User stories addressed

- User stories 25, 75, 77, 78

## Notes

The build lists here what it left out or decided, and why.

---
status: done
---
# Kept duplicates

## Parent PRD

`prd.md`

## What to build

The user's decision per **Duplicate** gives the rows an **Import** brings (correction
C6 of the design log, "Corrections by the human", and E7; it wins over the PRD and the
plan). Added after the plan, beside its Phase 14. First used by
`25-duplicates-in-the-plan.md`.

`packages/domain/src/import/chooseNewRows/chooseNewRows.ts`, with its test:

```ts
// null: a place names no Duplicate.
export function chooseNewRows(
  rows: readonly ImportRow[],
  duplicates: readonly ImportRow[],
  kept: readonly number[],
): ImportRow[] | null;
```

- `duplicates` are those `findDuplicates` gave for the same rows; `kept` are the places
  of the ones to import anyway.
- The result is every row that is no **Duplicate** and every **Kept duplicate**, in
  file order, unchanged. All other **Duplicates** are skipped.
- Rows are told apart by their place, never by their content: two equal rows can have
  different decisions.
- `null` when a place in `kept` belongs to a row that is no **Duplicate**, or to none.

**Read**: `findDuplicates.ts` and `findDuplicates.test.ts` in
`packages/domain/src/import/findDuplicates/`, the test to follow; `ImportRow` in
`readImportRows.ts`; design log C6 and E7.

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
- [x] Tests: none kept, all skipped; one of two kept; all kept, whatever the order of
      their places; the file's order kept with a **Kept duplicate** between new rows.
- [x] Tests: two equal **Duplicates** with one kept; no **Duplicate** and none kept;
      no rows.
- [x] `null` for: the place of a row that is no **Duplicate**, a place no row has, and
      a good place beside a bad one.
- [x] The **Mutation score** stays at or above the **Break threshold**.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `16-duplicates.md`

## User stories addressed

- User stories 26, 60, 62, 77, 78

## Notes

The build lists here what it left out or decided, and why.

- Left out: nothing.
- Decided: a place listed twice in `kept` is not refused and brings its row once. The
  ticket gives `null` only for the place of a row that is no **Duplicate** or of no row,
  and the result is a choice among the rows. No test decides this.

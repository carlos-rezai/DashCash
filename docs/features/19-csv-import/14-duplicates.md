---
status: open
---
# Duplicates

## Parent PRD

`prd.md`

## What to build

A file that overlaps with an earlier one brings only what is new (plan Phase 14;
PRD Implementation Decisions "Domain: planning an import"; design log Q15). Nothing
in the app calls it before `22-duplicates-in-the-plan.md`.

`packages/domain/src/import/findDuplicates/findDuplicates.ts`, with its test:

```ts
export function findDuplicates(
  rows: readonly ImportRow[],
  stored: readonly Transaction[],
): { newRows: ImportRow[]; duplicates: ImportRow[] };
```

- `ImportRow` and `Transaction` come from `readImportRows.ts` (ticket 11).
- A row and a stored **Transaction** are equal when these four are: the day, the
  **Cents**, the **Normalised merchant** (`normaliseMerchant`) and the **Purpose**
  with its runs of spaces as one and none at the ends. The purpose is not
  normalised further: a digit or a capital in it counts.
- Each stored one matches one row, so equal rows are counted: with one stored and
  two in the file, the first is a **Duplicate** and the second a **New row**.
- Both parts keep the file's order and the rows as they are.

**Read**: `readImportRows.ts`;
`packages/domain/src/rules/normaliseMerchant/normaliseMerchant.ts`; design log Q15;
follow the first cases of
`packages/domain/src/rules/findMatchingRule/findMatchingRule.test.ts`.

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
- [ ] Tests, equality: equal in all four; each of the four differing alone; a
      merchant with another legal suffix; a digit in the purpose; extra spaces in
      the purpose.
- [ ] Tests, counting: none stored and two equal rows in the file, both new; one
      stored and two in the file; two stored and one in the file; no rows.
- [ ] Test: the file's order kept in both parts, **Duplicates** and **New rows**
      mixed.
- [ ] The **Mutation score** stays at or above the **Break threshold**.
- [ ] Every new assertion was seen failing without its change.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `11-import-rows.md`

## User stories addressed

- User stories 60, 61, 62, 63, 77, 78

## Notes

The build lists here what it left out or decided, and why.

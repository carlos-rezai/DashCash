---
status: done
---
# Duplicates

## Parent PRD

`prd.md`

## What to build

The rows of a file that seem to be stored already are found (plan Phase 14; PRD
Implementation Decisions "Domain: planning an import"; design log Q15). By correction
C6 (design log, "Corrections by the human", and E7), which wins over the PRD and the
plan, they are suspected only: what becomes of them is chosen in
`17-kept-duplicates.md`. Nothing in the app calls it before
`25-duplicates-in-the-plan.md`.

`packages/domain/src/import/findDuplicates/findDuplicates.ts`, with its test:

```ts
export function findDuplicates(
  rows: readonly ImportRow[],
  stored: readonly Transaction[],
): ImportRow[];
```

- `ImportRow` and `Transaction` come from `readImportRows.ts` (ticket 13).
- A row and a stored **Transaction** are equal when these four are: the day, the
  **Cents**, the **Normalised merchant** (`normaliseMerchant`) and the **Purpose**
  with its runs of spaces as one and none at the ends. The purpose is not
  normalised further: a digit or a capital in it counts.
- Each stored one matches one row, so equal rows are counted: with one stored and
  two in the file, only the first is a **Duplicate**.
- The result keeps the file's order and the rows as they are, places included.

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

- [x] A RED commit adds the unit tests and fails on them; the RED checks pass.
- [x] Tests, equality: equal in all four; each of the four differing alone; a
      merchant with another legal suffix; a digit in the purpose; extra spaces in
      the purpose.
- [x] Tests, counting: none stored and two equal rows in the file, none; one stored
      and two in the file, the first; two stored and one in the file; no rows.
- [x] Test: the file's order and the places kept, **Duplicates** and other rows mixed.
- [x] The **Mutation score** stays at or above the **Break threshold**.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `13-import-rows.md`

## User stories addressed

- User stories 60, 61, 62, 63, 77, 78

## Notes

The build lists here what it left out or decided, and why.

- Tabs, line breaks and no-break spaces in a **Purpose** count as spaces: any run of
  white space is one space, and none stays at the ends. Tests in
  `findDuplicates.test.ts` decide it. Reason: `normaliseMerchant` treats the
  merchant, the other text compared, the same way; a bank writes such a character
  for layout, so it tells no two purchases apart; and trimming, as the other import
  units do, takes them off the ends already.

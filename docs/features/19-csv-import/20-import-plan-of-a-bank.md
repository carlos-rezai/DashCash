---
status: open
---
# The import plan: file and bank

## Parent PRD

`prd.md`

## What to build

The one place in main that works out an **Import** reads the file and finds its bank
(plan Phase 20, first half; PRD Implementation Decisions "Main process"; design log
Q6, Q28, P4 and the human's decision below it, I1). Its rows follow in
`21-rows-in-the-plan.md`. No handler calls it before `25-preview-in-main.md`.

`apps/desktop/src/main/db/planImport/planImport.ts`, with its test against in-memory
`node:sqlite`:

```ts
export type ImportPlan = {
  columns: string[];                 // the Header row
  firstRow: string[];                // the first row below it
  profile: { id: string; name: string; mapping: ColumnMapping } | null;
  mapping: ColumnMapping;            // the one used for this plan
};
export function planImport(
  db: DatabaseSync,
  request: ImportRequest,
): ImportPlan | null;
```

- `ImportPlan` is a type of its own, not an `ImportPreview`. It holds only what is
  built: tickets 21 to 24 each add their fields, and no field ever has a stand-in.
- The request is already checked. The content goes through `decodeCsv` and
  `parseCsv`; `null` when it is no CSV.
- `profile` is the stored **Bank profile** whose **Header row** equals the file's,
  column by column in order; `null` for a **New bank format**.
- `mapping` is the request's; without one the profile's; without a profile
  `guessMapping`.
- An `accountId` that names no account throws, and so does a stored profile whose
  **Header row** or mapping is malformed. It writes nothing.

**Read**: `decodeCsv.ts`, `parseCsv.ts` and `columnMapping.ts` in
`packages/domain/src/import/`; `importRows.ts` (ticket 13) and `accountRows.ts` in
`apps/desktop/src/main/db/test-support/`; `listRules.ts`; follow `listRules.test.ts`.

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
- [ ] Tests, bank: a new bank with the guess and no profile; a known one with its
      id, name and mapping, another profile stored beside it; a mapping in the
      request winning over the guess and over the profile's; the same columns in
      another order as a **New bank format**.
- [ ] Tests, file: the columns and the first row as the file has them; a file in
      Windows-1252 with an umlaut; content that is no CSV gives `null`.
- [ ] Tests, refusals: an unknown account throws; a stored **Header row** that is no
      list of texts, and a stored mapping that fails its guard, each throw.
- [ ] After each, every table holds what it held.
- [ ] Every new assertion was seen failing without its change.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `06-decode-csv.md`
- Blocked by `07-parse-csv.md`
- Blocked by `13-import-tables.md`
- Blocked by `19-preview-request-guard.md`

## User stories addressed

- User stories 8, 36, 75, 77, 78

## Notes

The build lists here what it left out or decided, and why.

---
status: in-progress
---
# The import plan: file and bank

## Parent PRD

`prd.md`

## What to build

The one place in main that works out an **Import** reads the file and finds its bank
(plan Phase 20, first half; PRD Implementation Decisions "Main process"; design log
Q6, Q28, P4 and the human's decision below it, I1). Corrections C1, C2, C4 and C5
(design log, "Corrections by the human", E3 and E4) hold here and win over the PRD and
the plan. Its rows follow in `24-rows-in-the-plan.md`. No handler calls it before
`28-preview-in-main.md`.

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
  built: tickets 24 to 27 each add their fields, and no field ever has a stand-in.
- The request is already checked. The content goes through `decodeCsv` and
  `parseCsv`; `null` when it is no CSV.
- Correction C15: `decodeCsv` reads a content that starts with a byte-order mark as
  UTF-8 without the mark, whatever follows; bytes that are no UTF-8 become "�". This
  ticket changes `packages/domain/src/import/decodeCsv/decodeCsv.ts` and extends its
  test.
- `profile` is the stored **Bank profile** whose **Header row** equals the file's,
  column by column in order; `null` for a **New bank format**.
- `mapping` is the request's; without one the profile's; without a profile
  `guessMapping`.
- A mapping whose amount names a column that `canHoldAmount` refuses throws, whether
  it comes from the request or a profile.
- An `accountId` that names no account throws, and so does a stored profile whose
  **Header row** or mapping is malformed. It writes nothing.

**Read**: `decodeCsv.ts`, `parseCsv.ts` and `columnMapping.ts` in
`packages/domain/src/import/`; `bankHeaders.ts` in
`packages/domain/src/test-support/bankHeaders/`; `importRows.ts` (ticket 15) and
`accountRows.ts` in `apps/desktop/src/main/db/test-support/`; `listRules.ts`; follow
`listRules.test.ts`.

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
- [ ] Tests, the three exports, each with invented rows: the columns, the first row
      and the guess; Postbank's in Windows-1252 below a preamble, with an umlaut in a
      column and in the first row; the Sparkasse's quoted; Renault Bank's in UTF-8
      with a byte-order mark.
- [ ] Tests, bank: a known one with its id, name and mapping, another profile stored
      beside it; the same bank's file in the other encoding known too; a mapping in
      the request winning over the guess and over the profile's; the same columns in
      another order as a **New bank format**.
- [ ] Tests, refusals: content that is no CSV gives `null`; an unknown account, an
      amount on "Soll" and one on "Haben", a stored **Header row** that is no list of
      texts, and a stored mapping that fails its guard, each throw.
- [ ] Tests, C15, in `decodeCsv.test.ts`: a byte-order mark before a text with a
      Windows-1252 umlaut gives no mark, the text around the umlaut and "�" in its
      place; the mark alone gives an empty text. Ticket 06's tests are unchanged.
- [ ] The **Mutation score** of the domain files this ticket changes, from a run with
      `--mutate` on them alone (correction C19), is at or above the **Break threshold**.
- [ ] After each, every table holds what it held.
- [ ] Every new assertion was seen failing without its change.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `06-decode-csv.md`
- Blocked by `08-closing-lines.md`
- Blocked by `09-column-mapping.md`
- Blocked by `15-import-tables.md`
- Blocked by `22-preview-request-guard.md`

## User stories addressed

- User stories 8, 17, 19, 36, 75, 77, 78

## Notes

The build lists here what it left out or decided, and why.

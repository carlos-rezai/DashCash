---
status: open
---
# Column mapping

## Parent PRD

`prd.md`

## What to build

The model of a **Column mapping**, its guard and the guess a **New bank format**
starts with (plan Phase 8; PRD Implementation Decisions "Domain: reading a file";
design log Q11, Q12). The **Contract** uses the guard in
`19-preview-request-guard.md`, main both in `20-import-plan-of-a-bank.md`.

`packages/domain/src/import/columnMapping/columnMapping.ts`, with its test:

```ts
export type ColumnMapping = {
  date: number | null; amount: number | null; merchant: number | null;
  purpose: number | null; balance: number | null;
};
export function isColumnMapping(value: unknown): value is ColumnMapping;
export function guessMapping(columns: readonly string[]): ColumnMapping;
```

- Each field is the place of a column, from 0, or `null` for none. The guard takes
  whole numbers from 0 and `null`; that date, amount and merchant are needed is
  `11-import-rows.md`'s rule, not the guard's.
- `guessMapping` looks for these names, in any case and in this order, and takes
  the first of two equal columns:
  - date: "Buchungstag", "Buchungsdatum", "Belegdatum", "Datum";
  - amount: "Betrag", "Betrag (€)";
  - merchant: "Beguenstigter/Zahlungspflichtiger", "Empfänger", "Beschreibung",
    "Text";
  - purpose: "Verwendungszweck"; balance: "Saldo".
- The lint rule on money names forbids a plain number only for a name typed
  `number` alone; `number | null` as above follows design log Q11. If ESLint
  reports it, stop and report.

**Read**: `profiles:` in `docs/design/prototype/lib/store.js` (grep it), whose
`columns` are the four banks; follow
`packages/domain/src/rules/ruleFields/ruleFields.test.ts`.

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
- [ ] `guessMapping`: the whole mapping for the columns of store.js's four
      profiles; names in another case; the earlier name of the list when two of
      them occur, whichever column stands first; the first of two equal columns; an
      unknown header with five times `null`; no columns.
- [ ] `isColumnMapping`: a valid mapping, one with place 0 and one of five `null`
      pass; a missing field, a negative number, a fraction, a text, `undefined` in a
      field and a non-object each fail.
- [ ] The **Mutation score** stays at or above the **Break threshold**.
- [ ] Every new assertion was seen failing without its change.
- [ ] `npm run verify` is green.

## Blocked by

None, can start immediately.

## User stories addressed

- User stories 32, 34, 77, 78

## Notes

The build lists here what it left out or decided, and why.

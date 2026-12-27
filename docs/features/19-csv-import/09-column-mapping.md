---
status: done
---
# Column mapping

## Parent PRD

`prd.md`

## What to build

The model of a **Column mapping**, its guard and the guess a **New bank format**
starts with (plan Phase 8; PRD Implementation Decisions "Domain: reading a file";
design log Q11, Q12). The guess fits the three real exports, and Soll and Haben are
never an amount: corrections C4 and C5 (design log, "Corrections by the human", E3 and
E4), which win over the PRD and the plan. The **Contract** uses the guard in
`22-preview-request-guard.md`, main all of it in `23-import-plan-of-a-bank.md`.

`packages/domain/src/import/columnMapping/columnMapping.ts`, with its test:

```ts
export type ColumnMapping = {
  date: number | null; amount: number | null; merchant: number | null;
  purpose: number | null; balance: number | null;
};
export function isColumnMapping(value: unknown): value is ColumnMapping;
export function guessMapping(columns: readonly string[]): ColumnMapping;
// Whether a column of this name may hold the amount: not "Soll", not "Haben".
export function canHoldAmount(column: string): boolean;
```

- Each field is the place of a column, from 0, or `null` for none. The guard takes
  whole numbers from 0 and `null`; that date, amount and merchant are needed is
  `13-import-rows.md`'s rule, not the guard's.
- `guessMapping` looks for these names, as whole names, in any case and without outer
  spaces, in this order, and takes the first of two equal columns:
  - date: "Buchungstag", "Buchungsdatum", "Belegdatum", "Datum";
  - amount: "Betrag", "Betrag (€)";
  - merchant: "Beguenstigter/Zahlungspflichtiger", "Begünstigter / Auftraggeber",
    "Name Zahlungsbeteiligter", "Empfänger", "Beschreibung", "Text";
  - purpose: "Verwendungszweck"; balance: "Saldo", "Saldo nach Buchung".
- `canHoldAmount` compares names the same way.
- The lint rule on money names forbids a plain number only for a name typed
  `number` alone; `number | null` as above follows design log Q11. If ESLint
  reports it, stop and report.

**Read**: `profiles:` in `docs/design/prototype/lib/store.js` (grep it), whose
`columns` are the prototype's four banks; `bankHeaders.ts` in
`packages/domain/src/test-support/bankHeaders/`, whose lines `parseCsv` splits into
columns; follow `packages/domain/src/rules/ruleFields/ruleFields.test.ts`.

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
- [x] `guessMapping`, the three real exports, each compared whole:

      | Bank | date | amount | merchant | purpose | balance |
      | --- | --- | --- | --- | --- | --- |
      | Postbank | 0 | 11 | 3 | 4 | `null` |
      | Sparkasse | 1 | 14 | 11 | 4 | `null` |
      | Renault Bank | 4 | 11 | 6 | 10 | 13 |

      so never "Wert", "Valutadatum", "Buchungstext", "Abweichender Empfänger",
      "Soll", "Haben" or "Lastschrift Ursprungsbetrag".
- [x] `guessMapping`: a header with Soll and Haben and no Betrag has no amount; the
      whole mapping for the columns of store.js's four profiles; names in another case
      and with outer spaces; the earlier name of the list when two of them occur,
      whichever column stands first; the first of two equal columns; an unknown header
      with five times `null`; no columns.
- [x] `canHoldAmount`: false for "Soll" and "Haben", in another case and with outer
      spaces too; true for "Betrag" and "Sollzins".
- [x] `isColumnMapping`: a valid mapping, one with place 0 and one of five `null`
      pass; a missing field, a negative number, a fraction, a text, `undefined` in a
      field and a non-object each fail.
- [x] The **Mutation score** stays at or above the **Break threshold**.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `07-parse-csv.md`

## User stories addressed

- User stories 32, 34, 77, 78

## Notes

The build lists here what it left out or decided, and why.

- `isColumnMapping` asks only for the five fields. A further key passes, since the
  ticket names none as a failure.
- `guessMapping` does not call `canHoldAmount`: neither amount name is "Soll" or "Haben".
- Names are compared after trimming and lower casing, without Unicode normalisation.
- One mutant of `columnMapping.ts` survives, `toUpperCase` for `toLowerCase`. Both
  sides of every comparison go through it, so no name of the lists can tell them apart.

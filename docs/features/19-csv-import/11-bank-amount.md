---
status: done
---
# A bank's amount

## Parent PRD

`prd.md`

## What to build

A bank's amount becomes **Cents**, and one in another notation is reported instead
of guessed (plan Phase 10; PRD Implementation Decisions "Domain: reading a file";
design log Q13, A1). First used by `13-import-rows.md`.

`packages/domain/src/import/parseBankAmount/parseBankAmount.ts`, with its test:
`parseBankAmount(text: string): Cents | null`.

- It checks the notation strictly, then lets `parseEuros` make the **Cents**.
- Read: an optional leading minus (also U+2212) or plus; digits, with full stops
  only between groups of three; a comma with one or two decimals, or none; "€" or
  "EUR" after or before it. Outer spaces are dropped.
- Everything else is `null`, a value beyond the safe integer range included.

**Read**: `packages/domain/src/money/parseEuros/parseEuros.ts`; follow
`parseEuros.test.ts` beside it.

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
- [x] Tests: "-1.234,56", "+20,00", "6,80 EUR", "6,80 €", "-6,80", "1234,56"
      without grouping, a whole number, one decimal, millions with two full stops,
      a minus as U+2212, 0.
- [x] `null` for: "6.80", "1,234.56", "1,234", "1.23,00", "1.2345,00", three
      decimals, a trailing sign, two signs, an empty text, "€" alone, a word.
- [x] The **Mutation score** stays at or above the **Break threshold**.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

None, can start immediately.

## User stories addressed

- User stories 22, 23, 77, 78

## Notes

The build lists here what it left out or decided, and why.

- Nothing is left out.
- A sign belongs to the number: "€ -6,80" is read, and a sign before the currency,
  "-€6,80", is `null`. The ticket does not describe that form, so it is reported, not
  guessed. No test covers it.
- Between the currency and the amount there is nothing, one space or one no-break
  space. Two or more, or any other blank, make the text `null`.
- Outer spaces are dropped with `trim`, as `parseBankDay` does, so tabs and line
  breaks at either end are dropped too.
- With full stops, the first group does not start with 0: German grouping never
  produces one, so "0.123" can only be a decimal point and is `null`. "0", "0,00" and
  "0,5" are read without grouping.
- The plus is removed before `parseEuros`, which does not read one.
- The same agents of the issue-loop wrote the code and its tests.

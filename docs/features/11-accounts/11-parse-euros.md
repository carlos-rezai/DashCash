---
status: in-progress
---
# Euro input parse

## Parent PRD

`prd.md`

## What to build

store.js `parseEur` in the domain (plan Phase 12; PRD "Euro input",
Implementation Decisions "Domain"; design log Q8).

`packages/domain/src/money/parseEuros/parseEuros.ts` (with its test):
`parseEuros(text: string): Cents | null` drops `€`, spaces, no-break
spaces and dots; reads U+2212 as minus; the comma is the decimal
separator; more than two decimals round as `Math.round` does (half
towards +∞); empty text or any other character (letters, a second comma,
a sign after a digit) is `null`. It works on the digits, never through a
float, and returns **Cents** without a cast outside `cents.ts`.

Touches no gate file. Before the RED commit,
`node_modules/.bin/prettier --check <files>`, `node_modules/.bin/eslint
<files>` and `npm run typecheck` run clean on the files written. The
issue-loop's agents write both the code and its tests (`CLAUDE.md`,
Tests).

## Acceptance criteria

- [ ] A RED commit adds the domain tests and fails on them.
- [ ] Tests: `1.529,60`; with `€` and spaces; a no-break space; U+2212 and
      the hyphen; no decimals; one decimal; rounding half up at the third
      decimal on both signs; empty and blank text; letters; a second
      comma; a sign after a digit.
- [ ] The **Mutation score** stays at or above the **Break threshold**.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `01-cents-lint-rule.md` (every later ticket is written
  against the rule)

## User stories addressed

- User stories 14, 15, 16, 17, 65, 67

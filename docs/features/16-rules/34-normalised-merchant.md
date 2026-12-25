---
status: in-progress
---
# Normalised merchant

## Parent PRD

`prd.md`

## What to build

"REWE Markt GmbH" and "rewe markt 4471" become the same text (plan Phase 29; PRD
Implementation Decisions "Domain"; design log Q7, Q8). Nothing in the app calls
it yet: ticket 36 does, then 18 and 20.

`packages/domain/src/rules/normaliseMerchant/normaliseMerchant.ts`, with its
test: `normaliseMerchant(text: string): string`, in this order:

1. lower case;
2. without digits;
3. without the legal suffixes `gmbh`, `ag`, `s.a.r.l.`, `se`, `e.k.`, `kg`, `inc`
   and `pbc` as whole words, a word being letters and digits of any alphabet;
4. runs of spaces as one, none at the ends.

It takes a **Purpose** or a **Pattern** too. It departs from store.js's
`normalise` in three places, on purpose (Q8): a suffix that ends in a full stop
is removed, also at the end; an umlaut does not end a word; digits go before the
suffixes, so that normalising twice changes nothing.

**Read**: `normalise`, the merchants and the purposes in
`docs/design/prototype/lib/store.js` (grep `normalise`, `merchant:`); follow
`packages/domain/src/money/parseEuros/parseEuros.test.ts`.

Touches no gate file and nothing under `.claude/`; a step that seems to need
one stops and reports it. The issue-loop's agents write both the code and its
tests (`CLAUDE.md`, Tests).

**RED checks.** Before the RED commit, the RED step runs these four on the RED
state, with `<files>` the files it wrote or changed:

- `node_modules/.bin/prettier --check <files>`
- `node_modules/.bin/eslint <files>`
- `npm run typecheck`
- `npm run lint:deps`

The only findings allowed are those caused by a module, export, prop, field or
**Channel** this ticket is still to build: the import or part typecheck cannot
find, the untyped values ESLint reports because of it, and
`not-to-unresolvable`. Every other finding is fixed before the commit, and the
RED report lists the ones left.

## Acceptance criteria

- [ ] A RED commit adds the domain tests and fails on them; the RED checks pass.
- [ ] Tests: "REWE Markt GmbH" and "rewe markt 4471" as "rewe markt"; each of the
      eight suffixes; one inside a word kept ("Agentur", "Sekt"); "AMAZON EU
      S.A.R.L." as "amazon eu"; "Käse Müller" as "käse müller"; "Bahn AG24" as
      "bahn"; runs of spaces and spaces at the ends; "4471" and "" as "".
- [ ] Normalising twice equals normalising once for each of these.
- [ ] Every merchant and purpose of store.js, written out with its expected
      result, gives what store.js's `normalise` gives, "AMAZON EU S.A.R.L."
      apart.
- [ ] The **Mutation score** stays at or above the **Break threshold**, shown by
      a **Mutation run** narrowed to the module
      (`npm run test:mutation -- --mutate "<file>"`).
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `05-rule-matches.md` (the folder `rules/`)

## User stories addressed

- User stories 47, 48 (capitals), 49, 53 (nothing left), 69, 70

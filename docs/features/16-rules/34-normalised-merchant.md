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

- [x] A RED commit adds the domain tests and fails on them; the RED checks pass.
- [x] Tests: "REWE Markt GmbH" and "rewe markt 4471" as "rewe markt"; each of the
      eight suffixes; one inside a word kept ("Agentur", "Sekt"); "AMAZON EU
      S.A.R.L." as "amazon eu"; "Käse Müller" as "käse müller"; "Bahn AG24" as
      "bahn"; runs of spaces and spaces at the ends; "4471" and "" as "".
- [x] Normalising twice equals normalising once for each of these.
- [x] Every merchant and purpose of store.js, written out with its expected
      result, gives what store.js's `normalise` gives, "AMAZON EU S.A.R.L."
      apart.
- [x] The **Mutation score** stays at or above the **Break threshold**, shown by
      a **Mutation run** narrowed to the module
      (`npm run test:mutation -- --mutate "<file>"`).
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `05-rule-matches.md` (the folder `rules/`)

## User stories addressed

- User stories 47, 48 (capitals), 49, 53 (nothing left), 69, 70

## Notes

What the function does where the ticket leaves a case open:

- **A letter straight after a dotted suffix**: the suffix is no whole word and
  stays: "e.K.Nord" gives "e.k.nord", "S.A.R.L.Nord" gives "s.a.r.l.nord".
  Where those letters are a suffix themselves ("e.K.AG", "e.K.GmbH",
  "e.K.e.K."), that one goes first, the dotted one is then a whole word and
  goes too: the result is "". Suffixes are removed one at a time until none is
  left, so normalising twice still changes nothing. **No test holds this**: one
  global replace passes all 225 and leaves "e.k." for "e.K.AG".
- **Digits outside 0-9**: every decimal digit of any script goes (Arabic-Indic,
  full-width). "²" and "½" are not decimal digits and stay; they are no letters
  either, so "²AG" gives "²".
- **An umlaut stored as a letter with a combining mark**: the text is composed
  (NFC) first, so "Käse" in that form gives "käse", the same text as the other
  form. Without the composing it would lose its "se" and give "kä". **No test
  holds this**: all 225 pass without it.
- **Zero-width characters**: a zero-width space or joiner and a soft hyphen stay
  in the text and, being no letters, end a word: "Ha", U+200B, "se" gives "ha"
  and U+200B. U+FEFF counts as a space.
- **A language's own lower case**: lower case takes no locale. "İ" becomes "i"
  with a combining dot, which does not compose, so "İse" loses its "se". "ẞ"
  becomes "ß", not "ss", so "STRAẞE" and "STRASSE" differ. A final Greek "Σ"
  becomes "ς".

A long text: 100,000 letters or spaces take 1 ms. One suffix per pass makes the
time grow with the square of their number: 10,000 characters of "ag " take
10 ms, 100,000 about 0.8 s.

**Mutation score** 100.00 (17 mutants killed, 1 timeout, none survived, **Break
threshold** 83), from a **Mutation run** narrowed to
`packages/domain/src/rules/normaliseMerchant/normaliseMerchant.ts`.

Wrong versions, each tried once and put back (tests failing of 225, and one):

- suffixes before digits: 2, "Bahn A2G" ("Bahn AG24" passes either way, since
  only letters decide where a word ends)
- one suffix missing (`pbc`): 2, "Nordwind PBC"
- no whole-word check before: 15, "Montag"
- no whole-word check after: 10, "Sekt"
- letters of a to z only: 7, "Käse Müller"
- a full stop as any character: 6, "Nordwind SXA.R.L."
- only the first suffix removed: 8, "Nordwind SE KG"
- no trim: 40, "REWE Markt GmbH"
- runs of spaces kept: 14, "Nordwind AG Kiel"

`verify` was stopped for low memory during the story suite, so every script of
its chain was then run by itself, in order: all 15 exit 0 (3896 unit tests, 882
story tests).

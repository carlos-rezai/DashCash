---
status: done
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
3. composed (NFC), so that a letter and a combining mark are the one letter
   where Unicode has it;
4. without the legal suffixes `gmbh`, `ag`, `s.a.r.l.`, `se`, `e.k.`, `kg`, `inc`
   and `pbc` as whole words, a word being letters of any alphabet with their
   combining marks (the digits are gone by then);
5. runs of spaces as one, none at the ends.

It takes a **Purpose** or a **Pattern** too. It departs from store.js's
`normalise` on purpose. By Q8, a suffix that ends in a full stop is removed, also
at the end; an umlaut does not end a word; digits go before the suffixes, so that
normalising twice changes nothing. And it composes, which store.js does not
(design log, Implementation Results D1).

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

What the function does in detail, where the steps above do not say it all:

- **A letter straight after a dotted suffix**: the suffix is no whole word and
  stays: "e.K.Nord" gives "e.k.nord", "S.A.R.L.Nord" gives "s.a.r.l.nord".
  Where those letters are a suffix themselves ("e.K.AG", "e.K.GmbH",
  "e.K.e.K."), that one goes first, the dotted one is then a whole word and
  goes too: the result is "". Suffixes are removed one at a time until none is
  left, so normalising twice still changes nothing.
- **Digits outside 0-9**: every decimal digit of any script goes (Arabic-Indic,
  full-width). "²" and "½" are not decimal digits and stay; they are no letters
  either, so "²AG" gives "²".
- **Combining marks** are part of a word, so no suffix is taken from beside one:
  "Nordwind AG" with U+0308 after it keeps its "ag", and "İse" keeps its "se"
  (lower case makes "İ" an "i" with a combining dot, which does not compose).
- **A letter and a combining mark** are composed (NFC) where Unicode has the one
  letter: "Käse" stored that way gives the same "käse" as the other form. The
  composing comes after lower case and after the digits go, since "J" with
  U+030C composes only in lower case, and "Mu24" with U+0308 and "ller" only
  without its digits.
- **Zero-width characters**: a zero-width space or joiner and a soft hyphen stay
  in the text and, being no letters, end a word: "Ha", U+200B, "se" gives "ha"
  and U+200B. U+FEFF counts as a space.
- **A language's own lower case**: lower case takes no locale. "ẞ" becomes "ß",
  not "ss", so "STRAẞE" and "STRASSE" differ. A final Greek "Σ" becomes "ς".
- **Normalising twice** changes nothing for well-formed text. It can change a
  string holding lone halves of a surrogate pair, which is not Unicode text and
  which no Unicode decoder puts out: in U+D835, "ag", U+DFCE the halves join
  when "ag" goes and make a digit, which only the second call removes.

A long text: 100,000 letters or spaces take 1 ms. One suffix per pass makes the
time grow with the square of their number. The worst shape is repeated "e.k.":
about 0.1 s for 10,000 characters and 10 s for 100,000. A text of a bank's
length is always fast.

**Mutation score** 100.00 (21 mutants killed, 1 timeout, none survived, **Break
threshold** 83), from a **Mutation run** narrowed to
`packages/domain/src/rules/normaliseMerchant/normaliseMerchant.ts`.

Wrong versions of the module (tests failing of 241, and one):

- suffixes before digits: 2, "Bahn A2G" ("Bahn AG24" passes either way, since
  only letters and marks decide where a word ends)
- one suffix missing (`pbc`): 2, "Nordwind PBC"
- no whole-word check before: 17, "Montag"
- no whole-word check after: 11, "Sekt"
- letters of a to z only: 10, "Käse Müller"
- a full stop as any character: 6, "Nordwind SXA.R.L."
- only the first suffix removed: 10, "Nordwind SE KG"
- one global replace: 2, "e.K.AG"
- no trim: 41, "REWE Markt GmbH"
- runs of spaces kept: 11, "Nordwind AG Kiel"
- no composing: 3, "Ka" with U+0308 and "se"
- composing before lower case and digits: 4, "Mu24" with U+0308 and "ller"
- composing between the digits and lower case: 2, "J" with U+030C
- marks end a word before a suffix: 1, "İse"
- marks end a word after a suffix: 1, "Nordwind AG" with U+0308
- only 0-9 as digits: 1, "Nordwind" with Arabic-Indic digits
- every number as a digit: 1, "Nordwind ²"

`verify` exits 0 (3912 unit tests, 882 story tests).

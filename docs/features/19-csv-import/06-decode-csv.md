---
status: done
---
# Bytes to text

## Parent PRD

`prd.md`

## What to build

"Bäckerei" keeps its umlaut whatever encoding the bank uses (plan Phase 6; PRD
Implementation Decisions "Domain: reading a file"; design log Q9). Both encodings are
binding by correction C2 (design log, "Corrections by the human"). Nothing in the
app calls it before `23-import-plan-of-a-bank.md`.

`packages/domain/src/import/decodeCsv/decodeCsv.ts`, with its test:
`decodeCsv(content: Uint8Array): string`. It reads UTF-8, or Windows-1252 when the
bytes are not valid UTF-8, and drops a byte-order mark. Since ticket 23 (correction
C15) a file that starts with a byte-order mark is read as UTF-8 without the mark,
whatever follows; bytes that are no UTF-8 become "�". `TextDecoder` is typed in
this package and no module import, so the **Layer rules** hold.

**Read**: design log Q9; follow
`packages/domain/src/money/parseEuros/parseEuros.test.ts` for the shape of a domain
test.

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
- [x] Tests, the bytes written out as numbers and never encoded by the code under
      test: "Bäckerei Kamps" in UTF-8 and in Windows-1252; every umlaut and "ß" in
      Windows-1252, small and capital; "€" in both (0x80 in Windows-1252); a UTF-8
      text with a byte-order mark, given back without the mark; plain ASCII; no bytes,
      an empty text.
- [x] Test: a long text whose only umlaut in Windows-1252 stands at its end is read as
      Windows-1252 throughout.
- [x] The **Mutation score** stays at or above the **Break threshold**.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

None, can start immediately.

## User stories addressed

- User stories 17, 77, 78

## Notes

The build lists here what it left out or decided, and why.

- The byte-order mark is dropped by the UTF-8 decoder itself, so no code of its own
  removes it.
- A byte-order mark before bytes that are not valid UTF-8 was left out here: such a
  file was read as Windows-1252 and kept the mark's three bytes as "ï»¿". Ticket 23
  changed that (correction C15): it is read as UTF-8 without the mark, and what is no
  UTF-8 in it becomes "�". A test of ticket 23 covers it.

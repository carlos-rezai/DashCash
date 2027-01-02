---
status: done
---
# The preview's types and guard

## Parent PRD

`prd.md`

## What to build

What crosses the **Bridge** for an **Import preview**, and the guard main narrows
the request with (plan Phase 19; PRD Implementation Decisions "Contract"; design log
Q7, A10). Corrections C3 and C6 (design log, "Corrections by the human", E5 and E7)
add fields and win over the PRD, the plan and Q7. The **Channel** joins in
`28-preview-in-main.md`.

`packages/contract/src/channels/channels.ts` gains:

- the types `ImportFile`, `ImportRequest` and `ImportPreview` of design log Q7, with
  these changes:

  ```ts
  // ImportRequest also has
  keptDuplicates: number[];     // places of the Duplicates to import anyway
  // ImportPreview also has
  unreadableLines: number[];    // in place of unreadableCount: the line in the file of
                                // each Unreadable row (correction C18), ascending
  pendingCount: number;         // Pending rows, left out
  duplicates: DuplicateRow[];   // every suspected one, kept or not, in file order
  skippedCount: number;         // in place of duplicateCount: those not kept
  // and in it newCount and every figure count the Kept duplicates as new
  export type DuplicateRow = Transaction & { place: number };
  ```

  `ColumnMapping`, `MonthTotals` and `Transaction` come from the domain and are
  re-exported as types;
- the guard `isImportRequest(value: unknown): value is ImportRequest`:
  - `accountId` is a string;
  - `file` has a `name` that is a string and not empty, and a `content` that is a
    `Uint8Array`, an empty one included, of at most `MAX_IMPORT_BYTES`, an exported
    constant of 5 × 1.024 × 1.024 (correction C16);
  - `mapping` is `null` or passes `isColumnMapping`;
  - `keptDuplicates` is an array of whole numbers from 0, none twice; that each names
    a **Duplicate** is main's check, in `25-duplicates-in-the-plan.md`;
  - `today` passes `isIsoDay`.

The file's comment that names the domain's guards is kept true.

**Read**: design log Q7, E5 and E7; `isRuleDraft` and `isIsoDay` in `channels.ts`.
Named parts only, found by grep, since the file is over 1.000 lines long: in
`channels.test.ts`, which this ticket extends, `describe('isRuleDraft')` with its
`RULE_FAILURES`, and "exports the type RuleDraft and the guard isRuleDraft", the ones
to follow.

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
- [x] A valid request passes with a mapping, with `null` as the mapping, with no
      bytes in the file, and with no and with two kept **Duplicates**, 0 among them.
- [x] Refused: an `accountId` that is no string; an empty file name and one that is
      no string; bytes as an array of numbers and as a text; a file that is no
      object; a malformed mapping and none at all; a day that does not exist; each
      key missing; a non-object, `null` and an array.
- [x] Tests, C16: a content of exactly `MAX_IMPORT_BYTES` passes, one byte more is
      refused; the constant is 5.242.880.
- [x] Refused, `keptDuplicates`: no array, a negative place, a fraction, a text and
      the same place twice.
- [x] The package exports the types and the guard, checked as its neighbours are.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `09-column-mapping.md`
- Blocked by `13-import-rows.md`
- Blocked by `21-two-months.md`

## User stories addressed

- User stories 75, 76, 77, 78

## Notes

The build lists here what it left out or decided, and why.

- A `keptDuplicates` array with a hole in it is refused, since a hole is no whole
  number. No test decides it.
- Extra keys in the request and in its `file` are accepted, as `isRuleDraft` accepts
  them: the ticket names what must be there, not what must be absent. No test decides
  it.
- A file name of spaces alone is accepted: the ticket asks only for a name that is not
  empty. No test decides it (one accepts outer spaces).
- A subclass of `Uint8Array`, such as Node's `Buffer`, counts as bytes. No test
  decides it.
- The empty `accountId` is accepted, and `keptDuplicates` in any order: tests decide
  both.

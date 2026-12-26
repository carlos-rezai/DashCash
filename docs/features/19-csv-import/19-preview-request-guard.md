---
status: open
---
# The preview's types and guard

## Parent PRD

`prd.md`

## What to build

What crosses the **Bridge** for an **Import preview**, and the guard main narrows
the request with (plan Phase 19; PRD Implementation Decisions "Contract"; design log
Q7, A10). The **Channel** joins in `25-preview-in-main.md`.

`packages/contract/src/channels/channels.ts` gains, exactly as design log Q7 gives
them:

- the types `ImportFile`, `ImportRequest` and `ImportPreview`, with every field of
  `ImportPreview`; `ColumnMapping` and `MonthTotals` come from the domain and are
  re-exported as types;
- the guard `isImportRequest(value: unknown): value is ImportRequest`:
  - `accountId` is a string;
  - `file` has a `name` that is a string and not empty, and a `content` that is a
    `Uint8Array`, an empty one included;
  - `mapping` is `null` or passes `isColumnMapping`;
  - `today` passes `isIsoDay`.

The file's comment that names the domain's guards is kept true.

**Read**: design log Q7; `isRuleDraft` and `isIsoDay` in `channels.ts`. Named parts
only, found by grep, since the file is over 1.000 lines long: in `channels.test.ts`,
which this ticket extends, `describe('isRuleDraft')` with its `RULE_FAILURES`, and
"exports the type RuleDraft and the guard isRuleDraft", the ones to follow.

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
- [ ] A valid request passes with a mapping, with `null` as the mapping, and with
      no bytes in the file.
- [ ] Refused: an `accountId` that is no string; an empty file name and one that is
      no string; bytes as an array of numbers and as a text; a file that is no
      object; a malformed mapping and none at all; a day that does not exist; each
      key missing; a non-object, `null` and an array.
- [ ] The package exports the types and the guard, checked as its neighbours are.
- [ ] Every new assertion was seen failing without its change.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `08-column-mapping.md`
- Blocked by `18-two-months.md`

## User stories addressed

- User stories 75, 76, 77, 78

## Notes

The build lists here what it left out or decided, and why.

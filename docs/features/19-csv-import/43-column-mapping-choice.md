---
status: done
---
# ColumnMappingCard, choosing a column

## Parent PRD

`prd.md`

## What to build

The user puts a field on another column, or on none (plan Phase 32, second half; PRD
Implementation Decisions "Renderer components"; design log Q11, Q29, I1).

In `apps/desktop/src/renderer/features/import/ColumnMappingCard/ColumnMappingCard.tsx`:

- A new prop `onMapping: (mapping: ColumnMapping) => void`: a choice reports the
  whole new mapping, the other four fields as they were, "(none)" as `null`.
- The card keeps no choice of its own: it shows the mapping it is given.
- A column without a name, an empty one or one of spaces, is not offered; the others
  keep their places.
- Two columns of one name are both offered and told apart by their place.

**Read**: `ColumnMappingCard.tsx` and `ColumnMappingCard.stories.tsx`, which this
ticket extends and follows; `chooseOption.ts` in
`apps/desktop/src/renderer/test-support/chooseOption/`, since a Select's option is
chosen by its element.

Touches no gate file and nothing under `.claude/`. The issue-loop's agents write
both the code and its tests (`CLAUDE.md`, Tests). **Stop and report**, without a
workaround, when a step seems to need a gate file, a change under `.claude/` or
styling the prototype lacks, when a failing test looks wrong, or when **Verify**
fails outside this ticket's files.

**RED checks.** Before the RED commit, the RED step runs these five on the RED
state, with `<files>` the files it wrote or changed:

- `node_modules/.bin/prettier --check <files>`
- `node_modules/.bin/eslint <files>`
- `npm run typecheck`
- `npm run lint:deps`
- `npm run test:stories`, the full story suite

The only findings allowed are those caused by a module, export, prop, field or
**Channel** this ticket is still to build: what typecheck cannot find, the
untyped values ESLint reports because of it, `not-to-unresolvable`, and in the
story suite this ticket's own new **Stories** and files that cannot load because
of such an import. Every other finding is fixed before the commit, and the RED
report lists the ones left.

## Acceptance criteria

- [x] A RED commit adds the **Stories** and fails on them; the RED checks pass.
- [x] **Stories**: each of the five fields put on another column, each reporting the
      whole mapping once; "(none)" chosen, `null` in that field; from "(none)" back to
      a column.
- [x] **Stories**: a nameless column not offered, a column behind it still reporting
      its own place; the second of two columns of one name chosen, with its own first
      value shown.
- [x] Ticket 42's **Stories** change only by the new prop.
- [x] Every prop has a **Story** that fails without it.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `42-column-mapping-table.md`

## User stories addressed

- User stories 34, 35, 77, 78

## Notes

The build lists here the prototype rules it left out because they change nothing
visible.

- None left out: this ticket adds no styling.

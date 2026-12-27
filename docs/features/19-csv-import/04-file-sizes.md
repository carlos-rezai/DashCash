---
status: done
---
# File sizes

## Parent PRD

`prd.md`

## What to build

The chosen file shows its size as "8,4 KB" (plan Phase 4; PRD Implementation
Decisions "Shared helpers and base styles"; design log Q26, Q35). First used by
`39-file-card-chosen-file.md`.

`apps/desktop/src/renderer/utils/formatFileSize/formatFileSize.ts`, with its test:
`formatFileSize(bytes: number): string`, KB of 1.024 bytes, always with one
decimal, in German notation, a normal space before "KB" as the prototype writes
it. Every size is in KB, also a large one. The barrel `utils/index.ts` exports it.

**Read**: `formatCount.ts` and, the one to follow, `formatCount.test.ts` in
`apps/desktop/src/renderer/utils/formatCount/`.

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
- [x] Tests: 8.602 bytes as "8,4 KB"; 0 as "0,0 KB"; 2.048 as "2,0 KB"; 1.000 KB
      and more with the full stop, "1.000,0 KB"; a size that rounds up, and one
      that would read differently with KB of 1.000 bytes.
- [x] The barrel exports it, checked as its neighbours check it.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

None, can start immediately.

## User stories addressed

- User stories 7, 77, 78

## Notes

The build lists here what it left out or decided, and why.

- The function has its own `Intl.NumberFormat` with exactly one fraction digit;
  `formatCount`'s formats whole numbers and is left as it is.
- The RED state failed only at the import, so the build saw each assertion fail
  against temporarily wrong code: an empty string, KB of 1.000 bytes, cutting off
  instead of rounding, no fixed decimal, and no barrel export.

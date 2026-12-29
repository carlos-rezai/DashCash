---
status: done
---
# DuplicateList, long texts without spaces

## Parent PRD

`prd.md`

## What to build

A merchant or a purpose without spaces wraps inside the card instead of pushing the
table beyond it. Decided by the human during the build, after the first review of ticket
48; it is built after ticket 55 and before ticket 56.

In `apps/desktop/src/renderer/features/import/DuplicateList/DuplicateList.styles.ts`,
the merchant and the purpose get `overflow-wrap: anywhere`, as the prototype gives the
long texts in the tables of `ImportedFiles.dc.html` and `BankProfiles.dc.html`. The
date, the amount and "Import anyway" stay on one line. The shared `styles/table` and the
Card do not change.

**Read**: `DuplicateList.tsx`, `DuplicateList.styles.ts` and
`DuplicateList.stories.tsx`, which this ticket extends: follow its `Narrow` and
`NarrowChoice`; `overflow-wrap` in `docs/design/prototype/ImportedFiles.dc.html` (grep
it).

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

The only findings allowed are this ticket's own new **Stories** failing in the story
suite. Every other finding is fixed before the commit, and the RED report lists the
ones left.

## Acceptance criteria

- [x] A RED commit adds the **Stories** and fails on them; the RED checks pass.
- [x] **Stories**, by position: a long merchant without spaces, and a long purpose
      without spaces, each wrap onto several lines, and the table ends inside the card's
      padding; the date, the amount and "Import anyway" stay on one line.
- [x] The **Stories** of tickets 46 to 50 are unchanged and green.
- [x] Every style rule added has a **Story** that fails without it; the
      **Accessibility check** passes.
- [x] Every new assertion was seen failing without its change, or guards what its
      **Story** measures and is listed in the Notes.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `47-duplicate-list-choice.md`

## User stories addressed

- User stories 26, 77, 78

## Notes

The build lists here the prototype rules it left out because they change nothing
visible.

Guards in `UnbrokenMerchant` and `UnbrokenPurpose`, which pass before and after the
rule: the date, the amount and "Import anyway" on one line. Each was seen failing: the
date without `DateCell`'s `white-space: nowrap`, the label without `ChoiceCell`'s, and
the amount without `Amount`'s own `white-space: nowrap` while its cell had
`overflow-wrap: anywhere`.

Prototype rule left out: the `min-width: 0` of `ImportedFiles.dc.html`, because `Texts`
is not a flex item.

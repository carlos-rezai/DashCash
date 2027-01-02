---
status: done
---
# TargetAccountCard, the chosen tile

## Parent PRD

`prd.md`

## What to build

The chosen tile is clearly marked and every tile answers the pointer, 1:1 with
`ImportWizard.dc.html` (plan Phase 28, second half; PRD user story 3; design log Q25,
I1).

In `apps/desktop/src/renderer/features/import/TargetAccountCard/`:

- Chosen: the ground accent 100, the border accent 400, the mark's border and its
  fill the accent (500), with the ring of the page's ground between them.
- Not chosen: as ticket 35 left it.
- Under the pointer a tile's ground is `theme.color.hover`, the chosen one's too, as
  the prototype's `style-hover` covers its own ground. Border and mark stay.

**Read**: `accountTiles` and `style-hover` in
`docs/design/prototype/ImportWizard.dc.html` (grep both);
`TargetAccountCard.stories.tsx`, which this ticket extends; `expectRestingColour.ts`
and `readHoveredStyle.ts` in `apps/desktop/src/renderer/test-support/`. Follow, named
parts only since the file is over 1.000 lines long, `AccountList.stories.tsx`'s
`TileHover` in `apps/desktop/src/renderer/features/accounts/AccountList/`.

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
- [x] **Stories**, at rest inside a `pointer-events: none` container: the chosen
      tile's ground, border and mark, and another's beside it.
- [x] **Story**: another account chosen moves the look to its tile and takes it from
      the first.
- [x] **Story**: the hover ground of a chosen and of another tile, read from the
      `:hover` rule.
- [x] Ticket 35's **Stories** change only where they read the chosen tile's look.
- [x] Every style rule has a **Story** that fails without it; the **Accessibility
      check** passes.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `35-target-account-tiles.md`

## User stories addressed

- User stories 3, 77, 78

## Notes

The build lists here the prototype rules it left out because they change nothing
visible.

None left out: the chosen tile's ground, border, mark border and mark fill, and
the hover ground, each show and each has a **Story** that fails without it.

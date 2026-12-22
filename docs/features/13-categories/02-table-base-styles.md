---
status: in-progress
---
# Table base styles

## Parent PRD

`prd.md`

## What to build

One place for the base styles of Industry's `.table`, 1:1 with `styles.css`
(the `.table` rules) and `dashcash-dark.css` (`.table th`) over it (plan
Phase 2; PRD Implementation Decisions "Shared helpers and base styles";
design log Q30).

`apps/desktop/src/renderer/styles/table/table.ts`, with
`table.stories.tsx` beside it (titled `Styles/table`), exports four styled
elements:

- `Table`: full width, collapsed borders, 14 px.
- `HeadCell`: 11 px, upper case, letter-spaced 0.08em, 60 % ink, padded with
  `--space-2`, a divider below, never wrapping.
- `BodyRow`: under the pointer tinted with the text colour at 4 %.
- `Cell`: padded with `--space-2`, the 8 % line below.

`HeadCell` and `Cell` take `$align`, `'left'` or `'right'`, left by default.

**Tokens**: the 4 % tint is the one new **Token**, `color.tableRowHover`,
beside `color.hover` (6 %). Every other value reuses an existing one:
`fontSize.md`, `fontSize.tableHead`, `font.tableHeadLetterSpacing`,
`color.textFaint`, `space.space2`, `size.hairline`, `color.divider`,
`color.cardBorder`.

The **Story** imports nothing from the **Layers** above tokens
(`renderer-shared-not-to-ladder`). YearTable keeps its own styles and is not
touched. No prototype rule sets `vertical-align`, so none is added.

Hover is read from the `:hover` rule (`readHoveredStyle`); resting colours
are read inside a `pointer-events: none` container, after checking that the
element does not match `:hover`. Alignment is checked by the position of the
text in its cell, never by a computed keyword.

Touches no gate file and nothing under `.claude/`; a step that seems to
need one stops and reports it. The issue-loop's agents write both the code
and its tests (`CLAUDE.md`, Tests).

**RED checks.** Before the RED commit, the RED step runs these four on the
RED state, with `<files>` the files it wrote or changed:

- `node_modules/.bin/prettier --check <files>`
- `node_modules/.bin/eslint <files>`
- `npm run typecheck`
- `npm run lint:deps`

The only findings allowed are those caused by a module or export this
ticket is still to build, or by a part one is still to gain (a parameter, a
prop, a field, a **Channel**; design log I3): the import or part typecheck
cannot find, the untyped values ESLint reports because of it, and
`not-to-unresolvable`. Every other finding is fixed before the commit, and
the RED report lists the ones left.

## Acceptance criteria

- [ ] A RED commit adds the **Story** and fails on it; the RED checks pass.
- [ ] **Stories**: the table's width, text size and collapsed borders; a
      header cell's size, case, spacing, colour, padding, divider and
      unbroken line in a narrow table; a cell's padding and line; left (the
      default) and right alignment of both by the position of the text; the
      body row's `:hover` rule at 4 %, and no tint on the header row.
- [ ] `color.tableRowHover` is the only new **Token**.
- [ ] The **Story** imports nothing from the **Layers** above tokens
      (`npm run lint:deps`); YearTable is unchanged.
- [ ] Every style rule has a **Story** that fails without it; the
      **Accessibility check** passes.
- [ ] `npm run verify` is green.

## Blocked by

None — can start immediately.

## User stories addressed

- User stories 9, 60, 65

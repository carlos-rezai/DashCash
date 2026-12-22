---
status: done
---
# ColourPicker

## Parent PRD

`prd.md`

## What to build

The **Colour picker**, 1:1 with the palette of `CategoryList.dc.html` (plan
Phase 14; PRD Implementation Decisions "Renderer components"; design log
Q23).

`apps/desktop/src/renderer/features/categories/ColourPicker/` with
`ColourPicker.tsx`, `ColourPicker.styles.ts` and `ColourPicker.stories.tsx`
(titled `Features/ColourPicker`).

Props: `value: CategoryColour`, `categories: Category[]`, `exceptId?:
string` (the category being edited, whose own colour stays free),
`onChange(colour: CategoryColour)`. An **owner** below is
`findColourOwner(categories, colour, exceptId)`.

- A grid of ten 30 px columns, 6 px apart, in `COLOURS_BY_HUE` order: four
  rows of ten. Each cell is a real button, 30 px high, with a 1 px border, no
  fill and no padding, holding a 16 px square of
  `theme.color.category[colour]` in its middle.
- `aria-pressed` is true for the value alone.
- Accessible name and title, the same text: "Used by Groceries" when the
  colour has an owner, also when it is the value; else "Colour 3", and for
  the value "Colour 3 (selected)".
- Border: the divider; accent-600 for the value; accent-400 under the
  pointer, unless the button is disabled.
- **Used** is a colour with an owner that is not the value. Its square is
  dimmed to 45 % (the square, not the button) and the button is crossed out
  from corner to corner, bottom left to top right: `linear-gradient(to top
  right, …)`, the text colour between 50 % − 0.75 px and 50 % + 0.75 px, at
  70 % opacity.
- A used colour is disabled, with the `not-allowed` cursor, until
  `areAllColoursTaken(categories, exceptId)`; then it stays dimmed and
  crossed out but can be picked, with the `pointer` cursor of every other
  button.
- A press on an enabled button calls `onChange` with its number.

Every value is a **Theme** token: an existing one that fits is reused (the 45
% is `color.opacity.disabled`); a new one holds exactly the prototype's value
and follows the per-component naming of `space.accountCardLabelGap`.

The **Stories** pass `SAMPLE_CATEGORIES` and `ALL_COLOURS_TAKEN` as props; no
provider and no **Fake bridge** is needed. Hover is read from the `:hover`
rule (`readHoveredStyle`), focus driven with `userEvent.tab()`, resting
colours read inside a `pointer-events: none` container after checking that
the element does not match `:hover`.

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

- [x] A RED commit adds the **Stories** and fails on them; the RED checks
      pass.
- [x] **Stories**: no category, 40 free colours in four rows of ten in hue
      order; the 17 samples with 17 dimmed, crossed out, disabled and named
      by owner; the value's border, name and `aria-pressed`; `exceptId` with
      the category's own colour free; `ALL_COLOURS_TAKEN` with every colour
      pickable and still crossed out, the value apart.
- [x] A press on a free colour reports `onChange` with its number once; a
      press on a disabled one reports nothing; a used one reports its number
      once all are taken.
- [x] The `:hover` border of a free, a selected and a disabled colour; the
      focus ring reached with `userEvent.tab()`, disabled colours skipped; a
      pick by keyboard.
- [x] The **Accessibility check** passes.
- [x] Every value comes from the **Theme**; every prop and style rule has a
      **Story** that fails without it, and a prototype rule that changes
      nothing visible is left out and listed in this ticket's Notes.
- [x] `npm run verify` is green.

## Notes

Prototype rules left out, since they change nothing visible:

- `pointer-events: none` on the cross: a press on it reaches its button
  either way, and a disabled button reports nothing either way.
- `width: 30px` on a button: its 30 px grid column already gives it.

The `not-allowed` cursor of a disabled colour comes from **GlobalStyle**'s
`button:disabled` rule, so the picker adds none of its own.

## Blocked by

- Blocked by `08-fake-categories.md`
- Blocked by `12-colour-choice.md`

## User stories addressed

- User stories 29, 30, 31, 32, 33, 34, 36, 40, 65

---
status: in-progress
---
# CategoryFormModal, rename form

## Parent PRD

`prd.md`

## What to build

CategoryFormModal for a stored **Category**, the form and its states, 1:1
with the first Modal of `CategoryList.dc.html` opened by *Rename* (plan Phase
18, the form half; PRD Implementation Decisions "Renderer components"; design
log Q22, Q24, I1). Saving follows in `20-rename-save.md`.

- CategoryFormModal gains `categoryId?: string`; absent or `''` it creates,
  as before (`hasText`).
- With an id: titled "Rename category", filled with that category's name and
  colour, without Kind; the primary reads *Save* (`check`), disabled while
  the trimmed name is empty.
- The category is left out of the colour choice: `exceptId` goes to
  ColourPicker, `areAllColoursTaken` and the owner in the hint. So its own
  colour stays free, also after another was picked.
- Each opening, and each change of `categoryId`, starts from the category's
  stored values.
- An id that names no category renders nothing.
- Until `20-rename-save.md`, pressing *Save* sends nothing, and never
  `categories:create`.

The **Stories** extend `CategoryFormModal.stories.tsx` as before.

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

- [ ] A RED commit adds the **Stories** and fails on them; the RED checks
      pass.
- [ ] **Stories**: the title and the filled form without Kind; the category's
      own colour pickable again after another was picked; over
      `ALL_COLOURS_TAKEN` the crossed-out hint, since its own colour is free;
      *Save* disabled for an empty name; an empty `categoryId` showing the
      create form; an unknown id rendering nothing.
- [ ] **Stories**: a second opening, and another `categoryId`, filled afresh;
      a press on *Save* recording no `categories:create`.
- [ ] The **Accessibility check** passes.
- [ ] Every value comes from the **Theme**; every prop and style rule has a
      **Story** that fails without it.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `16-create-save.md`

## User stories addressed

- User stories 34, 41, 42, 44, 65

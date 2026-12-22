---
status: in-progress
---
# CategoryFormModal, create form

## Parent PRD

`prd.md`

## What to build

CategoryFormModal for a new **Category**, the form and its states, 1:1 with
the first Modal of `CategoryList.dc.html` (plan Phase 15, the form half; PRD
Implementation Decisions "Renderer components"; design log Q22, Q24, I1).
Saving follows in `16-create-save.md`.

`apps/desktop/src/renderer/features/categories/CategoryFormModal/` with
`CategoryFormModal.tsx`, `CategoryFormModal.styles.ts` and
`CategoryFormModal.stories.tsx` (titled `Features/CategoryFormModal`).

- Props: `open`, `onClose`. `categoryId?` joins them in
  `19-rename-form.md`.
- A Modal of the default width titled "New category", without a subtitle:
  - FormField "Name": Input, empty, no placeholder.
  - FormField "Colour": ColourPicker over the provider's categories, with
    `pickNewColour(categories)` preselected. Its hint is "Crossed-out colours
    are taken; deleting a category frees its colour."; once
    `areAllColoursTaken` it is "All 40 colours are in use. Sharing with
    Gifts.", naming the owner of the value, so it follows the pick.
  - FormField "Kind": Segmented, default size, the three
    `CATEGORY_KIND_LABELS` in `CATEGORY_KINDS` order, "Variable" preselected.
  - The actions on the right, `--space-2` apart: *Cancel* (secondary) and
    *Create* (primary, `check`), disabled while the trimmed name is empty.
- *Cancel*, the Modal's close button, Esc and a click on the backdrop call
  `onClose`.
- Each opening starts afresh: name `''`, `pickNewColour`, `variable`.
- Until `16-create-save.md`, pressing *Create* sends nothing.
- A name for the Kind radio group is added only if the **Accessibility
  check** asks for one.

Every value is a **Theme** token: an existing one that fits is reused; a new
one holds exactly the prototype's value.

Every **Story** installs its data with `installFakeCategories`, renders
inside a `CategoriesProvider` composed in this story file, and opens the
modal once the categories are ready, as the app does.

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
- [ ] **Stories**: closed renders nothing; the defaults (title, empty name
      without a placeholder, colour 18 over the samples, "Variable", the
      crossed-out hint); each kind and another colour picked;
      `ALL_COLOURS_TAKEN` preselecting colour 9 with "Sharing with Gifts.",
      then the hint following the picked colour.
- [ ] **Stories**: *Create* disabled for "" and for spaces, enabled for a
      name; *Cancel*, the close button, Esc and the backdrop each calling
      `onClose` and recording no `categories:create`; a second opening
      afresh.
- [ ] The **Accessibility check** passes.
- [ ] Every value comes from the **Theme**; every prop and style rule has a
      **Story** that fails without it, and a prototype rule that changes
      nothing visible is left out and listed in this ticket's Notes.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `09-categories-provider.md`
- Blocked by `14-colour-picker.md`

## User stories addressed

- User stories 20, 21, 22, 23, 27, 28, 35, 37, 38, 65

## Notes

- Left out: the prototype's third hint, "All 40 colours are in use." without
  an owner. When all are taken the value always has an owner, so it cannot
  occur (design log Q24).

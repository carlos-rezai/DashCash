---
status: in-progress
---
# CategoryMergeModal, the dialog

## Parent PRD

`prd.md`

## What to build

CategoryMergeModal, the dialog and its states, 1:1 with the second Modal of
`CategoryList.dc.html` (plan Phase 21, the dialog half; PRD Implementation
Decisions "Renderer components"; design log Q21, Q25, A1, I1). The merge
itself follows in `24-merge-save.md`.

`apps/desktop/src/renderer/features/categories/CategoryMergeModal/` with
`CategoryMergeModal.tsx`, `CategoryMergeModal.styles.ts` and
`CategoryMergeModal.stories.tsx` (titled `Features/CategoryMergeModal`).

- Props: `open`, `categoryId: string`, `onClose`.
- A Modal of the default width titled "Delete “Groceries”" (curly quotes),
  subtitle "Nothing becomes uncategorised silently.":
  - The muted 14 px text "Its 214 transactions and 2 rules move to the
    replacement category.", both counts through `describeCount` ("1
    transaction", "1 rule").
  - FormField "Replacement category": a Select with `showSwatch`, the
    placeholder "Pick a replacement" and every other category in list order,
    whatever its kind, each option with
    `theme.color.category[colour]`; none picked at first.
  - The actions on the right, `--space-2` apart: *Cancel* (secondary) and
    *Delete and merge* (danger, `merge`), disabled until a replacement is
    picked, and again once the placeholder is picked.
- *Cancel*, the Modal's close button, Esc and a click on the backdrop call
  `onClose`.
- Each opening starts with none picked.
- An id that names no category renders nothing.
- Until `24-merge-save.md`, pressing *Delete and merge* sends nothing.

Every value is a **Theme** token: an existing one that fits is reused; a new
one holds exactly the prototype's value.

Every **Story** installs its data with `installFakeCategories`, renders
inside a `CategoriesProvider` composed in this story file, and opens the
dialog once the categories are ready, as the app does.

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
- [x] **Stories**: closed renders nothing; the title, subtitle and text for
      Groceries; the text with 1 transaction and 1 rule, and with 0 and 0;
      the options without the category itself, Cash and every kind among
      them; the picked one's swatch; an unknown id rendering nothing.
- [x] **Stories**: *Delete and merge* disabled until a replacement is picked,
      and again once the placeholder is picked; *Cancel*, the close button,
      Esc and the backdrop each calling `onClose` and recording no
      `categories:merge`; a second opening with none picked.
- [x] The **Accessibility check** passes.
- [x] Every value comes from the **Theme**; every prop and style rule has a
      **Story** that fails without it, and a prototype rule that changes
      nothing visible is left out and listed in this ticket's Notes.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `04-counts.md`
- Blocked by `09-categories-provider.md`

## User stories addressed

- User stories 16, 46, 47, 48, 49, 50, 53, 65

## Notes

- The text's 14 px font size changes nothing visible, since the Modal's
  content is already 14 px, so no **Story** fails without it. It stays
  because this ticket names it.
- No prototype rule is left out.

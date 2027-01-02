---
status: done
---
# The done card navigates

## Parent PRD

`prd.md`

## What to build

From the done card the user goes on to the dashboard or to the uncategorised rows
(plan Phase 54, second part, and the `onNavigate` of Phase 39; PRD Implementation
Decisions "Renderer components"; design log Q24, Q31, Q33, I1, I2).

- `ImportWizard` in `apps/desktop/src/renderer/features/import/ImportWizard/` takes
  `onNavigate: (page: PageId) => void`, its one prop (SPEC §3). *Go to dashboard*
  reports `'dashboard'`, *Review uncategorised* `'uncategorised'`.
- `ImportPage` in `apps/desktop/src/renderer/pages/ImportPage/` takes the same prop
  and passes it on.
- The App in `apps/desktop/src/renderer/App/App/App.tsx` gives the Import **Page** its
  own navigation, the one the sidebar uses, so the last **Page** is remembered too.
  The other pages stay as they are.

The Uncategorised **Page** is empty until 22. The **Story** that checks that
ImportPage takes no props goes, since it now has one.

**Read**: `ImportWizard.tsx`, `ImportPage.tsx` and `App.tsx`;
`ImportWizard.stories.tsx` and `ImportPage.stories.tsx`, which this ticket extends:
follow the done card's **Stories** (ticket 74); `PageId` where the App and the sidebar
take it from. Named parts only, since the file is over 1.000 lines long:
`App.stories.tsx`'s `navigateTo`, `expectShows` and the **Stories** ticket 56 added.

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
of such an import. A **Story** these criteria change counts as new. Every other
finding is fixed before the commit, and the RED report lists the ones left.

## Acceptance criteria

- [x] A RED commit adds and changes the **Stories** and fails on them; the RED checks
      pass.
- [x] ImportWizard **Stories**: each of the two buttons reports its **Page** once.
- [x] ImportPage **Story**: a **Page** reported by the wizard reaches the page's own
      `onNavigate`.
- [x] App **Story**: import a file, press *Go to dashboard*: the Dashboard shows and
      is the current entry of the sidebar.
- [x] The other **Stories** of the wizard, the page and the App change only by the new
      prop.
- [x] Every prop has a **Story** that fails without it.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify:full` is green.

## Blocked by

- Blocked by `74-wizard-done-card.md`

## User stories addressed

- User stories 54, 77, 78

## Notes

The build lists here the prototype rules it left out because they change nothing
visible.

- None: the ticket adds no styling.

The RED step replaced the "no props" pins of `ImportPage` and `ImportWizard` with
exact pins on `onNavigate`.

The review added a second pin on the prop names to both Story files: with an optional
prop added to `ImportWizard` and to `ImportPage`, `npm run typecheck` failed at each
`ONLY_THE_LISTED_PROPS` and at no other line.

The issue-loop's agents wrote both the code and its tests.

`83-hide-the-way-to-uncategorised.md` removed the report of `'uncategorised'` until 22.

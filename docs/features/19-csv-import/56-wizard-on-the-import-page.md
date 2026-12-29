---
status: done
---
# The wizard on the Import page

## Parent PRD

`prd.md`

## What to build

The running app reads a bank's file and shows what an **Import** would do (plan Phase
39; PRD Implementation Decisions "Renderer components"; design log Q33, I2).

- `apps/desktop/src/renderer/pages/ImportPage/ImportPage.tsx` shows ImportWizard,
  imported from `features/import/index.ts`, under its title and subtitle, which stay.
  The prototype's ImportedFiles below it is 23's.
- ImportPage still takes no props, and `App.tsx` does not change: `onNavigate` comes
  with the first button that navigates, in `75-done-card-navigation.md`.
- The wizard's state lives in the wizard, so it ends when the user leaves the page.
  `useImportPreview.ts` in `features/import/useImportPreview/` then drops a request
  still on its way, as `removeFile` does: its failure shows no error on another page.
- The App's **Stories** compare the page with a second, hidden copy of it, ids
  included (`holdsInRow`). Nothing in the wizard may therefore carry a generated id.

**Read**: `ImportPage.dc.html` in `docs/design/prototype/`; `ImportPage.stories.tsx`,
which this ticket extends; `AccountsPage.stories.tsx` in
`apps/desktop/src/renderer/pages/AccountsPage/`, the one to follow for a page with
stored data. Named parts only, since the file is over 1.000 lines long:
`App.stories.tsx`'s `answerSamplesAnd`, `navigateTo`, `expectShows`,
`NavigateToImport` and `AccountsPageShowsCards` in
`apps/desktop/src/renderer/App/App/`.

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

- [x] A RED commit adds the **Stories** and fails on them; the RED checks pass.
- [x] ImportPage **Story**: the title, the subtitle and, below them, the wizard with
      the sample accounts; still no props.
- [x] App **Stories**: the Import **Page** with the wizard and the sample accounts in
      order, and still one `accounts:list`; a chosen file gone after leaving the page
      and coming back.
- [x] **Story**, left open by ticket 34: the page left while a preview is pending, which
      then fails: no error on the page shown.
- [x] `NavigateToImport` and every other App **Story** are unchanged and green.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify:full` is green.

## Blocked by

- Blocked by `55-wizard-duplicates.md`
- Blocked by `80-duplicate-list-long-texts.md`

## User stories addressed

- User stories 1, 4, 25, 77, 78

## Notes

The build lists here the prototype rules it left out because they change nothing
visible.

None left out: `ImportPage.dc.html` puts no rule of its own around the wizard.

Added by the review: the App **Story** `ImportAnswersNullAfterLeaving`, the page left while a preview is pending, which then answers `null`: no error shown.

---
status: in-progress
---
# Last import on the AccountCard

## Parent PRD

`prd.md`

## What to build

The card's row says how old an account's figures are, 1:1 with `AccountCard.dc.html`
(plan Phase 57; PRD Implementation Decisions "Last import"; design log Q32, I3).

In `apps/desktop/src/renderer/features/accounts/AccountCard/`:

- With a `lastImport` the Last import row reads `describeImportAge` of it in the text
  colour, with **Today** from `useToday()` through `formatIsoDay`.
- Without one it reads "No import yet" and keeps the look it has now, accent 600.
- The comments that say no account has **Imported history** are made true again.
- store.js's stale colour and its limits stay in 28.

**Read**: the Last import row in `docs/design/prototype/AccountCard.dc.html` (grep
`Last import`); `AccountCard.tsx` and `AccountCard.styles.ts`; `useToday.ts` in
`apps/desktop/src/renderer/hooks/useToday/`; `fakeAccounts.ts` in
`apps/desktop/src/renderer/test-support/`; `AccountCard.stories.tsx`, which this
ticket extends: follow its `Positive`.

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

- [ ] A RED commit adds the **Stories** and fails on them; the RED checks pass.
- [ ] **Stories**: today, yesterday and 3 days ago, each in the text colour, by
      **Today** of the provider.
- [ ] The existing **Stories** of AccountCard, AccountList, AccountsPage and the App,
      which show "No import yet" in accent 600, are unchanged and green, but for a
      `TodayProvider` where one of them has none.
- [ ] Every style rule has a **Story** that fails without it; the **Accessibility
      check** passes.
- [ ] Every new assertion was seen failing without its change.
- [ ] `npm run verify:full` is green.

## Blocked by

- Blocked by `77-import-age.md`
- Blocked by `78-last-import-of-an-account.md`

## User stories addressed

- User stories 69, 77, 78

## Notes

The build lists here the prototype rules it left out because they change nothing
visible.

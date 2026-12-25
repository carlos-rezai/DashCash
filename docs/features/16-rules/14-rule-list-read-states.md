---
status: in-progress
---
# RuleList, loading and failed

## Parent PRD

`prd.md`

## What to build

RuleList needs both lists, the rules and the categories (plan Phase 12; PRD
Implementation Decisions "Renderer components"; design log Q25, P4).

In `apps/desktop/src/renderer/features/categories/RuleList/RuleList.tsx`:

- when either read has failed, it shows only the inline error Snackbar "Couldn't
  load your rules", without the card;
- else, while either is loading, nothing;
- else the card.

**Read**: `RuleList.stories.tsx`, which this ticket extends. Follow, named parts
only since the file is over 1.000 lines long, `CategoryList.stories.tsx`'s
`Loading` and `FailedRead`.

Touches no gate file and nothing under `.claude/`; a step that seems to need
one stops and reports it. The issue-loop's agents write both the code and its
tests (`CLAUDE.md`, Tests).

**RED checks.** Before the RED commit, the RED step runs these four on the RED
state, with `<files>` the files it wrote or changed:

- `node_modules/.bin/prettier --check <files>`
- `node_modules/.bin/eslint <files>`
- `npm run typecheck`
- `npm run lint:deps`

The only findings allowed are those caused by a module, export, prop, field or
**Channel** this ticket is still to build: the import or part typecheck cannot
find, the untyped values ESLint reports because of it, and
`not-to-unresolvable`. Every other finding is fixed before the commit, and the
RED report lists the ones left.

## Acceptance criteria

- [ ] A RED commit adds the **Stories** and fails on them; the RED checks pass.
- [ ] **Stories**: nothing while the rules load and the categories are ready, and
      nothing the other way round; the Snackbar alone when the rules fail, when
      the categories fail, and when one fails while the other still loads.
- [ ] The **Story** in which only the rules fail renders CategoryList beside it,
      and that shows its table.
- [ ] The earlier **Stories** of RuleList are unchanged and green.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `13-rule-list-buttons.md`

## User stories addressed

- User stories 12, 13, 14, 69, 70

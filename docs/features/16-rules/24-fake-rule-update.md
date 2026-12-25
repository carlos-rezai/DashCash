---
status: in-progress
---
# The fake answers a rule's update

## Parent PRD

`prd.md`

## What to build

The categories' story helper answers `rules:update` as main does (plan Phase 20;
PRD Implementation Decisions "Renderer data"; design log Q35, A3, P2).

`installFakeCategories` in
`apps/desktop/src/renderer/test-support/fakeCategories/fakeCategories.ts`:

- `rules:update` replaces the rule's match, pattern, field and category in its
  place; its hits and `builtIn` stay;
- when the category changes, the old one's `ruleCount` goes down by one and the
  new one's up by one;
- an id that names no rule, and a category that does not exist, reject and
  change nothing.

**Read**: `fakeCategories.ts`; `fakeCategories.stories.tsx`, which this ticket
extends: `UpdatesACategoryInItsPlace` and `RefusesAnUpdateOfAnUnknownId` are the
ones to follow, with ticket 09's **Stories** of the rules.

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

- [ ] A RED commit adds the helper's **Stories** and fails on them; the RED checks
      pass.
- [ ] **Stories**: the next `rules:list` with the four values in the rule's place,
      its hits and `builtIn` kept, the other rules and the passed ones unchanged;
      the two counts in the next `categories:list` after a change of category; no
      count changed without one; the two rejections, each changing nothing.
- [ ] The helper's existing **Stories** are unchanged and green.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `09-fake-rules.md`
- Blocked by `23-update-a-rule-in-main.md`

## User stories addressed

- User stories 46 (the helper), 69, 70

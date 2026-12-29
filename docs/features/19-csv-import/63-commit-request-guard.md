---
status: in-progress
---
# The commit's type and guard

## Parent PRD

`prd.md`

## What to build

What the page sends to store an **Import**, and the guard main narrows it with (plan
Phase 46; PRD Implementation Decisions "Contract"; design log Q7, Q8, A10). It carries
the kept **Duplicates** too: correction C6 (design log, "Corrections by the human", and
E7), which wins over the PRD and the plan. The **Channel** joins in
`65-commit-channel.md`.

`packages/contract/src/channels/channels.ts` gains:

- the type `ImportCommit`, an `ImportRequest` whose `mapping` is a `ColumnMapping`
  and never `null`;
- the guard `isImportCommit(value: unknown): value is ImportCommit`: everything
  `isImportRequest` asks, and a mapping that is not `null`. It uses that guard and
  repeats none of its checks.

**Read**: `ImportRequest` and `isImportRequest` in `channels.ts`; design log Q8. Named
parts only, found by grep, since the file is over 1.000 lines long: in
`channels.test.ts`, which this ticket extends, `describe('isImportRequest')` and the
test of its export (ticket 22), the ones to follow.

Touches no gate file and nothing under `.claude/`. The issue-loop's agents write
both the code and its tests (`CLAUDE.md`, Tests). **Stop and report**, without a
workaround, when a step seems to need a gate file or a change under `.claude/`,
when a failing test looks wrong, or when **Verify** fails outside this ticket's
files.

**RED checks.** Before the RED commit, the RED step runs these five on the RED
state, with `<files>` the files it wrote or changed:

- `node_modules/.bin/prettier --check <files>`
- `node_modules/.bin/eslint <files>`
- `npm run typecheck`
- `npm run lint:deps`
- `npm run test:stories`, the full story suite

The only findings allowed are those caused by a module, export, prop, field or
**Channel** this ticket is still to build: what typecheck cannot find, the
untyped values ESLint reports because of it, and `not-to-unresolvable`. This
ticket has no **Story**, so in the story suite nothing may fail. Every other
finding is fixed before the commit, and the RED report lists the ones left.

## Acceptance criteria

- [ ] A RED commit adds the unit tests and fails on them; the RED checks pass.
- [ ] A valid commit passes; the same with `null` as its mapping is refused.
- [ ] Refused: each failure ticket 22 lists for the preview's request, those of
      `keptDuplicates` included.
- [ ] The package exports the type and the guard, checked as its neighbours are.
- [ ] Every new assertion was seen failing without its change.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `22-preview-request-guard.md`

## User stories addressed

- User stories 51, 77, 78

## Notes

The build lists here what it left out or decided, and why.

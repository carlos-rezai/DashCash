---
status: in-progress
---
# Fake bridge options

## Parent PRD

`prd.md`

## What to build

The **Fake bridge** can keep a **Channel** pending or make it fail by
option, so every feature's **Stories** can show both (plan Phase 1; PRD
Implementation Decisions "Shared helpers and base styles"; design log Q31).

- `apps/desktop/src/renderer/test-support/fakeBridge/fakeBridge.ts`:
  `installFakeBridge(handlers, options?)`, with `options.pending` and
  `options.failing`, lists of **Channels** whose request never settles or
  rejects. Both win over a handler for the same **Channel**. Every such
  request is still recorded in `requests`.
- `test-support/fakeAccounts/fakeAccounts.ts`: `installFakeAccounts` passes
  its own `pending` and `failing` on and drops the two loops that build
  them. It is unchanged for its callers.

The **Stories** extend `fakeBridge.stories.tsx`. A **Channel** without a
handler already rejects, so each pending and failing **Story** gives its
**Channel** a handler that would answer; only then does it fail for the
right reason.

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
- [ ] `fakeBridge` **Stories**: a pending **Channel** that does not settle
      although it has a handler; a failing one that rejects although it has
      a handler; both recorded in the requests; the other **Channels**
      answered as before.
- [ ] `fakeAccounts` holds no pending or failing logic of its own, and every
      accounts and App **Story** passes unchanged.
- [ ] `npm run verify` is green.

## Blocked by

None — can start immediately.

## User stories addressed

- User stories 62, 65

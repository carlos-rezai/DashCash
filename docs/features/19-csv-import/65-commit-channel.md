---
status: done
---
# The commit's channel

## Parent PRD

`prd.md`

## What to build

The page can store an **Import** (plan Phase 47, second half; PRD Implementation
Decisions "Contract" and "Main process"; design log Q7, Q8, I1). No page calls it
before `72-wizard-stores-the-import.md`, when tickets 66 and 67 have made it whole.

- `packages/contract/src/channels/channels.ts`: `ChannelMap` and the runtime
  **Channel** list gain `'import:commit': { request: ImportCommit; response: undefined }`,
  after `import:preview`.
- `apps/desktop/src/main/startApp/startApp.ts` registers the handler, which calls
  `commitImport`; its comment names the **Channel**.

Existing tests pin what this ticket extends; the RED step updates them, since the
builder never edits a test: the **Channel** list test of `channels.test.ts`, the test
of the registered handlers in order in `startApp.test.ts`, and `OTHER_HANDLERS` of
`apps/desktop/src/main/ipc/registerIpcHandlers/registerIpcHandlers.test.ts`.

**Read**: `commitImport.ts`, its signature; `importRows.ts` in
`apps/desktop/src/main/db/test-support/`. Named parts only, found by grep, since both
files are over 1.000 lines long: in `channels.test.ts` `describe('CHANNELS')` and the
test that types `rules:create`; in `startApp.test.ts` "registers one IPC handler per
Channel", ticket 28's tests of `import:preview`, and `describe('rules:create')`, the
one to follow.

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

- [x] A RED commit adds the unit tests and fails on them; the RED checks pass.
- [x] The **Channel** list holds `import:commit`, typed as above.
- [x] `startApp` stores an import in the **Database** it opened, through no other
      connection, and answers with nothing.
- [x] A refused request rejects and leaves the **Database** as it was.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `64-commit-stores-the-rows.md`

## User stories addressed

- User stories 51, 70, 77, 78

## Notes

The build lists here what it left out or decided, and why.

On the RED state the two `import:commit` tests of `startApp.test.ts` stopped at
their first `resolves`. After GREEN, each assertion was seen failing through a
temporary change to the implementation, restored afterwards:

| Temporary change | Assertion that failed |
| --- | --- |
| The handler answers `null` | `resolves.toBeUndefined()`, in both tests |
| The handler stores nothing | the stored `imports` rows; `before.transactions` holds two |
| `commitImport` leaves out the first New row | the stored `transactions` rows |
| The handler commits through a second connection | `watch.connections()` holds one |
| The handler swallows the refusal | `rejects.toThrow('a row is unreadable')` |
| `commitImport` refuses only after committing the rows | the tables equal `before` |

No mutation run: `stryker.config.js` covers none of the changed files. No
`verify:full`: no page calls the **Channel** yet, so no user flow changes.

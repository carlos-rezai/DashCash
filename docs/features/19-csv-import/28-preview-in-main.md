---
status: done
---
# Preview in main

## Parent PRD

`prd.md`

## What to build

The page can ask what an **Import** would do (plan Phase 24; PRD Implementation
Decisions "Contract" and "Main process"; design log Q7, Q10). Every value it gets is
a real one: the plan is whole since ticket 27. It answers with the **Pending rows** left
out and every suspected **Duplicate**: corrections C3 and C6 (design log, "Corrections
by the human", E5 and E7), which win over the PRD and the plan.

- `packages/contract/src/channels/channels.ts`: `ChannelMap` and the runtime
  **Channel** list gain `'import:preview': { request: ImportRequest; response:
  ImportPreview | null }`, after `rules:delete`.
- `apps/desktop/src/main/db/previewImport/previewImport.ts`, with its test against
  in-memory `node:sqlite`: `previewImport(db, request: unknown): ImportPreview |
  null`. It throws unless the request passes `isImportRequest`; otherwise it plans
  the import and answers with exactly the fields of `ImportPreview`, `null` for
  content that is no CSV. `profileName` is the profile's name or `null`, `newCount`
  the number of **New rows**, `duplicates` the plan's with place, day, cents, merchant
  and purpose and no other field; all other rows stay in main. It writes nothing.
- `apps/desktop/src/main/startApp/startApp.ts` registers the handler; its comment
  names the **Channel**.

Existing tests pin what this ticket extends; the RED step updates them, since the
builder never edits a test: the **Channel** list test of `channels.test.ts`, the test
of the registered handlers in order in `startApp.test.ts`, and `OTHER_HANDLERS` of
`apps/desktop/src/main/ipc/registerIpcHandlers/registerIpcHandlers.test.ts`.

**Read**: `planImport.ts`, its type only, and one file text of `planImport.test.ts`;
`listRules.ts`; follow `listRules.test.ts`. Named parts only, found by grep, since
both files are over 1.000 lines long: in `channels.test.ts` `describe('CHANNELS')`
and "types rules:list"; in `startApp.test.ts` "registers one IPC handler per Channel"
and `describe('rules:list')`.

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
- [x] The **Channel** list holds `import:preview`, typed as above.
- [x] `previewImport`: the whole answer for one invented file on an account with
      stored **Transactions** and a **Bank profile**, equal field by field and with no
      other key; the same with one **Duplicate** kept; a Sparkasse file with its
      `pendingCount`; `profileName` `null` for a **New bank format**; `null` for no CSV;
      a refused request, an unknown account and a kept place that names no
      **Duplicate** each throw.
- [x] After each of these every table holds what it held.
- [x] `startApp` answers `import:preview` from the **Database** it opened, through no
      other connection, and rejects a refused request.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `27-months-in-the-plan.md`

## User stories addressed

- User stories 75, 77, 78

## Notes

The build lists here what it left out or decided, and why.

- A refused request throws a `TypeError`, "Refused an Import preview: a malformed
  request". The tests decide that it throws, not the error's type or message.
- Only the answer and each **Duplicate** are built field by field. `mapping`,
  `period`, `balanceCheck`, `months` and the lists are the plan's own values. The
  **Column mapping** is the request's or the **Bank profile**'s object as it came:
  `isColumnMapping` accepts further keys, so those would cross too. No test
  decides this.
- No renderer file needed a change for the new **Channel**.

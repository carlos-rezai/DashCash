---
status: done
---
# Writing the User settings in main

## Parent PRD

`prd.md`

## What to build

The page can store **User settings** through a **Channel**, and main
refuses anything malformed (plan Phase 19, the write half; PRD "User
settings in main", Implementation Decisions "Contract" and "User settings
in main"; design log Q36, Q37, A3, A4, I2).

- **Contract** (`packages/contract/src/channels/`, with its test):
  `isUserSettings(value)`, an object whose keys are only `route` and
  `sidebarCompact`, each absent, `undefined` or passing its guard
  (`isRoute`, a boolean); `ChannelMap` gains `'settings:write': { request:
  UserSettings; response: undefined }`, and the runtime list of
  **Channels** gains it.
- `main/db/writeUserSettings/writeUserSettings.ts` (with its test against
  an in-memory `node:sqlite` database): `writeUserSettings(db, request:
  unknown): void` throws, writing nothing, unless
  `isUserSettings(request)`; otherwise it upserts each present key with
  its value as JSON, in one transaction. A key holding `undefined` is
  absent and writes nothing; no **User setting** can be cleared (A3).
- `main/startApp/`: registers `'settings:write': (request) =>
  writeUserSettings(database, request)` beside the other handlers; a
  refused request rejects the page's promise.

Touches no gate file. The issue-loop's agents write both the code and its
tests (`CLAUDE.md`, Tests).

## Acceptance criteria

- [x] A RED commit adds the unit tests and fails on them.
- [x] Guard tests: `isUserSettings` with each key absent, `undefined`,
      valid and invalid, an unknown key refused, a non-object refused. The
      **Channel** list holds `app:info`, `settings:read` and
      `settings:write`.
- [x] `writeUserSettings` against in-memory `node:sqlite`: a refused
      request throws and writes nothing; only the given keys change; a key
      holding `undefined` writes nothing; a failure part-way leaves the
      table unchanged (one transaction); what it writes, `readUserSettings`
      reads back.
- [x] `startApp` with the fake Electron registers the `settings:write`
      handler on the opened **Database**.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `20-settings-read.md`

## User stories addressed

- User stories 56 (the write **Channel** and its guard), 57, 59, 68

## Notes

- If SQLite rolls a failed write back itself, the `ROLLBACK` in
  `writeUserSettings.ts` throws and hides the original error; check
  `db.isTransaction` first. For the refactor.

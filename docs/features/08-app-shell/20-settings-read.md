---
status: done
---
# Reading the User settings in main

## Parent PRD

`prd.md`

## What to build

The **User settings** have a table in the **Database** and a **Channel**
the page reads them through (plan Phase 19, the read half; PRD "User
settings in main", Implementation Decisions "Contract" and "User settings
in main"; design log Q34–Q37, A3, A4, I2).

- **Contract** (`packages/contract/src/channels/`, with its test):
  `UserSettings = { route?: Route; sidebarCompact?: boolean }`; the guards
  `isPageId(value)` (one of `PAGE_IDS`) and `isRoute(value)` (an object
  with exactly the keys `page`, a **Page id**, and `accountId`, any string,
  `''` included); `ChannelMap` gains `'settings:read': { request:
  undefined; response: UserSettings }`, and the runtime list of
  **Channels** gains it.
- `main/db/migrations/`: `MIGRATIONS` gains version 1, `create the
  settings table`: `settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)`,
  one row per **User setting**, keyed by the `UserSettings` field name, its
  value JSON. Values are checked in code, never in SQLite.
- `main/db/readUserSettings/readUserSettings.ts` (with its test against an
  in-memory `node:sqlite` database): `readUserSettings(db): UserSettings`
  reads every row; a row enters the result when its key is `route` and its
  value parses as JSON and passes `isRoute`, or its key is
  `sidebarCompact` and its value parses as JSON to a boolean; every other
  row (unknown key, no JSON, failing its guard) is left out, as if unset.
- `main/startApp/`: `startApp` keeps the **Database** it opened and
  registers `'settings:read': () => readUserSettings(database)` beside
  `app:info`. A handler that throws rejects the page's promise, as today.

Touches no gate file. The issue-loop's agents write both the code and its
tests (`CLAUDE.md`, Tests).

## Acceptance criteria

- [x] A RED commit adds the unit tests and fails on them.
- [x] Guard tests: `isPageId` for each **Page id** and for other values;
      `isRoute` with exactly `page` and `accountId` (`''` accepted), an
      extra key, a missing key, a wrong **Page id** and a non-string
      `accountId` refused. The **Channel** list holds `app:info` and
      `settings:read`.
- [x] **Migration** tests: a new database has the settings table at
      version 1; an existing version-0 database migrates to it.
- [x] `readUserSettings` against in-memory `node:sqlite`: valid `route`
      and `sidebarCompact` rows read; a row failing its guard, a row that is
      no JSON and a row with an unknown key left out; an empty table reads
      `{}`.
- [x] `startApp` with the fake Electron registers the `settings:read`
      handler on the opened **Database**.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `15-app-in-the-window.md` (`Route` in the **Contract**)

## User stories addressed

- User stories 54, 55, 56 (the read **Channel**, `PageId`, `Route`,
  `UserSettings` and their guards), 58, 68

## Notes

- The non-string branch in `readUserSettings.ts` has no test; the
  `startApp` test "ignores what the page sends" passes with any handler.
  For the refactor.

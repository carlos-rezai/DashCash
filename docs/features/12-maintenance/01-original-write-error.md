---
status: in-progress
---
# The original error of a failed write reaches the caller

## What to build

SQLite can roll a transaction back by itself, for example on
`RAISE(ROLLBACK)`. `updateAccount`, `writeUserSettings` and
`migrateDatabase` then run `ROLLBACK` in their `catch`, which throws
"cannot rollback - no transaction is active" and hides the original error.
Failing tests first.

- `apps/desktop/src/main/db/runInTransaction/runInTransaction.ts` (with its
  test against in-memory `node:sqlite`): `runInTransaction(db: DatabaseSync,
  write: () => void): void`. It runs `BEGIN`, `write()` and `COMMIT`. When
  `write` or `COMMIT` throws, it runs `ROLLBACK` only while
  `db.isTransaction` is true, and throws the original error itself, not a
  wrapped or new one.
- `updateAccount`, `writeUserSettings` and `migrateDatabase` (one
  transaction per migration, as now) use it; none keeps its own `BEGIN`,
  `COMMIT` or `ROLLBACK`. Nothing else about them changes.
- RED: one failing test in each of the three existing test files. An invented
  trigger that raises `RAISE(ROLLBACK, 'invented …')` makes the write fail,
  and the caller must get that message. In `migrateDatabase` the migration
  itself causes it.

No gate file changes. Existing tests stay as they are.

## Acceptance criteria

- [ ] A RED commit adds the tests; the three caller tests fail with "cannot
      rollback - no transaction is active".
- [ ] `runInTransaction`: a successful write is committed; a write that
      throws is rolled back, leaves no transaction open and throws the same
      error object; a write after which SQLite has already rolled back throws
      the original error; a `COMMIT` that fails (a deferred foreign key, say)
      is rolled back and its error thrown.
- [ ] `updateAccount`, `writeUserSettings` and `migrateDatabase` each let the
      original error through when SQLite has already rolled back, and leave
      the stored data (and the **Schema version**) unchanged.
- [ ] No `BEGIN`, `COMMIT` or `ROLLBACK` is left in `main/db/` outside
      `runInTransaction` and trigger bodies in tests.
- [ ] `npm run verify` is green.

## Blocked by

None — can start immediately.

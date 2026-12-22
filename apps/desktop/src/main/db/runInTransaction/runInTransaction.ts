import type { DatabaseSync } from 'node:sqlite';

// Runs a write in one transaction. When the write or the COMMIT fails, it is
// rolled back and its own error is thrown. SQLite may have rolled back by
// itself (RAISE(ROLLBACK), say); a second ROLLBACK would then throw and hide
// that error.
export function runInTransaction(db: DatabaseSync, write: () => void): void {
  db.exec('BEGIN');
  try {
    write();
    db.exec('COMMIT');
  } catch (error) {
    if (db.isTransaction) {
      db.exec('ROLLBACK');
    }
    throw error;
  }
}

import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { runInTransaction } from './runInTransaction.ts';

// One write in one transaction, against real SQLite with invented tables: a
// write that succeeds is committed; one that fails, at COMMIT too, is rolled
// back and its own error reaches the caller, also when SQLite has already
// rolled the transaction back by itself.

let db: DatabaseSync;

beforeEach(() => {
  db = new DatabaseSync(':memory:');
  db.exec(`
    CREATE TABLE goals (id INTEGER PRIMARY KEY, title TEXT NOT NULL);
    CREATE TABLE steps (
      id INTEGER PRIMARY KEY,
      goal_id INTEGER NOT NULL
        REFERENCES goals (id) DEFERRABLE INITIALLY DEFERRED
    );
    INSERT INTO goals (id, title) VALUES (1, 'stored before');
  `);
});

afterEach(() => {
  db.close();
});

function titles(): unknown[] {
  return db
    .prepare('SELECT title FROM goals ORDER BY id')
    .all()
    .map((row) => row['title']);
}

function addGoal(title: string): void {
  db.prepare('INSERT INTO goals (title) VALUES (?)').run(title);
}

// What the call throws, to compare the error object itself.
function thrownBy(call: () => void): unknown {
  try {
    call();
  } catch (error) {
    return error;
  }
  return undefined;
}

describe('runInTransaction', () => {
  it('commits a write that succeeds', () => {
    runInTransaction(db, () => {
      addGoal('first');
      addGoal('second');
    });

    expect(db.isTransaction).toBe(false);
    expect(titles()).toStrictEqual(['stored before', 'first', 'second']);
  });

  it('rolls back a write that throws, leaves no transaction open and throws the same error object', () => {
    const failure = new Error('invented write failure');

    const thrown = thrownBy(() => {
      runInTransaction(db, () => {
        addGoal('first');
        throw failure;
      });
    });

    expect(thrown).toBe(failure);
    expect(db.isTransaction).toBe(false);
    expect(titles()).toStrictEqual(['stored before']);
  });

  it('throws the original error when SQLite has already rolled the write back', () => {
    db.exec(`
      CREATE TRIGGER invented_rollback BEFORE INSERT ON goals
      WHEN NEW.title = 'second'
      BEGIN SELECT RAISE(ROLLBACK, 'invented rollback'); END;
    `);
    let original: unknown;

    const thrown = thrownBy(() => {
      runInTransaction(db, () => {
        addGoal('first');
        original = thrownBy(() => {
          addGoal('second');
        });
        throw original;
      });
    });

    expect(thrown).toMatchObject({ message: 'invented rollback' });
    expect(thrown).toBe(original);
    expect(db.isTransaction).toBe(false);
    expect(titles()).toStrictEqual(['stored before']);
  });

  it('rolls back and throws the error of a COMMIT that fails', () => {
    // The deferred foreign key lets the write itself succeed.
    const thrown = thrownBy(() => {
      runInTransaction(db, () => {
        addGoal('first');
        db.exec('INSERT INTO steps (goal_id) VALUES (99)');
      });
    });

    expect(thrown).toMatchObject({ message: 'FOREIGN KEY constraint failed' });
    expect(db.isTransaction).toBe(false);
    expect(titles()).toStrictEqual(['stored before']);
    expect(db.prepare('SELECT id FROM steps').all()).toStrictEqual([]);
  });
});

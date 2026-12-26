import * as SQLite from "expo-sqlite";

export async function initDatabase(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync("focusmode.db");

  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      color TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      scope TEXT NOT NULL,
      target_date TEXT,
      priority TEXT NOT NULL,
      estimated_minutes INTEGER DEFAULT 25,
      category_id INTEGER,
      is_completed INTEGER DEFAULT 0,
      completed_at TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS focus_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      method TEXT NOT NULL,
      category_id INTEGER,
      task_id INTEGER,
      duration_seconds INTEGER NOT NULL,
      planned_seconds INTEGER,
      completed_full_cycle INTEGER DEFAULT 0,
      started_at TEXT NOT NULL,
      ended_at TEXT NOT NULL,
      FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL,
      FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE SET NULL
    );

    CREATE INDEX IF NOT EXISTS idx_focus_sessions_started_at
      ON focus_sessions(started_at);

    CREATE INDEX IF NOT EXISTS idx_tasks_scope_completed
      ON tasks(scope, is_completed);

    INSERT OR IGNORE INTO categories (name, color) VALUES
      ('Faculdade', '#3B82F6'),
      ('Inglês', '#10B981'),
      ('Projetos', '#8B5CF6');
  `);

  return db;
}

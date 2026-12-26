import type { SQLiteDatabase } from "expo-sqlite";
import type { CreateFocusSessionInput, FocusSession } from "../../types/models";

export async function createFocusSession(
  db: SQLiteDatabase,
  input: CreateFocusSessionInput
): Promise<number> {
  const result = await db.runAsync(
    `INSERT INTO focus_sessions (
      method, category_id, task_id, duration_seconds,
      planned_seconds, completed_full_cycle, started_at, ended_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      input.method,
      input.category_id ?? null,
      input.task_id ?? null,
      input.duration_seconds,
      input.planned_seconds ?? null,
      input.completed_full_cycle ? 1 : 0,
      input.started_at,
      input.ended_at,
    ]
  );
  return result.lastInsertRowId;
}

export function getFocusSessions(
  db: SQLiteDatabase,
  limit = 50
): Promise<FocusSession[]> {
  return db.getAllAsync<FocusSession>(
    "SELECT * FROM focus_sessions ORDER BY started_at DESC LIMIT ?",
    [limit]
  );
}

export async function getTotalFocusSecondsByDate(
  db: SQLiteDatabase,
  datePrefix: string
): Promise<number> {
  const row = await db.getFirstAsync<{ total: number | null }>(
    "SELECT SUM(duration_seconds) AS total FROM focus_sessions WHERE started_at LIKE ?",
    [`${datePrefix}%`]
  );
  return row?.total ?? 0;
}

export async function getTotalFocusSecondsByRange(
  db: SQLiteDatabase,
  startIso: string,
  endIso: string
): Promise<number> {
  const row = await db.getFirstAsync<{ total: number | null }>(
    "SELECT SUM(duration_seconds) AS total FROM focus_sessions WHERE started_at >= ? AND started_at < ?",
    [startIso, endIso]
  );
  return row?.total ?? 0;
}

export async function getSessionCountByRange(
  db: SQLiteDatabase,
  startIso: string,
  endIso: string
): Promise<number> {
  const row = await db.getFirstAsync<{ count: number | null }>(
    "SELECT COUNT(*) AS count FROM focus_sessions WHERE started_at >= ? AND started_at < ?",
    [startIso, endIso]
  );
  return row?.count ?? 0;
}

export async function getTotalSessionCount(
  db: SQLiteDatabase
): Promise<number> {
  const row = await db.getFirstAsync<{ count: number | null }>(
    "SELECT COUNT(*) AS count FROM focus_sessions"
  );
  return row?.count ?? 0;
}

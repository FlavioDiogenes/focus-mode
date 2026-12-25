import type { SQLiteDatabase } from "expo-sqlite";
import type { CreateTaskInput, Task, TaskScope } from "../../types/models";

export function getTasks(
  db: SQLiteDatabase,
  scope?: TaskScope
): Promise<Task[]> {
  if (scope) {
    return db.getAllAsync<Task>(
      "SELECT * FROM tasks WHERE scope = ? ORDER BY is_completed ASC, id DESC",
      [scope]
    );
  }
  return db.getAllAsync<Task>(
    "SELECT * FROM tasks ORDER BY is_completed ASC, id DESC"
  );
}

export async function createTask(
  db: SQLiteDatabase,
  input: CreateTaskInput
): Promise<number> {
  const createdAt = input.created_at ?? new Date().toISOString();
  const result = await db.runAsync(
    `INSERT INTO tasks (
      title, scope, target_date, priority, estimated_minutes, category_id, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      input.title,
      input.scope,
      input.target_date ?? null,
      input.priority,
      input.estimated_minutes ?? 25,
      input.category_id ?? null,
      createdAt,
    ]
  );
  return result.lastInsertRowId;
}

export async function toggleTaskCompletion(
  db: SQLiteDatabase,
  id: number,
  isCompleted: boolean,
  completedAt?: string
): Promise<void> {
  const completedFlag = isCompleted ? 1 : 0;
  const timestamp = isCompleted
    ? (completedAt ?? new Date().toISOString())
    : null;

  await db.runAsync(
    "UPDATE tasks SET is_completed = ?, completed_at = ? WHERE id = ?",
    [completedFlag, timestamp, id]
  );
}

export async function deleteTask(
  db: SQLiteDatabase,
  id: number
): Promise<void> {
  await db.runAsync("DELETE FROM tasks WHERE id = ?", [id]);
}

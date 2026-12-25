import type { SQLiteDatabase } from "expo-sqlite";
import {
  createCategory,
  deleteCategory,
  getAllCategories,
} from "../src/database/repositories/categoryRepo";
import {
  createTask,
  deleteTask,
  getTasks,
  toggleTaskCompletion,
} from "../src/database/repositories/taskRepo";
import {
  createFocusSession,
  getFocusSessions,
  getTotalFocusSecondsByDate,
} from "../src/database/repositories/sessionRepo";

function createMockDb() {
  const mock = {
    getAllAsync: jest.fn(),
    getFirstAsync: jest.fn(),
    runAsync: jest.fn(),
  };
  return {
    db: mock as unknown as SQLiteDatabase,
    mock,
  };
}

describe("categoryRepo", () => {
  test("lists, creates and deletes categories with parameterized queries", async () => {
    const { db, mock } = createMockDb();
    mock.getAllAsync.mockResolvedValue([{ id: 1, name: "Faculdade", color: "#3B82F6" }]);
    mock.runAsync.mockResolvedValue({ lastInsertRowId: 4, changes: 1 });

    const list = await getAllCategories(db);
    expect(list).toHaveLength(1);
    expect(mock.getAllAsync).toHaveBeenCalledWith(
      "SELECT * FROM categories ORDER BY id ASC"
    );

    const newId = await createCategory(db, "Coreano", "#F59E0B");
    expect(newId).toBe(4);
    expect(mock.runAsync).toHaveBeenCalledWith(
      "INSERT INTO categories (name, color) VALUES (?, ?)",
      ["Coreano", "#F59E0B"]
    );

    await deleteCategory(db, 4);
    expect(mock.runAsync).toHaveBeenCalledWith(
      "DELETE FROM categories WHERE id = ?",
      [4]
    );
  });
});

describe("taskRepo", () => {
  test("gets tasks with and without scope filter", async () => {
    const { db, mock } = createMockDb();
    mock.getAllAsync.mockResolvedValue([]);

    await getTasks(db);
    expect(mock.getAllAsync).toHaveBeenCalledWith(
      "SELECT * FROM tasks ORDER BY is_completed ASC, id DESC"
    );

    await getTasks(db, "daily");
    expect(mock.getAllAsync).toHaveBeenCalledWith(
      "SELECT * FROM tasks WHERE scope = ? ORDER BY is_completed ASC, id DESC",
      ["daily"]
    );
  });

  test("creates, toggles completion and deletes a task", async () => {
    const { db, mock } = createMockDb();
    mock.runAsync.mockResolvedValue({ lastInsertRowId: 10, changes: 1 });

    const id = await createTask(db, {
      title: "Revisar SQL",
      scope: "daily",
      priority: "high",
      created_at: "2026-12-25T10:00:00.000Z",
    });
    expect(id).toBe(10);
    expect(mock.runAsync).toHaveBeenCalledWith(
      expect.stringContaining("INSERT INTO tasks"),
      ["Revisar SQL", "daily", null, "high", 25, null, "2026-12-25T10:00:00.000Z"]
    );

    await toggleTaskCompletion(db, 10, true, "2026-12-25T11:00:00.000Z");
    expect(mock.runAsync).toHaveBeenCalledWith(
      "UPDATE tasks SET is_completed = ?, completed_at = ? WHERE id = ?",
      [1, "2026-12-25T11:00:00.000Z", 10]
    );

    await toggleTaskCompletion(db, 10, false);
    expect(mock.runAsync).toHaveBeenCalledWith(
      "UPDATE tasks SET is_completed = ?, completed_at = ? WHERE id = ?",
      [0, null, 10]
    );

    await deleteTask(db, 10);
    expect(mock.runAsync).toHaveBeenCalledWith(
      "DELETE FROM tasks WHERE id = ?",
      [10]
    );
  });
});

describe("sessionRepo", () => {
  test("creates session, lists recent sessions and sums daily total", async () => {
    const { db, mock } = createMockDb();
    mock.runAsync.mockResolvedValue({ lastInsertRowId: 7, changes: 1 });
    mock.getAllAsync.mockResolvedValue([]);
    mock.getFirstAsync.mockResolvedValueOnce({ total: 1500 }).mockResolvedValueOnce({ total: null });

    const id = await createFocusSession(db, {
      method: "pomodoro",
      category_id: 1,
      duration_seconds: 1500,
      planned_seconds: 1500,
      completed_full_cycle: true,
      started_at: "2026-12-25T14:00:00.000Z",
      ended_at: "2026-12-25T14:25:00.000Z",
    });
    expect(id).toBe(7);

    await getFocusSessions(db, 20);
    expect(mock.getAllAsync).toHaveBeenCalledWith(
      "SELECT * FROM focus_sessions ORDER BY started_at DESC LIMIT ?",
      [20]
    );

    const total = await getTotalFocusSecondsByDate(db, "2026-12-25");
    expect(total).toBe(1500);

    const emptyTotal = await getTotalFocusSecondsByDate(db, "2026-12-26");
    expect(emptyTotal).toBe(0);
  });
});

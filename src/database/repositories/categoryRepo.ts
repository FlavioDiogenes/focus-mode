import * as SQLite from "expo-sqlite";
import { Category } from "../../types/models";

export function getAllCategories(db: SQLite.SQLiteDatabase): Promise<Category[]> {
    return db.getAllAsync<Category>('SELECT * FROM categories ORDER BY id ASC');
}
export async function createCategory(db: SQLite.SQLiteDatabase, name:string, color:string): Promise<number> {
    const result = await db.runAsync('INSERT INTO categories (name, color) VALUES (?, ?)', [name, color]);
    return result.lastInsertRowId;
}

export async function deleteCategory(db: SQLite.SQLiteDatabase, id: number): Promise<void> {
    await db.runAsync('DELETE FROM categories WHERE id = ?', [id]);
}
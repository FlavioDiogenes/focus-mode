export interface Category {
  id: number;
  name: string;
  color: string;
}

export type TaskScope = "daily" | "weekly";
export type TaskPriority = "low" | "medium" | "high";

export interface Task {
  id: number;
  title: string;
  scope: TaskScope;
  target_date: string | null;
  priority: TaskPriority;
  estimated_minutes: number;
  category_id: number | null;
  is_completed: number;
  completed_at: string | null;
  created_at: string;
}

export interface CreateTaskInput {
  title: string;
  scope: TaskScope;
  target_date?: string | null;
  priority: TaskPriority;
  estimated_minutes?: number;
  category_id?: number | null;
  created_at?: string;
}

export type FocusMethod = "pomodoro" | "stopwatch" | "custom";

export interface FocusSession {
  id: number;
  method: FocusMethod;
  category_id: number | null;
  task_id: number | null;
  duration_seconds: number;
  planned_seconds: number | null;
  completed_full_cycle: number;
  started_at: string;
  ended_at: string;
}

export interface CreateFocusSessionInput {
  method: FocusMethod;
  category_id?: number | null;
  task_id?: number | null;
  duration_seconds: number;
  planned_seconds?: number | null;
  completed_full_cycle?: boolean;
  started_at: string;
  ended_at: string;
}

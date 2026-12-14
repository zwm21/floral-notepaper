import { invoke } from "@tauri-apps/api/core";
import type {
  DailyTodo,
  DayView,
  HeatmapDay,
  TemporaryStatus,
  TemporaryTodo,
  TodoKind,
} from "./types";

export function getTodoDay(date: string): Promise<DayView> {
  return invoke("todos_get_day", { date });
}

export function getTodoHeatmap(from: string, through: string): Promise<HeatmapDay[]> {
  return invoke("todos_get_heatmap", { from, through });
}

export function createDailyTodo(title: string): Promise<DailyTodo> {
  return invoke("daily_create", { title });
}

export function updateDailyTodo(id: string, title: string): Promise<DailyTodo> {
  return invoke("daily_update", { id, title });
}

export function stopDailyTodo(id: string): Promise<void> {
  return invoke("daily_stop", { id });
}

export function setDailyTodoCompleted(id: string, date: string, completed: boolean): Promise<void> {
  return invoke("daily_set_completed", { id, date, completed });
}

export function setDailyTodoMissed(id: string, date: string, missed: boolean): Promise<void> {
  return invoke("daily_set_missed", { id, date, missed });
}

export function createTemporaryTodo(title: string): Promise<TemporaryTodo> {
  return invoke("temporary_create", { title });
}

export function updateTemporaryTodo(id: string, title: string): Promise<TemporaryTodo> {
  return invoke("temporary_update", { id, title });
}

export function setTemporaryTodoStatus(id: string, status: TemporaryStatus): Promise<void> {
  return invoke("temporary_set_status", { id, status });
}

export function deleteTemporaryTodo(id: string): Promise<void> {
  return invoke("temporary_delete", { id });
}

export function reorderTodos(kind: TodoKind, ids: string[]): Promise<void> {
  return invoke("todos_reorder", { kind, ids });
}

export function setJournal(date: string, markdown: string): Promise<void> {
  return invoke("journal_set", { date, markdown });
}

export function deleteJournal(date: string): Promise<void> {
  return invoke("journal_delete", { date });
}

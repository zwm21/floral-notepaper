import { invoke } from "@tauri-apps/api/core";

export interface WindowBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type NotepadIntent = "note" | "todo";

export function openNotepadWindow(
  noteId?: string,
  bounds?: WindowBounds,
  intent: NotepadIntent = "note",
): Promise<string> {
  return invoke("open_notepad_window", {
    noteId: noteId ?? null,
    bounds: bounds ?? null,
    intent,
  });
}

export function openTileWindow(noteId: string, bounds?: WindowBounds): Promise<string> {
  return invoke("open_tile_window", { noteId, bounds: bounds ?? null });
}

export function toggleTileWindow(noteId: string, bounds?: WindowBounds): Promise<boolean> {
  return invoke("toggle_tile_window", { noteId, bounds: bounds ?? null });
}

export function openNoteInEditor(noteId: string): Promise<void> {
  return invoke("open_note_in_editor", { noteId });
}

export function openTodayTodoTile(bounds?: WindowBounds): Promise<string> {
  return invoke("open_today_todo_tile", { bounds: bounds ?? null });
}

export function toggleTodayTodoTile(bounds?: WindowBounds): Promise<boolean> {
  return invoke("toggle_today_todo_tile", { bounds: bounds ?? null });
}

export function isTodayTodoTileOpen(): Promise<boolean> {
  return invoke("today_todo_tile_is_open");
}

export function showTodayTodoTile(focus: boolean): Promise<void> {
  return invoke("show_today_todo_tile_from_frontend", { focus });
}

export function openMainToday(): Promise<void> {
  return invoke("open_main_today");
}

export function notepadReady(label: string): Promise<void> {
  return invoke("notepad_ready", { label });
}

export function takeStartupFile(): Promise<string | null> {
  return invoke("take_startup_file");
}

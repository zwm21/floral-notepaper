export type AppView = "main" | "notepad" | "tile" | "today-todo-tile";

export interface AppRoute {
  view: AppView;
  noteId?: string;
  intent?: "note" | "todo";
  focus?: boolean;
}

export function getInitialRoute(url: URL = new URL(window.location.href)): AppRoute {
  return routeFromSearch(url.search);
}

export function routeFromSearch(search: string): AppRoute {
  const params = new URLSearchParams(search);
  const view = params.get("view");
  const noteId = params.get("noteId") ?? undefined;
  const intent = params.get("intent") === "todo" ? "todo" : "note";

  if (view === "notepad") return noteId ? { view, noteId, intent } : { view, intent };
  if (view === "tile") return noteId ? { view, noteId } : { view };
  if (view === "today-todo-tile") {
    const focus = params.get("focus") !== "0" && params.get("silent") !== "1";
    return focus ? { view } : { view, focus: false };
  }
  return { view: "main" };
}

export function buildNotepadUrl(noteId?: string, intent: "note" | "todo" = "note"): string {
  return buildUrl("notepad", noteId, intent);
}

export function buildTileUrl(noteId: string): string {
  return buildUrl("tile", noteId);
}

export function buildTodayTodoTileUrl(focus = true): string {
  const params = new URLSearchParams({ view: "today-todo-tile" });
  if (!focus) params.set("focus", "0");
  return `index.html?${params.toString()}`;
}

function buildUrl(view: AppView, noteId?: string, intent: "note" | "todo" = "note"): string {
  const params = new URLSearchParams({ view });
  if (noteId) params.set("noteId", noteId);
  if (view === "notepad" && intent === "todo") params.set("intent", "todo");
  return `index.html?${params.toString()}`;
}

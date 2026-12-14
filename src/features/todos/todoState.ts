import type { DailyDayItem, TemporaryStatus, TodoKind } from "./types";

export type TodoRowStatus = "pending" | "completed" | "missed" | "cancelled";

export interface TodoSortItem {
  id: string;
  status: TodoRowStatus;
}

export type TodoContextAction =
  | "markMissed"
  | "restoreMissed"
  | "separator"
  | "openToday"
  | "unpin";

export function dailyTodoStatus(item: Pick<DailyDayItem, "completed" | "missed">): TodoRowStatus {
  if (item.completed) return "completed";
  if (item.missed) return "missed";
  return "pending";
}

export function temporaryTodoStatus(status: TemporaryStatus): TodoRowStatus {
  return status;
}

export function nextTodoCheckboxStatus(status: TodoRowStatus): TodoRowStatus {
  if (status === "completed") return "pending";
  if (status === "pending" || status === "missed") return "completed";
  return status;
}

export function partitionTodoItems<T>(
  items: T[],
  statusOf: (item: T) => TodoRowStatus,
): { pending: T[]; processed: T[] } {
  const pending: T[] = [];
  const processed: T[] = [];
  for (const item of items) {
    if (statusOf(item) === "pending") pending.push(item);
    else processed.push(item);
  }
  return { pending, processed };
}

export function applyTodoOrderPreview<T extends { id: string }>(
  items: T[],
  previewIds: string[] | null,
): T[] {
  if (!previewIds) return items;
  const byId = new Map(items.map((item) => [item.id, item]));
  const seen = new Set<string>();
  const ordered: T[] = [];
  for (const id of previewIds) {
    const item = byId.get(id);
    if (!item || seen.has(id)) continue;
    seen.add(id);
    ordered.push(item);
  }
  for (const item of items) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    ordered.push(item);
  }
  return ordered;
}

export function moveTodoWithinStatus<T extends TodoSortItem>(
  items: T[],
  draggedId: string,
  targetId: string,
  placeAfter = false,
): T[] {
  if (draggedId === targetId) return items;
  const dragged = items.find((item) => item.id === draggedId);
  const target = items.find((item) => item.id === targetId);
  if (!dragged || !target || dragged.status !== target.status) return items;

  const next = items.filter((item) => item.id !== draggedId);
  const targetIndex = next.findIndex((item) => item.id === targetId);
  if (targetIndex < 0) return items;
  next.splice(targetIndex + (placeAfter ? 1 : 0), 0, dragged);
  return next;
}

export function hasExceededDragThreshold(
  startX: number,
  startY: number,
  clientX: number,
  clientY: number,
  threshold = 5,
): boolean {
  return Math.hypot(clientX - startX, clientY - startY) >= threshold;
}

export function shouldRecapturePointerAfterLoss(dragging: boolean, buttons: number): boolean {
  return dragging && buttons === 1;
}

export function buildTodoContextActions(
  status: TodoRowStatus,
  inTodayTile: boolean,
): TodoContextAction[] {
  const actions: TodoContextAction[] = [status === "missed" ? "restoreMissed" : "markMissed"];
  if (inTodayTile) actions.push("separator", "openToday", "unpin");
  return actions;
}

export interface TodoContextTarget {
  kind: TodoKind;
  id: string;
  status: TodoRowStatus;
  date: string;
}

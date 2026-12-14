import { describe, expect, it } from "vitest";
import {
  buildTodoContextActions,
  dailyTodoStatus,
  hasExceededDragThreshold,
  moveTodoWithinStatus,
  nextTodoCheckboxStatus,
  partitionTodoItems,
  shouldRecapturePointerAfterLoss,
  type TodoSortItem,
} from "./todoState";

describe("todo state", () => {
  it("keeps pending items above processed items without changing free order", () => {
    const items = [
      { id: "done", status: "completed" as const },
      { id: "pending-1", status: "pending" as const },
      { id: "missed", status: "missed" as const },
      { id: "pending-2", status: "pending" as const },
      { id: "cancelled", status: "cancelled" as const },
    ];
    expect(partitionTodoItems(items, (item) => item.status)).toEqual({
      pending: [items[1], items[3]],
      processed: [items[0], items[2], items[4]],
    });
  });

  it("normalizes daily and checkbox states", () => {
    expect(dailyTodoStatus({ completed: true, missed: false })).toBe("completed");
    expect(dailyTodoStatus({ completed: false, missed: true })).toBe("missed");
    expect(dailyTodoStatus({ completed: false, missed: false })).toBe("pending");
    expect(nextTodoCheckboxStatus("pending")).toBe("completed");
    expect(nextTodoCheckboxStatus("missed")).toBe("completed");
    expect(nextTodoCheckboxStatus("completed")).toBe("pending");
    expect(nextTodoCheckboxStatus("cancelled")).toBe("cancelled");
  });

  it("moves items only inside the same status group", () => {
    const items: TodoSortItem[] = [
      { id: "p1", status: "pending" },
      { id: "p2", status: "pending" },
      { id: "done", status: "completed" },
      { id: "p3", status: "pending" },
    ];
    expect(moveTodoWithinStatus(items, "p3", "p1").map((item) => item.id)).toEqual([
      "p3",
      "p1",
      "p2",
      "done",
    ]);
    expect(moveTodoWithinStatus(items, "p1", "p3", true).map((item) => item.id)).toEqual([
      "p2",
      "done",
      "p3",
      "p1",
    ]);
    expect(moveTodoWithinStatus(items, "p1", "done")).toBe(items);
    expect(moveTodoWithinStatus(items, "missing", "p1")).toBe(items);
  });

  it("uses a five pixel drag threshold", () => {
    expect(hasExceededDragThreshold(0, 0, 2, 4)).toBe(false);
    expect(hasExceededDragThreshold(0, 0, 3, 4, 5)).toBe(true);
    expect(hasExceededDragThreshold(10, 10, 15, 10)).toBe(true);
  });

  it("recaptures an active drag after DOM reordering steals pointer capture", () => {
    expect(shouldRecapturePointerAfterLoss(true, 1)).toBe(true);
    expect(shouldRecapturePointerAfterLoss(true, 0)).toBe(false);
    expect(shouldRecapturePointerAfterLoss(false, 1)).toBe(false);
  });

  it("builds the tile todo context actions from the current state", () => {
    expect(buildTodoContextActions("pending", true)).toEqual([
      "markMissed",
      "separator",
      "openToday",
      "unpin",
    ]);
    expect(buildTodoContextActions("missed", true)).toEqual([
      "restoreMissed",
      "separator",
      "openToday",
      "unpin",
    ]);
    expect(buildTodoContextActions("completed", false)).toEqual(["markMissed"]);
  });
});

import { invoke } from "@tauri-apps/api/core";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createDailyTodo,
  createTemporaryTodo,
  deleteJournal,
  getTodoDay,
  getTodoHeatmap,
  reorderTodos,
  setDailyTodoCompleted,
  setDailyTodoMissed,
  setJournal,
  setTemporaryTodoStatus,
  stopDailyTodo,
} from "./api";

vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn() }));

describe("todo api", () => {
  beforeEach(() => {
    vi.mocked(invoke).mockReset();
    vi.mocked(invoke).mockResolvedValue(undefined);
  });

  it("reads day and heatmap projections with local date keys", async () => {
    await getTodoDay("2024-02-29");
    await getTodoHeatmap("2024-01-01", "2024-12-31");
    expect(invoke).toHaveBeenNthCalledWith(1, "todos_get_day", { date: "2024-02-29" });
    expect(invoke).toHaveBeenNthCalledWith(2, "todos_get_heatmap", {
      from: "2024-01-01",
      through: "2024-12-31",
    });
  });

  it("passes todo mutations and journal dates to the backend", async () => {
    await createDailyTodo("Daily");
    await stopDailyTodo("d1");
    await setDailyTodoCompleted("d1", "2024-02-29", true);
    await setDailyTodoMissed("d1", "2024-02-29", true);
    await createTemporaryTodo("Temporary");
    await setTemporaryTodoStatus("t1", "cancelled");
    await setTemporaryTodoStatus("t1", "missed");
    await reorderTodos("daily", ["d2", "d1"]);
    await setJournal("2024-02-29", "# Note");
    await deleteJournal("2024-02-29");

    expect(invoke).toHaveBeenNthCalledWith(1, "daily_create", { title: "Daily" });
    expect(invoke).toHaveBeenNthCalledWith(2, "daily_stop", { id: "d1" });
    expect(invoke).toHaveBeenNthCalledWith(3, "daily_set_completed", {
      id: "d1",
      date: "2024-02-29",
      completed: true,
    });
    expect(invoke).toHaveBeenNthCalledWith(4, "daily_set_missed", {
      id: "d1",
      date: "2024-02-29",
      missed: true,
    });
    expect(invoke).toHaveBeenNthCalledWith(5, "temporary_create", { title: "Temporary" });
    expect(invoke).toHaveBeenNthCalledWith(6, "temporary_set_status", {
      id: "t1",
      status: "cancelled",
    });
    expect(invoke).toHaveBeenNthCalledWith(7, "temporary_set_status", {
      id: "t1",
      status: "missed",
    });
    expect(invoke).toHaveBeenNthCalledWith(8, "todos_reorder", {
      kind: "daily",
      ids: ["d2", "d1"],
    });
    expect(invoke).toHaveBeenNthCalledWith(9, "journal_set", {
      date: "2024-02-29",
      markdown: "# Note",
    });
    expect(invoke).toHaveBeenNthCalledWith(10, "journal_delete", { date: "2024-02-29" });
  });
});

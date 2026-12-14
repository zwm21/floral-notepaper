import { invoke } from "@tauri-apps/api/core";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createDailyTodo,
  createTemporaryTodo,
  deleteJournal,
  getTodoDay,
  getTodoHeatmap,
  setDailyTodoCompleted,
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
    await createTemporaryTodo("Temporary");
    await setTemporaryTodoStatus("t1", "cancelled");
    await setJournal("2024-02-29", "# Note");
    await deleteJournal("2024-02-29");

    expect(invoke).toHaveBeenNthCalledWith(1, "daily_create", { title: "Daily" });
    expect(invoke).toHaveBeenNthCalledWith(2, "daily_stop", { id: "d1" });
    expect(invoke).toHaveBeenNthCalledWith(3, "daily_set_completed", {
      id: "d1",
      date: "2024-02-29",
      completed: true,
    });
    expect(invoke).toHaveBeenNthCalledWith(4, "temporary_create", { title: "Temporary" });
    expect(invoke).toHaveBeenNthCalledWith(5, "temporary_set_status", {
      id: "t1",
      status: "cancelled",
    });
    expect(invoke).toHaveBeenNthCalledWith(6, "journal_set", {
      date: "2024-02-29",
      markdown: "# Note",
    });
    expect(invoke).toHaveBeenNthCalledWith(7, "journal_delete", { date: "2024-02-29" });
  });
});

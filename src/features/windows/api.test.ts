import { invoke } from "@tauri-apps/api/core";
import { beforeEach, describe, expect, test, vi } from "vitest";
import {
  isTodayTodoTileOpen,
  notepadReady,
  openMainToday,
  openNotepadWindow,
  openTodayTodoTile,
  openTileWindow,
  showTodayTodoTile,
  toggleTileWindow,
  toggleTodayTodoTile,
  type WindowBounds,
} from "./api";

vi.mock("@tauri-apps/api/core", () => ({
  invoke: vi.fn(),
}));

describe("window api", () => {
  beforeEach(() => {
    vi.mocked(invoke).mockReset();
  });
  test("passes optional bounds when opening tile and notepad windows", async () => {
    const bounds: WindowBounds = { x: 12, y: 34, width: 320, height: 240 };
    vi.mocked(invoke).mockResolvedValue("ok");

    await openTileWindow("note-1", bounds);
    await openNotepadWindow("note-1", bounds);

    expect(invoke).toHaveBeenNthCalledWith(1, "open_tile_window", {
      noteId: "note-1",
      bounds,
    });
    expect(invoke).toHaveBeenNthCalledWith(2, "open_notepad_window", {
      noteId: "note-1",
      bounds,
      intent: "note",
    });
  });

  test("toggles a tile window for a note", async () => {
    vi.mocked(invoke).mockResolvedValue(false);

    await expect(toggleTileWindow("note-1")).resolves.toBe(false);

    expect(invoke).toHaveBeenCalledWith("toggle_tile_window", {
      noteId: "note-1",
      bounds: null,
    });
  });

  test("controls the dedicated today todo tile and notepad ready handshake", async () => {
    vi.mocked(invoke).mockResolvedValue(true);

    await openTodayTodoTile();
    await expect(toggleTodayTodoTile()).resolves.toBe(true);
    await expect(isTodayTodoTileOpen()).resolves.toBe(true);
    await showTodayTodoTile(true);
    await openMainToday();
    await notepadReady("notepad-1");
    await openNotepadWindow(undefined, undefined, "todo");

    expect(invoke).toHaveBeenNthCalledWith(1, "open_today_todo_tile", { bounds: null });
    expect(invoke).toHaveBeenNthCalledWith(2, "toggle_today_todo_tile", { bounds: null });
    expect(invoke).toHaveBeenNthCalledWith(3, "today_todo_tile_is_open");
    expect(invoke).toHaveBeenNthCalledWith(4, "show_today_todo_tile_from_frontend", {
      focus: true,
    });
    expect(invoke).toHaveBeenNthCalledWith(5, "open_main_today");
    expect(invoke).toHaveBeenNthCalledWith(6, "notepad_ready", { label: "notepad-1" });
    expect(invoke).toHaveBeenNthCalledWith(7, "open_notepad_window", {
      noteId: null,
      bounds: null,
      intent: "todo",
    });
  });
});

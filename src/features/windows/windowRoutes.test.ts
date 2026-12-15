import { describe, expect, it } from "vitest";
import {
  buildNotepadUrl,
  buildTileUrl,
  buildTodayTodoTileUrl,
  getInitialRoute,
  routeFromSearch,
} from "./windowRoutes";

describe("window routes", () => {
  it("parses supported routes and note ids", () => {
    expect(routeFromSearch("?view=notepad&noteId=abc-123")).toEqual({
      view: "notepad",
      noteId: "abc-123",
      intent: "note",
    });
    expect(routeFromSearch("?view=notepad&intent=todo")).toEqual({
      view: "notepad",
      intent: "todo",
    });
    expect(routeFromSearch("?view=tile&noteId=note-1")).toEqual({
      view: "tile",
      noteId: "note-1",
    });
    expect(routeFromSearch("?view=today-todo-tile")).toEqual({ view: "today-todo-tile" });
    expect(routeFromSearch("?view=today-todo-tile&focus=0")).toEqual({
      view: "today-todo-tile",
      focus: false,
    });
    expect(routeFromSearch("?view=today-todo-tile&silent=1")).toEqual({
      view: "today-todo-tile",
      focus: false,
    });
    expect(routeFromSearch("?view=today-todo-tile&focus=1")).toEqual({
      view: "today-todo-tile",
    });
    expect(routeFromSearch("?view=unknown")).toEqual({ view: "main" });
  });

  it("builds app urls for dynamic windows", () => {
    expect(buildNotepadUrl()).toBe("index.html?view=notepad");
    expect(buildNotepadUrl("abc 123")).toBe("index.html?view=notepad&noteId=abc+123");
    expect(buildTileUrl("note-1")).toBe("index.html?view=tile&noteId=note-1");
    expect(buildTodayTodoTileUrl()).toBe("index.html?view=today-todo-tile");
    expect(buildTodayTodoTileUrl(false)).toBe("index.html?view=today-todo-tile&focus=0");
    expect(buildNotepadUrl(undefined, "todo")).toBe("index.html?view=notepad&intent=todo");
  });

  it("reads the browser location by default", () => {
    expect(getInitialRoute(new URL("https://floral-notepaper.test/?view=main"))).toEqual({
      view: "main",
    });
  });
});

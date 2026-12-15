import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";

function readSource(path: string): string {
  return readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
}

describe("todo visual layout regressions", () => {
  test("keeps today single-column rows content-sized and the journal flexible", () => {
    const todayView = readSource("src/features/todos/components/TodayView.tsx");
    const journalEditor = readSource("src/features/todos/components/JournalEditor.tsx");

    expect(todayView).toContain("max-[1100px]:grid-rows-[max-content_max-content]");
    expect(todayView).toContain("grid-cols-[minmax(0,1fr)_336px]");
    expect(todayView).toContain("min-h-0 flex-1");
    expect(journalEditor).toContain("min-h-0 w-full flex-1 resize-none overflow-y-auto");
  });

  test("keeps the main tab bar compact and the side-panel overlay aligned to css", () => {
    const mainWindow = readSource("src/components/MainWindow.tsx");

    expect(mainWindow).toContain("flex h-10 shrink-0");
    expect(mainWindow).toContain('matchMedia("(max-width: 1100px)")');
    expect(mainWindow).toContain('data-side-panel-overlay="true"');
    expect(mainWindow).toContain("visibleSidePanel && settingsOverlay");
  });

  test("keeps readable tile palettes opt-in", () => {
    const tileSurface = readSource("src/components/TileSurface.tsx");
    const todayTodoTile = readSource("src/components/TodayTodoTile.tsx");

    expect(tileSurface).toContain("if (!readable)");
    expect(todayTodoTile).toContain("useTilePalette(tileColor, { readable: true })");
  });

  test("renders temporary todos before daily todos in the today tile", () => {
    const todayTodoTile = readSource("src/components/TodayTodoTile.tsx");

    expect(todayTodoTile.indexOf('data-todo-list="temporary"')).toBeLessThan(
      todayTodoTile.indexOf('data-todo-list="daily"'),
    );
  });
});

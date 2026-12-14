import { describe, expect, it } from "vitest";
import {
  buildHeatmapYear,
  heatmapGridTemplate,
  heatmapLevelClass,
  heatmapMonthLabelColumn,
  isDateInYear,
  summarizeHeatmapDays,
} from "./heatmap";
import type { HeatmapDay } from "./types";

describe("heatmap calendar matrix", () => {
  it("builds Monday-first weeks for a leap year", () => {
    const matrix = buildHeatmapYear(2024);
    expect(matrix.weeks).toHaveLength(53);
    expect(matrix.weeks[0]).toEqual([
      "2024-01-01",
      "2024-01-02",
      "2024-01-03",
      "2024-01-04",
      "2024-01-05",
      "2024-01-06",
      "2024-01-07",
    ]);
    const lastWeek = matrix.weeks[matrix.weeks.length - 1];
    expect(lastWeek[lastWeek.length - 1]).toBe("2025-01-05");
    expect(isDateInYear("2024-02-29", 2024)).toBe(true);
    expect(isDateInYear("2025-01-01", 2024)).toBe(false);
  });

  it("places month labels on the week containing the first day", () => {
    const matrix = buildHeatmapYear(2024);
    expect(matrix.monthLabels).toHaveLength(12);
    expect(matrix.monthLabels[0]).toEqual({ month: 1, weekIndex: 0 });
    expect(matrix.monthLabels[1]).toEqual({ month: 2, weekIndex: 4 });
  });

  it("uses a fluid grid that fits all 53 weeks in the default window", () => {
    expect(heatmapGridTemplate(53)).toBe("28px repeat(53, minmax(0, 1fr))");
    expect(heatmapMonthLabelColumn(0, 4, 53)).toBe("1 / span 4");
    expect(heatmapMonthLabelColumn(52, 53, 53)).toBe("53 / span 1");
    expect(() => heatmapGridTemplate(0)).toThrow();
  });

  it("summarizes completed, missed, cancelled, journal, and monthly counts", () => {
    const base: HeatmapDay = {
      date: "2024-01-01",
      completedDaily: 1,
      completedTemporary: 1,
      incompleteDaily: 1,
      incompleteTemporary: 0,
      missedDaily: 1,
      missedTemporary: 1,
      cancelledTemporary: 1,
      hasJournal: true,
      completedCount: 2,
      level: 2,
    };
    const summary = summarizeHeatmapDays([
      base,
      {
        ...base,
        date: "2024-02-01",
        completedDaily: 3,
        completedTemporary: 0,
        completedCount: 3,
        missedDaily: 0,
        missedTemporary: 0,
        cancelledTemporary: 0,
        hasJournal: false,
      },
    ]);
    expect(summary).toEqual({
      completed: 5,
      missed: 2,
      cancelled: 1,
      journalDays: 1,
      monthlyCompleted: [2, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    });
  });

  it("maps backend levels to stable css classes", () => {
    expect(([0, 1, 2, 3, 4] as const).map((level) => heatmapLevelClass(level))).toEqual([
      "heatmap-level-0",
      "heatmap-level-1",
      "heatmap-level-2",
      "heatmap-level-3",
      "heatmap-level-4",
    ]);
  });
});

import { describe, expect, it } from "vitest";
import { buildHeatmapYear, heatmapLevelClass, isDateInYear } from "./heatmap";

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

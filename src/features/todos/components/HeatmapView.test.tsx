import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { HeatmapDay } from "../types";
import { HeatmapView } from "./HeatmapView";

const days: HeatmapDay[] = [
  {
    date: "2024-02-29",
    completedDaily: 2,
    completedTemporary: 1,
    incompleteDaily: 1,
    incompleteTemporary: 1,
    missedDaily: 1,
    missedTemporary: 1,
    cancelledTemporary: 1,
    hasJournal: true,
    completedCount: 3,
    level: 2,
  },
];

vi.mock("../useLocalDate", () => ({ useLocalDate: () => "2024-03-01" }));
vi.mock("../useHeatmap", () => ({
  useHeatmap: () => ({ days, loading: false, error: null }),
}));
vi.mock("../useTodayTodos", () => ({
  useTodayTodos: () => ({ day: null, loading: false, error: null, refresh: vi.fn() }),
}));
vi.mock("./DayDetailPanel", () => ({ DayDetailPanel: () => <div>detail</div> }));
vi.mock("../../windows/api", () => ({ openMainToday: vi.fn() }));

describe("HeatmapView", () => {
  it("renders a fluid 53-week matrix with missed markers and a compact summary", () => {
    const html = renderToStaticMarkup(<HeatmapView />);
    expect(html.match(/aria-pressed=/g)).toHaveLength(366);
    expect(html).toContain("grid-template-columns:28px repeat(53, minmax(0, 1fr))");
    expect(html).toContain("heatmap-marker-missed");
    expect(html).toContain("heatmap-marker-pending");
    expect(html).toContain("heatmap-marker-cancelled");
    expect(html).toContain("heatmap-marker-journal");
    expect(html.match(/data-heatmap-month=/g)).toHaveLength(12);
    expect(html).toContain('data-heatmap-month-bar="empty"');
    expect(html).toContain("w-2.5");
    expect(html).toContain("年度统计");
    expect(html).toContain("未做成");
    expect(html).toContain("detail");
  });
});

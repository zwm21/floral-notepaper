import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { DayView } from "../types";
import { DayDetailPanel } from "./DayDetailPanel";

const day: DayView = {
  date: "2024-02-29",
  daily: [
    {
      todo: {
        id: "d1",
        title: "Daily",
        startDate: "2024-02-01",
        titleHistory: [],
      },
      title: "Daily",
      completed: true,
      missed: false,
    },
    {
      todo: {
        id: "d2",
        title: "Missed daily",
        startDate: "2024-02-01",
        titleHistory: [],
      },
      title: "Missed daily",
      completed: false,
      missed: true,
    },
  ],
  temporary: [
    {
      todo: {
        id: "t1",
        title: "Temporary",
        createdDate: "2024-02-28",
        titleHistory: [],
      },
      title: "Temporary",
      status: "pending",
      rolledDays: 1,
    },
    {
      todo: {
        id: "t2",
        title: "Missed temporary",
        createdDate: "2024-02-28",
        titleHistory: [],
      },
      title: "Missed temporary",
      status: "missed",
      rolledDays: 1,
    },
    {
      todo: {
        id: "t3",
        title: "Cancelled temporary",
        createdDate: "2024-02-27",
        titleHistory: [],
      },
      title: "Cancelled temporary",
      status: "cancelled",
      rolledDays: 2,
    },
  ],
  journal: "",
  completedCount: 1,
  totalCount: 4,
};

describe("DayDetailPanel", () => {
  it("renders historical dates as read-only", () => {
    const html = renderToStaticMarkup(
      <DayDetailPanel
        date="2024-02-29"
        today="2024-03-01"
        day={day}
        loading={false}
        error={null}
        onOpenToday={() => undefined}
      />,
    );
    expect(html).toContain("历史只读");
    expect(html).toContain('disabled=""');
    expect(html).toContain("前往今日");
  });

  it("renders missed todos separately from incomplete and completed todos", () => {
    const html = renderToStaticMarkup(
      <DayDetailPanel
        date="2024-02-29"
        today="2024-03-01"
        day={day}
        loading={false}
        error={null}
      />,
    );
    expect(html).toContain("每日未做成");
    expect(html).toContain("临时未做成");
    expect(html).toContain("Missed daily");
    expect(html).toContain("Missed temporary");
    expect(html).toContain('data-todo-marker="missed"');
    expect(html).toContain('data-day-detail-group="missed"');
    expect(html).toContain('data-day-detail-count="2"');
    expect(html).toContain("gap-2 rounded-md px-1.5 py-0.5");
    expect(html).not.toMatch(/[☑✕×]/);
  });

  it("does not offer a jump back to today for the current date", () => {
    const html = renderToStaticMarkup(
      <DayDetailPanel
        date="2024-03-01"
        today="2024-03-01"
        day={{ ...day, date: "2024-03-01" }}
        loading={false}
        error={null}
        onOpenToday={() => undefined}
      />,
    );
    expect(html).not.toContain("历史只读");
    expect(html).not.toContain("前往今日");
  });
});

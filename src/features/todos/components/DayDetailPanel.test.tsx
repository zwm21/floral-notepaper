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
  ],
  journal: "",
  completedCount: 1,
  totalCount: 2,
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

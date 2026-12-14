import { formatLocalDateKey, parseLocalDateKey, startOfYear, yearFromDateKey } from "./date";
import type { HeatmapDay, LocalDateKey } from "./types";

export interface HeatmapMonthLabel {
  weekIndex: number;
  month: number;
}

export interface HeatmapYearMatrix {
  year: number;
  weeks: LocalDateKey[][];
  monthLabels: HeatmapMonthLabel[];
}

export interface HeatmapSummary {
  completed: number;
  missed: number;
  cancelled: number;
  journalDays: number;
  monthlyCompleted: number[];
}

export function heatmapGridTemplate(weekCount: number): string {
  if (!Number.isInteger(weekCount) || weekCount < 1) {
    throw new Error(`Invalid heatmap week count: ${weekCount}`);
  }
  return `28px repeat(${weekCount}, minmax(0, 1fr))`;
}

export function heatmapMonthLabelColumn(
  weekIndex: number,
  nextWeekIndex: number,
  weekCount: number,
): string {
  const start = Math.max(0, Math.min(weekIndex, weekCount - 1));
  const end = Math.max(start + 1, Math.min(nextWeekIndex, weekCount));
  return `${start + 1} / span ${end - start}`;
}

export function summarizeHeatmapDays(days: HeatmapDay[]): HeatmapSummary {
  const summary: HeatmapSummary = {
    completed: 0,
    missed: 0,
    cancelled: 0,
    journalDays: 0,
    monthlyCompleted: Array.from({ length: 12 }, () => 0),
  };
  for (const day of days) {
    summary.completed += day.completedCount;
    summary.missed += day.missedDaily + day.missedTemporary;
    summary.cancelled += day.cancelledTemporary;
    if (day.hasJournal) summary.journalDays += 1;
    const month = Number(day.date.slice(5, 7)) - 1;
    if (month >= 0 && month < 12) summary.monthlyCompleted[month] += day.completedCount;
  }
  return summary;
}

export function heatmapLevelClass(level: HeatmapDay["level"]): string {
  return `heatmap-level-${level}`;
}

function calendarDayDifference(left: LocalDateKey, right: LocalDateKey): number {
  const leftDate = parseLocalDateKey(left);
  const rightDate = parseLocalDateKey(right);
  const leftUtc = Date.UTC(leftDate.getFullYear(), leftDate.getMonth(), leftDate.getDate());
  const rightUtc = Date.UTC(rightDate.getFullYear(), rightDate.getMonth(), rightDate.getDate());
  return Math.round((leftUtc - rightUtc) / 86_400_000);
}

export function buildHeatmapYear(year: number): HeatmapYearMatrix {
  if (!Number.isInteger(year) || year < 1 || year > 9999) {
    throw new Error(`Invalid heatmap year: ${year}`);
  }
  const first = parseLocalDateKey(startOfYear(year));
  const mondayOffset = (first.getDay() + 6) % 7;
  const cursor = new Date(first);
  cursor.setDate(cursor.getDate() - mondayOffset);
  const startKey = formatLocalDateKey(cursor);

  const last = parseLocalDateKey(`${year}-12-31`);
  const lastOffset = (last.getDay() + 6) % 7;
  cursor.setTime(last.getTime());
  cursor.setDate(cursor.getDate() + (6 - lastOffset));
  const endKey = formatLocalDateKey(cursor);

  const weeks: LocalDateKey[][] = [];
  let weekStart = startKey;
  while (weekStart <= endKey) {
    const week: LocalDateKey[] = [];
    for (let day = 0; day < 7; day += 1) {
      const date = parseLocalDateKey(weekStart);
      date.setDate(date.getDate() + day);
      week.push(formatLocalDateKey(date));
    }
    weeks.push(week);
    const next = parseLocalDateKey(weekStart);
    next.setDate(next.getDate() + 7);
    weekStart = formatLocalDateKey(next);
  }

  const monthLabels = Array.from({ length: 12 }, (_, index) => {
    const month = index + 1;
    const firstOfMonth = `${year}-${String(month).padStart(2, "0")}-01`;
    return {
      month,
      weekIndex: Math.floor(calendarDayDifference(firstOfMonth, startKey) / 7),
    };
  }).filter((label) => label.weekIndex >= 0 && label.weekIndex < weeks.length);

  return { year, weeks, monthLabels };
}

export function isDateInYear(date: LocalDateKey, year: number): boolean {
  return yearFromDateKey(date) === year;
}

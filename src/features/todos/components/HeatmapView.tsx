import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  endOfYear,
  formatDisplayDate,
  isFutureDateKey,
  startOfYear,
  yearFromDateKey,
} from "../date";
import {
  buildHeatmapYear,
  heatmapGridTemplate,
  heatmapLevelClass,
  heatmapMonthLabelColumn,
  isDateInYear,
  summarizeHeatmapDays,
} from "../heatmap";
import { useHeatmap } from "../useHeatmap";
import { useLocalDate } from "../useLocalDate";
import { useTodayTodos } from "../useTodayTodos";
import { DayDetailPanel } from "./DayDetailPanel";
import { openMainToday } from "../../windows/api";

export function HeatmapView() {
  const { t, i18n } = useTranslation();
  const today = useLocalDate();
  const [year, setYear] = useState(() => yearFromDateKey(today));
  const [selectedDate, setSelectedDate] = useState(today);
  const [hoveredDate, setHoveredDate] = useState<string | null>(null);
  const previousToday = useRef(today);
  const matrix = useMemo(() => buildHeatmapYear(year), [year]);
  const { days, loading, error } = useHeatmap(startOfYear(year), endOfYear(year));
  const dayByDate = useMemo(() => new Map(days.map((day) => [day.date, day])), [days]);
  const selected = useTodayTodos(selectedDate);
  const summary = useMemo(() => summarizeHeatmapDays(days), [days]);
  const maxMonthlyCompleted = Math.max(1, ...summary.monthlyCompleted);

  useEffect(() => {
    if (previousToday.current !== today) {
      const oldToday = previousToday.current;
      setSelectedDate((current) => (current === oldToday ? today : current));
      setYear((current) =>
        current === yearFromDateKey(oldToday) ? yearFromDateKey(today) : current,
      );
      previousToday.current = today;
    }
    setHoveredDate(null);
  }, [today]);

  const weekdays = useMemo(() => {
    const formatter = new Intl.DateTimeFormat(i18n.language, { weekday: "short" });
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(2024, 0, 1 + index);
      return formatter.format(date);
    });
  }, [i18n.language]);

  const monthLabels = useMemo(
    () =>
      Array.from({ length: 12 }, (_, index) =>
        new Intl.DateTimeFormat(i18n.language, { month: "short" }).format(new Date(year, index, 1)),
      ),
    [i18n.language, year],
  );

  const hovered = hoveredDate ? dayByDate.get(hoveredDate) : undefined;
  const selectYear = (next: number) => {
    setHoveredDate(null);
    setYear(next);
    setSelectedDate(next === yearFromDateKey(today) ? today : `${next}-01-01`);
  };

  const metrics = [
    { label: t("heatmap.summaryCompleted"), value: summary.completed },
    { label: t("heatmap.summaryMissed"), value: summary.missed },
    { label: t("heatmap.summaryCancelled"), value: summary.cancelled },
    { label: t("heatmap.summaryJournals"), value: summary.journalDays },
  ];

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 overflow-y-auto p-4">
      <header className="flex flex-wrap items-end justify-between gap-3 rounded-xl border border-paper-deep/40 bg-paper/55 px-4 py-2.5 backdrop-blur-[1px]">
        <div>
          <h1 className="font-display text-[20px] font-semibold tracking-wide text-ink">
            {t("heatmap.title")}
          </h1>
          <p className="mt-0.5 text-[10px] text-ink-faint">{t("heatmap.subtitle")}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => selectYear(year - 1)}
            className="rounded-lg border border-paper-deep/40 bg-cloud/60 px-2.5 py-1.5 text-[11px] text-ink-faint hover:text-bamboo"
            aria-label={t("heatmap.previousYear")}
          >
            ‹
          </button>
          <span className="min-w-[72px] text-center font-mono text-[13px] text-ink">
            {t("heatmap.year", { year })}
          </span>
          <button
            type="button"
            onClick={() => selectYear(year + 1)}
            className="rounded-lg border border-paper-deep/40 bg-cloud/60 px-2.5 py-1.5 text-[11px] text-ink-faint hover:text-bamboo"
            aria-label={t("heatmap.nextYear")}
          >
            ›
          </button>
          <button
            type="button"
            onClick={() => {
              setYear(yearFromDateKey(today));
              setSelectedDate(today);
            }}
            className="ml-1 rounded-lg border border-bamboo/25 bg-bamboo-mist/60 px-3 py-1.5 text-[11px] text-bamboo hover:bg-bamboo-mist"
          >
            {t("heatmap.currentYear")}
          </button>
        </div>
      </header>

      <div className="grid min-h-0 flex-1 items-start grid-cols-[minmax(0,1fr)_360px] gap-4 max-[1100px]:grid-cols-1">
        <div className="min-w-0 space-y-3">
          <section className="min-w-0 self-start rounded-xl border border-paper-deep/40 bg-paper/55 p-3 backdrop-blur-[1px]">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-ink-ghost">
              <span className="min-h-[16px]">
                {hovered
                  ? t("heatmap.tooltip", {
                      date: formatDisplayDate(hovered.date, i18n.language),
                      completed: hovered.completedCount,
                      incomplete: hovered.incompleteDaily + hovered.incompleteTemporary,
                      missed: hovered.missedDaily + hovered.missedTemporary,
                      cancelled: hovered.cancelledTemporary,
                      journal: hovered.hasJournal
                        ? t("heatmap.hasJournal")
                        : t("heatmap.noJournal"),
                    })
                  : t("heatmap.subtitle")}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <span className="flex items-center gap-1">
                  <span className="heatmap-marker heatmap-marker-pending heatmap-marker-inline" />
                  {t("heatmap.markerPending")}
                </span>
                <span className="flex items-center gap-1">
                  <span className="heatmap-marker heatmap-marker-missed heatmap-marker-inline" />
                  {t("heatmap.markerMissed")}
                </span>
                <span className="flex items-center gap-1">
                  <span className="heatmap-marker heatmap-marker-cancelled heatmap-marker-inline" />
                  {t("heatmap.markerCancelled")}
                </span>
                <span className="flex items-center gap-1">
                  <span className="heatmap-marker heatmap-marker-journal heatmap-marker-inline" />
                  {t("heatmap.markerJournal")}
                </span>
              </div>
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-end gap-1.5 text-[10px] text-ink-ghost">
              <span>{t("heatmap.less")}</span>
              {([0, 1, 2, 3, 4] as const).map((level) => (
                <span
                  key={level}
                  className={`h-3 w-3 rounded-[2px] border border-black/5 ${heatmapLevelClass(level)}`}
                />
              ))}
              <span>{t("heatmap.more")}</span>
            </div>

            <div className="mt-1 min-w-0">
              <div
                className="mb-1 grid gap-[2px]"
                style={{ gridTemplateColumns: heatmapGridTemplate(matrix.weeks.length) }}
              >
                <span />
                {matrix.monthLabels.map((label, index) => (
                  <span
                    key={label.month}
                    className="truncate text-[9px] leading-none text-ink-ghost"
                    style={{
                      gridColumn: heatmapMonthLabelColumn(
                        label.weekIndex,
                        matrix.monthLabels[index + 1]?.weekIndex ?? matrix.weeks.length,
                        matrix.weeks.length,
                      ),
                    }}
                  >
                    {monthLabels[label.month - 1]}
                  </span>
                ))}
              </div>
              <div
                className="grid gap-[2px]"
                style={{ gridTemplateColumns: heatmapGridTemplate(matrix.weeks.length) }}
              >
                <div className="grid grid-rows-7 gap-[2px]">
                  {weekdays.map((weekday, index) => (
                    <span
                      key={`${weekday}-${index}`}
                      className="flex min-w-0 items-center text-[8px] leading-none text-ink-ghost"
                    >
                      {weekday}
                    </span>
                  ))}
                </div>
                {matrix.weeks.map((week) => (
                  <div key={week[0]} className="grid gap-[2px]">
                    {week.map((date, dayIndex) => {
                      if (!isDateInYear(date, year)) {
                        return (
                          <span
                            key={`${date}-${dayIndex}`}
                            className="aspect-square w-full min-w-0"
                            aria-hidden="true"
                          />
                        );
                      }
                      const day = dayByDate.get(date);
                      const level = day?.level ?? 0;
                      const future = isFutureDateKey(date, today);
                      const isSelected = date === selectedDate;
                      const incomplete =
                        (day?.incompleteDaily ?? 0) + (day?.incompleteTemporary ?? 0);
                      const missed = (day?.missedDaily ?? 0) + (day?.missedTemporary ?? 0);
                      const cancelled = day?.cancelledTemporary ?? 0;
                      const journal = day?.hasJournal
                        ? t("heatmap.hasJournal")
                        : t("heatmap.noJournal");
                      const label = t("heatmap.cellLabel", {
                        date: formatDisplayDate(date, i18n.language),
                        completed: day?.completedCount ?? 0,
                        incomplete,
                        missed,
                        cancelled,
                        journal,
                      });
                      return (
                        <button
                          key={date}
                          type="button"
                          disabled={future}
                          onClick={() => setSelectedDate(date)}
                          onMouseEnter={() => setHoveredDate(date)}
                          onMouseLeave={() => setHoveredDate(null)}
                          onFocus={() => setHoveredDate(date)}
                          onBlur={() => setHoveredDate(null)}
                          aria-label={label}
                          aria-pressed={isSelected}
                          title={label}
                          className={`heatmap-cell relative aspect-square w-full min-w-0 rounded-[2px] border border-black/5 transition-[filter] hover:brightness-95 focus:brightness-95 disabled:cursor-default disabled:opacity-30 ${heatmapLevelClass(level)} ${
                            isSelected ? "heatmap-cell-selected" : ""
                          }`}
                        >
                          {incomplete > 0 && (
                            <span className="heatmap-marker heatmap-marker-pending" />
                          )}
                          {missed > 0 && <span className="heatmap-marker heatmap-marker-missed" />}
                          {cancelled > 0 && (
                            <span className="heatmap-marker heatmap-marker-cancelled" />
                          )}
                          {day?.hasJournal && (
                            <span className="heatmap-marker heatmap-marker-journal" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>

            {loading && days.length === 0 && (
              <p className="mt-2 text-[11px] text-ink-ghost">{t("common.loading")}</p>
            )}
            {error && <p className="mt-2 text-[11px] text-red-500">{error}</p>}
          </section>

          <section className="rounded-xl border border-paper-deep/40 bg-paper/55 p-3 backdrop-blur-[1px]">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-[14px] font-medium text-ink">
                {t("heatmap.summaryTitle")}
              </h2>
              <span className="font-mono text-[11px] text-ink-ghost">
                {t("heatmap.year", { year })}
              </span>
            </div>
            <div className="mt-2 grid grid-cols-4 gap-2">
              {metrics.map((metric) => (
                <div key={metric.label} className="rounded-lg bg-cloud/45 px-2 py-1.5">
                  <div className="font-mono text-[16px] tabular-nums text-ink">{metric.value}</div>
                  <div className="truncate text-[9px] text-ink-ghost" title={metric.label}>
                    {metric.label}
                  </div>
                </div>
              ))}
            </div>
            <div
              className="mt-3 grid grid-cols-12 gap-1"
              aria-label={t("heatmap.monthlyCompleted")}
            >
              {summary.monthlyCompleted.map((count, index) => (
                <div
                  key={monthLabels[index]}
                  className="flex min-w-0 flex-col items-center gap-1"
                  data-heatmap-month={index + 1}
                  data-heatmap-month-count={count}
                  title={t("heatmap.monthlyCompletion", {
                    month: monthLabels[index],
                    completed: count,
                  })}
                >
                  <div className="flex h-9 w-full items-end justify-center rounded-sm bg-paper-deep/10">
                    {count > 0 ? (
                      <div
                        className="w-2.5 rounded-sm bg-bamboo/75"
                        data-heatmap-month-bar="filled"
                        style={{ height: `${Math.max(8, (count / maxMonthlyCompleted) * 100)}%` }}
                      />
                    ) : (
                      <div className="h-px w-2.5 bg-paper-deep/45" data-heatmap-month-bar="empty" />
                    )}
                  </div>
                  <span className="max-w-full truncate text-[8px] leading-none text-ink-faint">
                    {monthLabels[index]}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="h-[clamp(360px,calc(100dvh-250px),520px)] min-h-0 max-[1100px]:h-[520px]">
          <DayDetailPanel
            date={selectedDate}
            today={today}
            day={selected.day}
            loading={selected.loading}
            error={selected.error}
            onOpenToday={
              selectedDate === today
                ? undefined
                : () => {
                    void openMainToday().catch(() => undefined);
                  }
            }
          />
        </div>
      </div>
    </div>
  );
}

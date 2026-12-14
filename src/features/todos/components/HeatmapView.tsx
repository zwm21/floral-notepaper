import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  endOfYear,
  formatDisplayDate,
  isFutureDateKey,
  startOfYear,
  yearFromDateKey,
} from "../date";
import { buildHeatmapYear, heatmapLevelClass, isDateInYear } from "../heatmap";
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

  const hovered = hoveredDate ? dayByDate.get(hoveredDate) : undefined;
  const selectYear = (next: number) => {
    setYear(next);
    setSelectedDate(next === yearFromDateKey(today) ? today : `${next}-01-01`);
  };

  return (
    <div className="flex h-full min-h-0 flex-col gap-4 overflow-y-auto p-5">
      <header className="flex flex-wrap items-end justify-between gap-4 rounded-xl border border-paper-deep/40 bg-paper/55 px-5 py-4 backdrop-blur-[1px]">
        <div>
          <h1 className="font-display text-[24px] font-semibold tracking-wide text-ink">
            {t("heatmap.title")}
          </h1>
          <p className="mt-1 text-[12px] text-ink-ghost">{t("heatmap.subtitle")}</p>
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

      <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_360px] gap-4 max-[1180px]:grid-cols-1">
        <section className="flex min-h-[320px] min-w-0 flex-col rounded-xl border border-paper-deep/40 bg-paper/55 p-4 backdrop-blur-[1px]">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-ghost">
            <span>
              {hovered
                ? t("heatmap.tooltip", {
                    date: formatDisplayDate(hovered.date, i18n.language),
                    completed: hovered.completedCount,
                    incomplete: hovered.incompleteDaily + hovered.incompleteTemporary,
                    cancelled: hovered.cancelledTemporary,
                    journal: hovered.hasJournal ? t("heatmap.hasJournal") : t("heatmap.noJournal"),
                  })
                : t("heatmap.subtitle")}
            </span>
            <div className="flex items-center gap-1.5">
              <span>{t("heatmap.less")}</span>
              {([0, 1, 2, 3, 4] as const).map((level) => (
                <span
                  key={level}
                  className={`h-3 w-3 rounded-[3px] border border-black/5 ${heatmapLevelClass(level)}`}
                />
              ))}
              <span>{t("heatmap.more")}</span>
            </div>
          </div>

          <div className="min-w-0 flex-1 overflow-x-auto pb-2">
            <div className="relative min-w-max">
              <div className="relative ml-8 h-5" style={{ width: matrix.weeks.length * 18 }}>
                {matrix.monthLabels.map((label) => (
                  <span
                    key={label.month}
                    className="absolute text-[10px] text-ink-ghost"
                    style={{ left: label.weekIndex * 18 }}
                  >
                    {new Intl.DateTimeFormat(i18n.language, { month: "short" }).format(
                      new Date(year, label.month - 1, 1),
                    )}
                  </span>
                ))}
              </div>
              <div className="flex gap-1">
                <div className="mr-1 flex w-7 flex-col gap-1">
                  {weekdays.map((weekday, index) => (
                    <span
                      key={`${weekday}-${index}`}
                      className="flex h-[14px] items-center text-[9px] text-ink-ghost"
                    >
                      {weekday}
                    </span>
                  ))}
                </div>
                {matrix.weeks.map((week) => (
                  <div key={week[0]} className="flex flex-col gap-1">
                    {week.map((date, dayIndex) => {
                      if (!isDateInYear(date, year)) {
                        return <span key={`${date}-${dayIndex}`} className="h-[14px] w-[14px]" />;
                      }
                      const day = dayByDate.get(date);
                      const level = day?.level ?? 0;
                      const future = isFutureDateKey(date, today);
                      const selected = date === selectedDate;
                      const incomplete =
                        (day?.incompleteDaily ?? 0) + (day?.incompleteTemporary ?? 0);
                      const cancelled = day?.cancelledTemporary ?? 0;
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
                          aria-label={date}
                          aria-pressed={selected}
                          title={date}
                          className={`heatmap-cell relative h-[14px] w-[14px] rounded-[3px] border border-black/5 transition-transform hover:scale-125 focus:scale-125 disabled:cursor-default disabled:opacity-30 ${heatmapLevelClass(level)} ${
                            selected ? "heatmap-cell-selected" : ""
                          }`}
                        >
                          {incomplete > 0 && (
                            <span className="heatmap-marker heatmap-marker-pending" />
                          )}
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
          </div>

          {loading && days.length === 0 && (
            <p className="text-[12px] text-ink-ghost">{t("common.loading")}</p>
          )}
          {error && <p className="text-[12px] text-red-500">{error}</p>}
        </section>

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
  );
}

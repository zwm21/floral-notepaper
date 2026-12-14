import { useTranslation } from "react-i18next";
import { MarkdownPreviewLazy as MarkdownPreview } from "../../markdown/MarkdownPreviewLazy";
import { formatDisplayDate, formatShortDate, isPastDateKey } from "../date";
import type { DayView } from "../types";
import { TodoCheckRow } from "./TodoCheckRow";

interface DayDetailPanelProps {
  date: string;
  today: string;
  day: DayView | null;
  loading: boolean;
  error: string | null;
  onOpenToday?: () => void;
}

export function DayDetailPanel({
  date,
  today,
  day,
  loading,
  error,
  onOpenToday,
}: DayDetailPanelProps) {
  const { t, i18n } = useTranslation();
  const readOnly = isPastDateKey(date, today);
  const completedDaily = day?.daily.filter((item) => item.completed) ?? [];
  const missedDaily = day?.daily.filter((item) => item.missed) ?? [];
  const incompleteDaily = day?.daily.filter((item) => !item.completed && !item.missed) ?? [];
  const completedTemporary = day?.temporary.filter((item) => item.status === "completed") ?? [];
  const missedTemporary = day?.temporary.filter((item) => item.status === "missed") ?? [];
  const incompleteTemporary = day?.temporary.filter((item) => item.status === "pending") ?? [];
  const cancelledTemporary = day?.temporary.filter((item) => item.status === "cancelled") ?? [];

  return (
    <section className="flex h-full min-h-0 flex-col rounded-xl border border-paper-deep/40 bg-paper/55 backdrop-blur-[1px]">
      <header className="border-b border-paper-deep/30 px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-[15px] font-medium text-ink">
            {formatDisplayDate(date, i18n.language)}
          </h2>
          {readOnly && (
            <span className="rounded bg-paper-warm px-2 py-0.5 text-[10px] text-ink-faint">
              {t("heatmap.readOnly")}
            </span>
          )}
        </div>
        <p className="mt-1 font-mono text-[11px] text-bamboo">
          {t("todos.completed", {
            completed: day?.completedCount ?? 0,
            total: day?.totalCount ?? 0,
          })}
        </p>
      </header>

      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4">
        {error && <p className="text-[12px] text-red-500">{error}</p>}
        {loading && !day && <p className="text-[12px] text-ink-ghost">{t("common.loading")}</p>}

        {completedDaily.length + completedTemporary.length > 0 && (
          <div>
            <h3 className="mb-2 text-[11px] font-medium tracking-wide text-bamboo">
              {t("heatmap.completedDaily")} / {t("heatmap.completedTemporary")}
            </h3>
            <div className="space-y-2">
              {completedDaily.map((item) => (
                <TodoCheckRow
                  key={`daily-${item.todo.id}`}
                  title={item.title}
                  checked
                  disabled
                  onToggle={() => undefined}
                />
              ))}
              {completedTemporary.map((item) => (
                <TodoCheckRow
                  key={`temporary-${item.todo.id}`}
                  title={item.title}
                  checked
                  disabled
                  onToggle={() => undefined}
                />
              ))}
            </div>
          </div>
        )}

        {missedDaily.length + missedTemporary.length > 0 && (
          <div>
            <h3 className="mb-2 text-[11px] font-medium tracking-wide text-red-500">
              {t("heatmap.missedDaily")} / {t("heatmap.missedTemporary")}
            </h3>
            <div className="space-y-2">
              {missedDaily.map((item) => (
                <TodoCheckRow
                  key={`daily-${item.todo.id}`}
                  title={item.title}
                  checked={false}
                  missed
                  disabled
                  onToggle={() => undefined}
                />
              ))}
              {missedTemporary.map((item) => (
                <TodoCheckRow
                  key={`temporary-${item.todo.id}`}
                  title={item.title}
                  checked={false}
                  missed
                  disabled
                  onToggle={() => undefined}
                />
              ))}
            </div>
          </div>
        )}

        {incompleteDaily.length + incompleteTemporary.length > 0 && (
          <div>
            <h3 className="mb-2 text-[11px] font-medium tracking-wide text-ink-faint">
              {t("heatmap.incompleteDaily")} / {t("heatmap.incompleteTemporary")}
            </h3>
            <div className="space-y-2">
              {incompleteDaily.map((item) => (
                <TodoCheckRow
                  key={`daily-${item.todo.id}`}
                  title={item.title}
                  checked={false}
                  disabled
                  onToggle={() => undefined}
                />
              ))}
              {incompleteTemporary.map((item) => (
                <TodoCheckRow
                  key={`temporary-${item.todo.id}`}
                  title={item.title}
                  checked={false}
                  disabled
                  onToggle={() => undefined}
                  meta={
                    item.rolledDays > 0 ? (
                      <span>
                        {t("todos.rolledDays", { count: item.rolledDays })} ·{" "}
                        {t("todos.rolledFrom", { date: formatShortDate(item.todo.createdDate) })}
                      </span>
                    ) : undefined
                  }
                />
              ))}
            </div>
          </div>
        )}

        {cancelledTemporary.length > 0 && (
          <div>
            <h3 className="mb-2 text-[11px] font-medium tracking-wide text-red-400">
              {t("heatmap.cancelledTemporary")}
            </h3>
            <div className="space-y-2">
              {cancelledTemporary.map((item) => (
                <TodoCheckRow
                  key={`temporary-${item.todo.id}`}
                  title={item.title}
                  checked={false}
                  disabled
                  cancelled
                  onToggle={() => undefined}
                />
              ))}
            </div>
          </div>
        )}

        <div>
          <h3 className="mb-2 text-[11px] font-medium tracking-wide text-ink-faint">
            {t("journal.title")}
          </h3>
          {day?.journal ? (
            <div className="rounded-lg border border-paper-deep/30 bg-cloud/45 p-3">
              <MarkdownPreview content={day.journal} fontSize={13} renderHtml={false} />
            </div>
          ) : (
            <p className="text-[12px] text-ink-ghost">{t("journal.empty")}</p>
          )}
        </div>

        {!day?.daily.length && !day?.temporary.length && !day?.journal && !loading && (
          <p className="py-8 text-center text-[12px] text-ink-ghost">{t("heatmap.empty")}</p>
        )}
      </div>

      {readOnly && onOpenToday && (
        <div className="border-t border-paper-deep/30 p-3">
          <button
            type="button"
            onClick={onOpenToday}
            className="w-full rounded-lg bg-bamboo px-3 py-2 text-[11px] font-medium text-cloud hover:bg-bamboo-light"
          >
            {t("heatmap.openToday")}
          </button>
        </div>
      )}
    </section>
  );
}

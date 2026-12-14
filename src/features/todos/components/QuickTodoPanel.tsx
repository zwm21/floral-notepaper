import { useState } from "react";
import type { RefObject } from "react";
import { useTranslation } from "react-i18next";
import { showToast } from "../../../components/Toast";
import { SlidingButtonGroup } from "../../../components/SlidingButtonGroup";
import { getErrorMessage } from "../../notes/api";
import {
  createDailyTodo,
  createTemporaryTodo,
  setDailyTodoCompleted,
  setTemporaryTodoStatus,
} from "../api";
import type { TodoKind } from "../types";
import { useTodayTodos } from "../useTodayTodos";
import { TodoCheckRow } from "./TodoCheckRow";

interface QuickTodoPanelProps {
  date: string;
  inputRef: RefObject<HTMLInputElement | null>;
}

export function QuickTodoPanel({ date, inputRef }: QuickTodoPanelProps) {
  const { t } = useTranslation();
  const { day, loading, error, refresh } = useTodayTodos(date);
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<TodoKind>("temporary");
  const [busyId, setBusyId] = useState<string | null>(null);

  const run = async (id: string, action: () => Promise<unknown>) => {
    setBusyId(id);
    try {
      await action();
      await refresh();
      return true;
    } catch (cause) {
      showToast(getErrorMessage(cause));
      return false;
    } finally {
      setBusyId(null);
    }
  };

  const handleAdd = async () => {
    const nextTitle = title.trim();
    if (!nextTitle) return;
    const ok = await run("new", () =>
      kind === "daily" ? createDailyTodo(nextTitle) : createTemporaryTodo(nextTitle),
    );
    if (ok) setTitle("");
    inputRef.current?.focus();
  };

  const pendingDaily = day?.daily.filter((item) => !item.completed && !item.missed) ?? [];
  const pendingTemporary = day?.temporary.filter((item) => item.status === "pending") ?? [];

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 px-4 pb-3 pt-3">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-[14px] font-medium text-ink">
          {t("notepad.quickTodo.title")}
        </h2>
        <span className="font-mono text-[11px] text-bamboo">
          {t("todos.completed", {
            completed: day?.completedCount ?? 0,
            total: day?.totalCount ?? 0,
          })}
        </span>
      </div>

      <div className="flex flex-col gap-2">
        <input
          ref={inputRef}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              void handleAdd();
            }
          }}
          placeholder={t("notepad.quickTodo.placeholder")}
          className="h-9 min-w-0 flex-1 rounded-lg border border-paper-deep/40 bg-cloud/70 px-3 text-[12px] text-ink placeholder:text-ink-ghost/60 focus:border-bamboo/40"
        />
        <SlidingButtonGroup
          options={[
            { value: "temporary" as const, label: t("notepad.quickTodo.temporary") },
            { value: "daily" as const, label: t("notepad.quickTodo.daily") },
          ]}
          value={kind}
          onChange={setKind}
          className="w-full shrink-0"
          buttonClassName="h-6"
        />
      </div>
      <p className="text-[10px] text-ink-ghost">{t("notepad.quickTodo.hint")}</p>

      {error && <p className="text-[11px] text-red-500">{error}</p>}
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto">
        {pendingDaily.map((item) => (
          <TodoCheckRow
            key={item.todo.id}
            title={item.title}
            kind="daily"
            id={item.todo.id}
            date={date}
            checked={false}
            disabled={busyId === item.todo.id}
            onToggle={() =>
              void run(item.todo.id, () => setDailyTodoCompleted(item.todo.id, date, true))
            }
          />
        ))}
        {pendingTemporary.map((item) => (
          <TodoCheckRow
            key={item.todo.id}
            title={item.title}
            kind="temporary"
            id={item.todo.id}
            date={date}
            checked={false}
            disabled={busyId === item.todo.id}
            meta={
              item.rolledDays > 0 ? (
                <span>{t("todos.rolledDays", { count: item.rolledDays })}</span>
              ) : undefined
            }
            onToggle={() =>
              void run(item.todo.id, () => setTemporaryTodoStatus(item.todo.id, "completed"))
            }
          />
        ))}
        {!loading && pendingDaily.length === 0 && pendingTemporary.length === 0 && (
          <p className="py-8 text-center text-[12px] text-ink-ghost">
            {t("notepad.quickTodo.empty")}
          </p>
        )}
      </div>
    </div>
  );
}

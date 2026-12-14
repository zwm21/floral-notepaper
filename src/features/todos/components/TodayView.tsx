import { useState } from "react";
import { useTranslation } from "react-i18next";
import { showToast } from "../../../components/Toast";
import { SlidingButtonGroup } from "../../../components/SlidingButtonGroup";
import { getErrorMessage } from "../../notes/api";
import {
  createDailyTodo,
  createTemporaryTodo,
  deleteTemporaryTodo,
  reorderTodos,
  setDailyTodoCompleted,
  setDailyTodoMissed,
  setTemporaryTodoStatus,
  stopDailyTodo,
  updateDailyTodo,
  updateTemporaryTodo,
} from "../api";
import { formatDisplayDate, formatShortDate } from "../date";
import type { TodoKind } from "../types";
import { dailyTodoStatus, partitionTodoItems, temporaryTodoStatus } from "../todoState";
import { useTodoPointerReorder } from "../useTodoPointerReorder";
import { useTodayTodos } from "../useTodayTodos";
import { JournalEditor } from "./JournalEditor";
import { TodoCheckRow } from "./TodoCheckRow";

interface TodayViewProps {
  date: string;
}

interface ConfirmState {
  kind: TodoKind;
  id: string;
  action: "stop" | "delete";
}

export function TodayView({ date }: TodayViewProps) {
  const { t, i18n } = useTranslation();
  const { day, loading, error, refresh } = useTodayTodos(date);
  const [newTitle, setNewTitle] = useState("");
  const [newKind, setNewKind] = useState<TodoKind>("temporary");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ kind: TodoKind; id: string } | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);

  const run = async (id: string, action: () => Promise<unknown>) => {
    setBusyId(id);
    try {
      await action();
      setConfirm(null);
      await refresh();
    } catch (cause) {
      showToast(getErrorMessage(cause), "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleAdd = async () => {
    const title = newTitle.trim();
    if (!title) return;
    setBusyId("new");
    try {
      if (newKind === "daily") await createDailyTodo(title);
      else await createTemporaryTodo(title);
      setNewTitle("");
      await refresh();
    } catch (cause) {
      showToast(getErrorMessage(cause), "error");
    } finally {
      setBusyId(null);
    }
  };

  const startEdit = (kind: TodoKind, id: string, title: string) => {
    setEditing({ kind, id });
    setEditTitle(title);
    setConfirm(null);
  };

  const saveEdit = async () => {
    if (!editing || !editTitle.trim()) return;
    await run(editing.id, async () => {
      if (editing.kind === "daily") await updateDailyTodo(editing.id, editTitle);
      else await updateTemporaryTodo(editing.id, editTitle);
    });
    setEditing(null);
  };

  const progress = day && day.totalCount > 0 ? (day.completedCount / day.totalCount) * 100 : 0;

  const handleReorder = async (kind: TodoKind, ids: string[]) => {
    try {
      await reorderTodos(kind, ids);
      await refresh();
      return true;
    } catch (cause) {
      showToast(getErrorMessage(cause), "error");
      return false;
    }
  };

  const dailyGroups = partitionTodoItems(day?.daily ?? [], dailyTodoStatus);
  const dailySortItems = [...dailyGroups.pending, ...dailyGroups.processed].map((item) => ({
    id: item.todo.id,
    status: dailyTodoStatus(item),
    item,
  }));
  const dailyReorder = useTodoPointerReorder({
    items: dailySortItems,
    disabled: busyId !== null,
    onReorder: (ids) => handleReorder("daily", ids),
  });

  const temporaryGroups = partitionTodoItems(day?.temporary ?? [], (item) =>
    temporaryTodoStatus(item.status),
  );
  const temporarySortItems = [...temporaryGroups.pending, ...temporaryGroups.processed].map(
    (item) => ({
      id: item.todo.id,
      status: temporaryTodoStatus(item.status),
      item,
    }),
  );
  const temporaryReorder = useTodoPointerReorder({
    items: temporarySortItems,
    disabled: busyId !== null,
    onReorder: (ids) => handleReorder("temporary", ids),
  });

  return (
    <div
      className="grid h-full min-h-0 grid-cols-[minmax(0,1fr)_320px] gap-4 overflow-y-auto p-5 max-[1100px]:grid-cols-1"
      data-todo-scroll
    >
      <section className="flex min-w-0 flex-col gap-4">
        <header className="rounded-xl border border-paper-deep/40 bg-paper/55 px-5 py-4 backdrop-blur-[1px]">
          <div>
            <p className="text-[11px] tracking-wide text-bamboo">
              {formatDisplayDate(date, i18n.language)}
            </p>
            <h1 className="mt-1 font-display text-[24px] font-semibold tracking-wide text-ink">
              {t("todos.title")}
            </h1>
            <p className="mt-1 text-[12px] text-ink-ghost">{t("todos.subtitle")}</p>
          </div>
          <div className="mt-4 flex items-center gap-3">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-paper-deep/50">
              <div
                className="h-full rounded-full bg-gradient-to-r from-bamboo to-bamboo-light transition-[width] duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
            <span className="shrink-0 font-mono text-[12px] tabular-nums text-bamboo">
              {t("todos.completed", {
                completed: day?.completedCount ?? 0,
                total: day?.totalCount ?? 0,
              })}
            </span>
          </div>
        </header>

        {error && (
          <div className="rounded-lg border border-red-400/30 bg-danger-bg px-4 py-2 text-[12px] text-red-500">
            {error}
          </div>
        )}

        <div className="rounded-xl border border-paper-deep/40 bg-paper/55 p-4 backdrop-blur-[1px]">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <input
              value={newTitle}
              onChange={(event) => setNewTitle(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") void handleAdd();
              }}
              placeholder={t("todos.titlePlaceholder")}
              className="h-9 min-w-0 flex-1 rounded-lg border border-paper-deep/40 bg-cloud/70 px-3 text-[12px] text-ink placeholder:text-ink-ghost/60 focus:border-bamboo/40"
            />
            <SlidingButtonGroup
              options={[
                { value: "temporary" as const, label: t("todos.temporary") },
                { value: "daily" as const, label: t("todos.daily") },
              ]}
              value={newKind}
              onChange={setNewKind}
              className="w-[180px] shrink-0"
            />
            <button
              type="button"
              onClick={() => void handleAdd()}
              disabled={!newTitle.trim() || busyId === "new"}
              className="h-9 shrink-0 rounded-lg bg-bamboo px-4 text-[12px] font-medium text-cloud transition-colors hover:bg-bamboo-light disabled:cursor-default disabled:opacity-40"
            >
              {t("todos.add")}
            </button>
          </div>
        </div>

        <section className="rounded-xl border border-paper-deep/40 bg-paper/45 p-4 backdrop-blur-[1px]">
          <div className="mb-3">
            <h2 className="font-display text-[16px] font-medium text-ink">
              {t("todos.dailyTitle")}
            </h2>
            <p className="mt-0.5 text-[11px] text-ink-ghost">{t("todos.dailyDescription")}</p>
          </div>
          <div className="flex flex-col gap-2" data-todo-list="daily">
            {dailyReorder.items.length ? (
              dailyReorder.items.map(({ item }) => {
                const isEditing = editing?.kind === "daily" && editing.id === item.todo.id;
                const isConfirm = confirm?.kind === "daily" && confirm.id === item.todo.id;
                return (
                  <div key={item.todo.id}>
                    <TodoCheckRow
                      title={item.title}
                      kind="daily"
                      id={item.todo.id}
                      date={date}
                      checked={item.completed}
                      missed={item.missed}
                      disabled={busyId === item.todo.id}
                      meta={item.missed ? <span>{t("todos.missedToday")}</span> : undefined}
                      dragProps={dailyReorder.getDragProps(item.todo.id)}
                      dropIndicator={dailyReorder.getDropIndicator(item.todo.id)}
                      onToggle={() => {
                        if (dailyReorder.shouldSuppressClick()) return;
                        void run(item.todo.id, () =>
                          setDailyTodoCompleted(item.todo.id, date, !item.completed),
                        );
                      }}
                      actions={
                        isEditing ? (
                          <>
                            <input
                              value={editTitle}
                              onChange={(event) => setEditTitle(event.target.value)}
                              onKeyDown={(event) => {
                                if (event.key === "Enter") void saveEdit();
                                if (event.key === "Escape") setEditing(null);
                              }}
                              className="w-40 rounded border border-bamboo/30 bg-cloud px-2 py-1 text-[12px] text-ink"
                              autoFocus
                            />
                            <button
                              type="button"
                              onClick={() => void saveEdit()}
                              className="cursor-pointer text-[11px] text-bamboo hover:text-bamboo-light"
                            >
                              {t("todos.save")}
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditing(null)}
                              className="cursor-pointer text-[11px] text-ink-ghost hover:text-ink-soft"
                            >
                              {t("common.cancel")}
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                void run(item.todo.id, () =>
                                  setDailyTodoMissed(item.todo.id, date, !item.missed),
                                )
                              }
                              className="cursor-pointer px-1 text-[11px] text-red-500 hover:text-red-600"
                            >
                              {item.missed ? t("todos.restoreMissed") : t("todos.markMissed")}
                            </button>
                            <button
                              type="button"
                              onClick={() => startEdit("daily", item.todo.id, item.title)}
                              className="cursor-pointer px-1 text-[11px] text-ink-ghost hover:text-bamboo"
                            >
                              {t("todos.edit")}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirm({ kind: "daily", id: item.todo.id, action: "stop" })
                              }
                              className="cursor-pointer px-1 text-[11px] text-ink-ghost hover:text-red-500"
                            >
                              {t("todos.stopDaily")}
                            </button>
                          </>
                        )
                      }
                    />
                    {isConfirm && (
                      <div className="mt-1 flex flex-wrap items-center gap-2 rounded-lg bg-danger-bg/70 px-3 py-2 text-[11px] text-red-500">
                        <span className="flex-1">{t("todos.confirmStopDaily")}</span>
                        <button
                          type="button"
                          onClick={() => void run(item.todo.id, () => stopDailyTodo(item.todo.id))}
                          className="cursor-pointer font-medium hover:text-red-600"
                        >
                          {t("todos.confirm")}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirm(null)}
                          className="cursor-pointer text-ink-faint hover:text-ink-soft"
                        >
                          {t("common.cancel")}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            ) : (
              <p className="py-5 text-center text-[12px] text-ink-ghost">{t("todos.emptyDaily")}</p>
            )}
          </div>
        </section>

        <section className="rounded-xl border border-paper-deep/40 bg-paper/45 p-4 backdrop-blur-[1px]">
          <div className="mb-3">
            <h2 className="font-display text-[16px] font-medium text-ink">
              {t("todos.temporaryTitle")}
            </h2>
            <p className="mt-0.5 text-[11px] text-ink-ghost">{t("todos.temporaryDescription")}</p>
          </div>
          <div className="flex flex-col gap-2" data-todo-list="temporary">
            {temporaryReorder.items.length ? (
              temporaryReorder.items.map(({ item }) => {
                const isEditing = editing?.kind === "temporary" && editing.id === item.todo.id;
                const isConfirm = confirm?.kind === "temporary" && confirm.id === item.todo.id;
                const canDelete =
                  item.todo.createdDate === date &&
                  (item.status === "pending" || item.status === "missed");
                return (
                  <div key={item.todo.id}>
                    <TodoCheckRow
                      title={item.title}
                      kind="temporary"
                      id={item.todo.id}
                      date={date}
                      checked={item.status === "completed"}
                      missed={item.status === "missed"}
                      cancelled={item.status === "cancelled"}
                      disabled={busyId === item.todo.id || item.status === "cancelled"}
                      dragProps={temporaryReorder.getDragProps(item.todo.id)}
                      dropIndicator={temporaryReorder.getDropIndicator(item.todo.id)}
                      meta={
                        <>
                          {item.rolledDays > 0 && (
                            <span className="rounded bg-paper-warm px-1.5 py-0.5 text-bamboo">
                              {t("todos.rolledDays", { count: item.rolledDays })} ·{" "}
                              {t("todos.rolledFrom", {
                                date: formatShortDate(item.todo.createdDate),
                              })}
                            </span>
                          )}
                          {item.status === "completed" && <span>{t("todos.completedToday")}</span>}
                          {item.status === "missed" && <span>{t("todos.missedToday")}</span>}
                          {item.status === "cancelled" && <span>{t("todos.cancelledToday")}</span>}
                        </>
                      }
                      onToggle={() => {
                        if (temporaryReorder.shouldSuppressClick()) return;
                        void run(item.todo.id, () =>
                          setTemporaryTodoStatus(
                            item.todo.id,
                            item.status === "completed" ? "pending" : "completed",
                          ),
                        );
                      }}
                      actions={
                        isEditing ? (
                          <>
                            <input
                              value={editTitle}
                              onChange={(event) => setEditTitle(event.target.value)}
                              onKeyDown={(event) => {
                                if (event.key === "Enter") void saveEdit();
                                if (event.key === "Escape") setEditing(null);
                              }}
                              className="w-40 rounded border border-bamboo/30 bg-cloud px-2 py-1 text-[12px] text-ink"
                              autoFocus
                            />
                            <button
                              type="button"
                              onClick={() => void saveEdit()}
                              className="cursor-pointer text-[11px] text-bamboo hover:text-bamboo-light"
                            >
                              {t("todos.save")}
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditing(null)}
                              className="cursor-pointer text-[11px] text-ink-ghost hover:text-ink-soft"
                            >
                              {t("common.cancel")}
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                void run(item.todo.id, () =>
                                  setTemporaryTodoStatus(
                                    item.todo.id,
                                    item.status === "missed" ? "pending" : "missed",
                                  ),
                                )
                              }
                              className="cursor-pointer px-1 text-[11px] text-red-500 hover:text-red-600"
                            >
                              {item.status === "missed"
                                ? t("todos.restoreMissed")
                                : t("todos.markMissed")}
                            </button>
                            <button
                              type="button"
                              onClick={() => startEdit("temporary", item.todo.id, item.title)}
                              className="cursor-pointer px-1 text-[11px] text-ink-ghost hover:text-bamboo"
                            >
                              {t("todos.edit")}
                            </button>
                            {item.status === "cancelled" ? (
                              <button
                                type="button"
                                onClick={() =>
                                  void run(item.todo.id, () =>
                                    setTemporaryTodoStatus(item.todo.id, "pending"),
                                  )
                                }
                                className="cursor-pointer px-1 text-[11px] text-bamboo hover:text-bamboo-light"
                              >
                                {t("todos.restoreTemporary")}
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  void run(item.todo.id, () =>
                                    setTemporaryTodoStatus(item.todo.id, "cancelled"),
                                  )
                                }
                                className="cursor-pointer px-1 text-[11px] text-ink-ghost hover:text-red-500"
                              >
                                {t("todos.cancelTemporary")}
                              </button>
                            )}
                            {canDelete && (
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirm({
                                    kind: "temporary",
                                    id: item.todo.id,
                                    action: "delete",
                                  })
                                }
                                className="cursor-pointer px-1 text-[11px] text-ink-ghost hover:text-red-500"
                              >
                                {t("todos.delete")}
                              </button>
                            )}
                          </>
                        )
                      }
                    />
                    {isConfirm && (
                      <div className="mt-1 flex flex-wrap items-center gap-2 rounded-lg bg-danger-bg/70 px-3 py-2 text-[11px] text-red-500">
                        <span className="flex-1">{t("todos.confirmDeleteTemporary")}</span>
                        <button
                          type="button"
                          onClick={() =>
                            void run(item.todo.id, () => deleteTemporaryTodo(item.todo.id))
                          }
                          className="cursor-pointer font-medium hover:text-red-600"
                        >
                          {t("todos.confirm")}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirm(null)}
                          className="cursor-pointer text-ink-faint hover:text-ink-soft"
                        >
                          {t("common.cancel")}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            ) : (
              <p className="py-5 text-center text-[12px] text-ink-ghost">
                {t("todos.emptyTemporary")}
              </p>
            )}
          </div>
        </section>
        {loading && !day && (
          <p className="text-center text-[12px] text-ink-ghost">{t("common.loading")}</p>
        )}
      </section>

      <aside className="min-h-[360px]">
        <JournalEditor
          date={date}
          initialContent={day?.journal ?? ""}
          onSaved={() => void refresh()}
        />
      </aside>
    </div>
  );
}

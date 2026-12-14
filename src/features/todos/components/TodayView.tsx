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

type TodoActionIcon = "missed" | "restore" | "edit" | "stop" | "cancel" | "delete";

function TodoActionButton({
  label,
  icon,
  onClick,
  danger = false,
  disabled = false,
}: {
  label: string;
  icon: TodoActionIcon;
  onClick: () => void;
  danger?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className={`flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-bamboo disabled:cursor-default disabled:opacity-40 ${
        danger
          ? "text-ink-faint hover:bg-caution-bg hover:text-caution"
          : "text-ink-faint hover:bg-bamboo-mist/60 hover:text-bamboo"
      }`}
    >
      <svg
        viewBox="0 0 16 16"
        width="14"
        height="14"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {icon === "missed" && <path d="M4 4l8 8M12 4l-8 8" />}
        {icon === "restore" && (
          <>
            <path d="M3.2 6.2A5.2 5.2 0 1 1 3 10" />
            <path d="M3 2.8v3.6h3.6" />
          </>
        )}
        {icon === "edit" && (
          <>
            <path d="M10.8 2.8l2.4 2.4-7.8 7.8-3 .6.6-3 7.8-7.8Z" />
            <path d="M9.4 4.2l2.4 2.4" />
          </>
        )}
        {icon === "stop" && <rect x="3.5" y="3.5" width="9" height="9" rx="1.5" />}
        {icon === "cancel" && (
          <>
            <circle cx="8" cy="8" r="5.2" />
            <path d="M5.5 8h5" />
          </>
        )}
        {icon === "delete" && (
          <>
            <path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5" />
            <path d="M7 7v3.5M9 7v3.5" />
          </>
        )}
      </svg>
    </button>
  );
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
      className="grid h-full min-h-0 grid-cols-[minmax(0,1fr)_336px] grid-rows-[minmax(0,1fr)] gap-4 overflow-hidden p-4 max-[1100px]:grid-cols-1 max-[1100px]:grid-rows-[max-content_max-content] max-[1100px]:overflow-y-auto"
      data-todo-scroll
    >
      <section
        className="flex min-h-0 min-w-0 flex-col gap-3 overflow-y-auto max-[1100px]:overflow-visible"
        data-todo-scroll
      >
        <div className="shrink-0 rounded-xl border border-paper-deep/40 bg-paper/55 p-3 backdrop-blur-[1px]">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <input
              value={newTitle}
              onChange={(event) => setNewTitle(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") void handleAdd();
              }}
              placeholder={t("todos.titlePlaceholder")}
              className="h-9 min-w-0 flex-1 rounded-lg border border-paper-deep/40 bg-cloud/70 px-3 text-[12px] text-ink placeholder:text-ink-faint/80 focus:border-bamboo/40"
            />
            <SlidingButtonGroup
              options={[
                { value: "temporary" as const, label: t("todos.temporary") },
                { value: "daily" as const, label: t("todos.daily") },
              ]}
              value={newKind}
              onChange={setNewKind}
              className="w-[160px] shrink-0"
            />
            <button
              type="button"
              onClick={() => void handleAdd()}
              disabled={!newTitle.trim() || busyId === "new"}
              className="h-9 shrink-0 rounded-lg bg-bamboo px-4 text-[12px] font-medium text-cloud transition-colors hover:bg-bamboo-light disabled:cursor-default disabled:bg-bamboo/20 disabled:text-ink-faint"
            >
              {t("todos.add")}
            </button>
          </div>
        </div>

        {error && (
          <div className="shrink-0 rounded-lg border border-caution-border bg-caution-bg px-3 py-2 text-[11px] text-caution">
            {error}
          </div>
        )}

        <section className="shrink-0 rounded-xl border border-paper-deep/40 bg-paper/45 p-3 backdrop-blur-[1px]">
          <div className="mb-2">
            <h2 className="font-display text-[15px] font-medium text-ink">
              {t("todos.dailyTitle")}
            </h2>
            <p className="mt-0.5 text-[10px] text-ink-faint">{t("todos.dailyDescription")}</p>
          </div>
          <div className="flex flex-col gap-1.5" data-todo-list="daily">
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
                              className="cursor-pointer text-[11px] text-ink-faint hover:text-ink-soft"
                            >
                              {t("common.cancel")}
                            </button>
                          </>
                        ) : (
                          <div className="flex items-center gap-0.5 opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100">
                            <TodoActionButton
                              label={item.missed ? t("todos.restoreMissed") : t("todos.markMissed")}
                              icon={item.missed ? "restore" : "missed"}
                              danger={!item.missed}
                              disabled={busyId === item.todo.id}
                              onClick={() =>
                                void run(item.todo.id, () =>
                                  setDailyTodoMissed(item.todo.id, date, !item.missed),
                                )
                              }
                            />
                            <TodoActionButton
                              label={t("todos.edit")}
                              icon="edit"
                              disabled={busyId === item.todo.id}
                              onClick={() => startEdit("daily", item.todo.id, item.title)}
                            />
                            <TodoActionButton
                              label={t("todos.stopDaily")}
                              icon="stop"
                              danger
                              disabled={busyId === item.todo.id}
                              onClick={() =>
                                setConfirm({ kind: "daily", id: item.todo.id, action: "stop" })
                              }
                            />
                          </div>
                        )
                      }
                    />
                    {isConfirm && (
                      <div className="mt-1 flex flex-wrap items-center gap-2 rounded-lg border border-caution-border bg-caution-bg px-3 py-2 text-[11px] text-caution">
                        <span className="flex-1">{t("todos.confirmStopDaily")}</span>
                        <button
                          type="button"
                          onClick={() => void run(item.todo.id, () => stopDailyTodo(item.todo.id))}
                          className="cursor-pointer font-medium hover:text-caution/80"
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
            ) : !loading ? (
              <p className="py-3 text-center text-[11px] text-ink-faint">{t("todos.emptyDaily")}</p>
            ) : null}
          </div>
        </section>

        <section className="shrink-0 rounded-xl border border-paper-deep/40 bg-paper/45 p-3 backdrop-blur-[1px]">
          <div className="mb-2">
            <h2 className="font-display text-[15px] font-medium text-ink">
              {t("todos.temporaryTitle")}
            </h2>
            <p className="mt-0.5 text-[10px] text-ink-faint">{t("todos.temporaryDescription")}</p>
          </div>
          <div className="flex flex-col gap-1.5" data-todo-list="temporary">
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
                        item.rolledDays > 0 ? (
                          <span className="text-[10px] text-ink-faint">
                            {t("todos.rolledDays", { count: item.rolledDays })} ·{" "}
                            {t("todos.rolledFrom", {
                              date: formatShortDate(item.todo.createdDate),
                            })}
                          </span>
                        ) : undefined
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
                              className="cursor-pointer text-[11px] text-ink-faint hover:text-ink-soft"
                            >
                              {t("common.cancel")}
                            </button>
                          </>
                        ) : (
                          <div className="flex items-center gap-0.5 opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100">
                            <TodoActionButton
                              label={
                                item.status === "missed"
                                  ? t("todos.restoreMissed")
                                  : t("todos.markMissed")
                              }
                              icon={item.status === "missed" ? "restore" : "missed"}
                              danger={item.status !== "missed"}
                              disabled={busyId === item.todo.id || item.status === "cancelled"}
                              onClick={() =>
                                void run(item.todo.id, () =>
                                  setTemporaryTodoStatus(
                                    item.todo.id,
                                    item.status === "missed" ? "pending" : "missed",
                                  ),
                                )
                              }
                            />
                            <TodoActionButton
                              label={t("todos.edit")}
                              icon="edit"
                              disabled={busyId === item.todo.id || item.status === "cancelled"}
                              onClick={() => startEdit("temporary", item.todo.id, item.title)}
                            />
                            {item.status === "cancelled" ? (
                              <TodoActionButton
                                label={t("todos.restoreTemporary")}
                                icon="restore"
                                disabled={busyId === item.todo.id}
                                onClick={() =>
                                  void run(item.todo.id, () =>
                                    setTemporaryTodoStatus(item.todo.id, "pending"),
                                  )
                                }
                              />
                            ) : (
                              <TodoActionButton
                                label={t("todos.cancelTemporary")}
                                icon="cancel"
                                danger
                                disabled={busyId === item.todo.id}
                                onClick={() =>
                                  void run(item.todo.id, () =>
                                    setTemporaryTodoStatus(item.todo.id, "cancelled"),
                                  )
                                }
                              />
                            )}
                            {canDelete && (
                              <TodoActionButton
                                label={t("todos.delete")}
                                icon="delete"
                                danger
                                disabled={busyId === item.todo.id}
                                onClick={() =>
                                  setConfirm({
                                    kind: "temporary",
                                    id: item.todo.id,
                                    action: "delete",
                                  })
                                }
                              />
                            )}
                          </div>
                        )
                      }
                    />
                    {isConfirm && (
                      <div className="mt-1 flex flex-wrap items-center gap-2 rounded-lg border border-caution-border bg-caution-bg px-3 py-2 text-[11px] text-caution">
                        <span className="flex-1">{t("todos.confirmDeleteTemporary")}</span>
                        <button
                          type="button"
                          onClick={() =>
                            void run(item.todo.id, () => deleteTemporaryTodo(item.todo.id))
                          }
                          className="cursor-pointer font-medium hover:text-caution/80"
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
            ) : !loading ? (
              <p className="py-3 text-center text-[11px] text-ink-faint">
                {t("todos.emptyTemporary")}
              </p>
            ) : null}
          </div>
        </section>
        {loading && !day && (
          <p className="text-center text-[11px] text-ink-faint">{t("common.loading")}</p>
        )}
      </section>

      <aside className="flex min-h-0 flex-col gap-3 max-[1100px]:min-h-[460px]">
        <header className="shrink-0 rounded-xl border border-paper-deep/40 bg-paper/55 p-4 backdrop-blur-[1px]">
          <p className="text-[10px] tracking-wide text-bamboo">
            {formatDisplayDate(date, i18n.language)}
          </p>
          <h1 className="mt-1 font-display text-[18px] font-semibold tracking-wide text-ink">
            {t("todos.title")}
          </h1>
          <div className="mt-3 flex items-center gap-2.5">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-paper-deep/50">
              <div
                className="h-full rounded-full bg-gradient-to-r from-bamboo to-bamboo-light transition-[width] duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
            <span className="shrink-0 font-mono text-[11px] tabular-nums text-bamboo">
              {t("todos.completed", {
                completed: day?.completedCount ?? 0,
                total: day?.totalCount ?? 0,
              })}
            </span>
          </div>
        </header>
        <div className="min-h-0 flex-1">
          <JournalEditor
            date={date}
            initialContent={day?.journal ?? ""}
            onSaved={() => void refresh()}
          />
        </div>
      </aside>
    </div>
  );
}

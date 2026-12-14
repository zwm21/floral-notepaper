import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { listen } from "@tauri-apps/api/event";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { showToast } from "./Toast";
import { SurfaceResizeHandles } from "./SurfaceResizeHandles";
import { TileSurface, useTilePalette } from "./TileSurface";
import { getConfig } from "../features/settings/api";
import {
  DEFAULT_TILE_COLOR,
  normalizeTileColor,
  resolveTileColor,
} from "../features/settings/tileColor";
import type { TileColorMode } from "../features/settings/types";
import {
  closeCurrentWindow,
  showCurrentWindow,
  startCurrentWindowDrag,
} from "../features/windows/controls";
import { openMainToday } from "../features/windows/api";
import {
  NOTE_SURFACE_ACTION_EVENT,
  surfaceActionFromEvent,
} from "../features/windows/surfaceActions";
import { getErrorMessage } from "../features/notes/api";
import {
  createTemporaryTodo,
  reorderTodos,
  setDailyTodoCompleted,
  setTemporaryTodoStatus,
} from "../features/todos/api";
import { formatDisplayDate, formatShortDate } from "../features/todos/date";
import type { TodoKind } from "../features/todos/types";
import {
  dailyTodoStatus,
  partitionTodoItems,
  temporaryTodoStatus,
} from "../features/todos/todoState";
import { useLocalDate } from "../features/todos/useLocalDate";
import { useTodayTodos } from "../features/todos/useTodayTodos";
import { useTodoPointerReorder } from "../features/todos/useTodoPointerReorder";
import { TodoCheckRow } from "../features/todos/components/TodoCheckRow";

export function TodayTodoTile() {
  const { t, i18n } = useTranslation();
  const date = useLocalDate();
  const { day, refresh } = useTodayTodos(date);
  const [tileColorMode, setTileColorMode] = useState<TileColorMode>("system");
  const [tileColorRaw, setTileColorRaw] = useState(DEFAULT_TILE_COLOR);
  const [tileColor, setTileColor] = useState(DEFAULT_TILE_COLOR);
  const [surfaceFontSize, setSurfaceFontSize] = useState(14);
  const [quickTitle, setQuickTitle] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const palette = useTilePalette(tileColor, { readable: true });
  const shownRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    void getConfig()
      .then((config) => {
        if (cancelled) return;
        const mode = config.tileColorMode ?? "system";
        const raw = normalizeTileColor(config.tileColor);
        setTileColorMode(mode);
        setTileColorRaw(raw);
        setTileColor(resolveTileColor(mode, raw));
        setSurfaceFontSize(config.surfaceFontSize ?? 14);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const unlisten = listen("config-changed", (event) => {
      const config = event.payload as {
        tileColor?: string;
        tileColorMode?: TileColorMode;
        surfaceFontSize?: number;
      };
      const mode = config.tileColorMode ?? tileColorMode;
      const raw = normalizeTileColor(config.tileColor ?? tileColorRaw);
      setTileColorMode(mode);
      setTileColorRaw(raw);
      setTileColor(resolveTileColor(mode, raw));
      if (config.surfaceFontSize != null) setSurfaceFontSize(config.surfaceFontSize);
    });
    return () => {
      void unlisten.then((fn) => fn());
    };
  }, [tileColorMode, tileColorRaw]);

  useEffect(() => {
    if (tileColorMode !== "system") return;
    const observer = new MutationObserver(() => {
      setTileColor(resolveTileColor("system", tileColorRaw));
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => observer.disconnect();
  }, [tileColorMode, tileColorRaw]);

  useEffect(() => {
    if (shownRef.current) return;
    shownRef.current = true;
    void showCurrentWindow()
      .then(() => getCurrentWindow().setFocus())
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    function handleSurfaceAction(event: Event) {
      if (surfaceActionFromEvent(event) === "close") {
        void closeCurrentWindow().catch((error) => showToast(getErrorMessage(error)));
      }
    }
    window.addEventListener(NOTE_SURFACE_ACTION_EVENT, handleSurfaceAction);
    return () => window.removeEventListener(NOTE_SURFACE_ACTION_EVENT, handleSurfaceAction);
  }, []);

  const run = useCallback(
    async (id: string, action: () => Promise<unknown>) => {
      setBusyId(id);
      try {
        await action();
        await refresh();
        return true;
      } catch (error) {
        showToast(getErrorMessage(error));
        return false;
      } finally {
        setBusyId(null);
      }
    },
    [refresh],
  );

  const handleDrag = (event: MouseEvent<HTMLElement>) => {
    const target = event.target as HTMLElement;
    if (
      target.closest(
        "button,input,textarea,[data-todo-item='true'],[data-surface-resize-handle='true']",
      )
    ) {
      return;
    }
    if (event.button !== 0) return;
    void startCurrentWindowDrag().catch(() => undefined);
  };

  const handleQuickAdd = async () => {
    const title = quickTitle.trim();
    if (!title) return;
    const ok = await run("new", () => createTemporaryTodo(title));
    if (ok) setQuickTitle("");
  };

  const progressLabel = useMemo(
    () =>
      t("todos.completed", {
        completed: day?.completedCount ?? 0,
        total: day?.totalCount ?? 0,
      }),
    [day?.completedCount, day?.totalCount, t],
  );

  const handleReorder = (kind: TodoKind, ids: string[]) =>
    run(`reorder-${kind}`, () => reorderTodos(kind, ids));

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
    <TileSurface
      color={tileColor}
      palette={palette}
      width="100%"
      className="h-full cursor-default"
      style={{ color: palette.contentColor }}
      data-surface-mode="tile"
      data-context-menu="today-todo-tile"
      onMouseDown={handleDrag}
    >
      <div className="flex h-full min-h-0 flex-col">
        <header className="flex items-start justify-between gap-2 border-b border-current/10 px-2.5 py-1.5">
          <div className="min-w-0">
            <div className="truncate text-[10px]" style={{ color: palette.titleColor }}>
              {formatDisplayDate(date, i18n.language)}
            </div>
            <div className="mt-0.5 font-mono text-[12px]" style={{ color: palette.contentColor }}>
              {progressLabel}
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              title={t("heatmap.openToday")}
              aria-label={t("heatmap.openToday")}
              onMouseDown={(event) => event.stopPropagation()}
              onClick={() =>
                void openMainToday().catch((error) => showToast(getErrorMessage(error)))
              }
              className="flex h-6 w-6 items-center justify-center rounded-full transition-colors hover:bg-[var(--todo-row-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-bamboo"
              style={{ color: palette.contentColor }}
            >
              <svg
                width="12"
                height="12"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="2.5" y="2.5" width="7" height="7" rx="1.5" />
                <path d="M6 9.5H4.5A1.5 1.5 0 0 0 3 11v1.5A1.5 1.5 0 0 0 4.5 14H6M9.5 2.5H12A1.5 1.5 0 0 1 13.5 4v2.5M13.5 2.5 9 7" />
              </svg>
            </button>
            <button
              type="button"
              title={t("todos.unpinTile")}
              aria-label={t("todos.unpinTile")}
              onMouseDown={(event) => event.stopPropagation()}
              onClick={() => void closeCurrentWindow()}
              className="flex h-6 w-6 items-center justify-center rounded-full transition-colors hover:bg-[var(--todo-row-hover)] hover:text-caution focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-caution"
              style={{ color: palette.contentColor }}
            >
              <svg
                width="11"
                height="11"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M4 4l8 8M12 4l-8 8" />
              </svg>
            </button>
          </div>
        </header>

        <div
          className="min-h-0 flex-1 space-y-1 overflow-y-auto px-2 py-1 scrollbar-hidden"
          data-todo-scroll
        >
          {dailyReorder.items.length ? (
            <section>
              <h2
                className="mb-0.5 text-[9px] font-medium tracking-wide"
                style={{ color: palette.titleColor }}
              >
                {t("todos.dailyTitle")}
              </h2>
              <div className="space-y-0.5" data-todo-list="daily">
                {dailyReorder.items.map(({ item }) => (
                  <TodoCheckRow
                    key={item.todo.id}
                    title={item.title}
                    kind="daily"
                    id={item.todo.id}
                    date={date}
                    checked={item.completed}
                    missed={item.missed}
                    compact
                    fontSize={surfaceFontSize}
                    disabled={busyId === item.todo.id}
                    dragProps={dailyReorder.getDragProps(item.todo.id)}
                    dropIndicator={dailyReorder.getDropIndicator(item.todo.id)}
                    onToggle={() => {
                      if (dailyReorder.shouldSuppressClick()) return;
                      void run(item.todo.id, () =>
                        setDailyTodoCompleted(item.todo.id, date, !item.completed),
                      );
                    }}
                  />
                ))}
              </div>
            </section>
          ) : null}

          {temporaryReorder.items.length ? (
            <section>
              <h2
                className="mb-0.5 text-[9px] font-medium tracking-wide"
                style={{ color: palette.titleColor }}
              >
                {t("todos.temporaryTitle")}
              </h2>
              <div className="space-y-0.5" data-todo-list="temporary">
                {temporaryReorder.items.map(({ item }) => (
                  <TodoCheckRow
                    key={item.todo.id}
                    title={item.title}
                    kind="temporary"
                    id={item.todo.id}
                    date={date}
                    checked={item.status === "completed"}
                    missed={item.status === "missed"}
                    cancelled={item.status === "cancelled"}
                    compact
                    fontSize={surfaceFontSize}
                    disabled={busyId === item.todo.id || item.status === "cancelled"}
                    dragProps={temporaryReorder.getDragProps(item.todo.id)}
                    dropIndicator={temporaryReorder.getDropIndicator(item.todo.id)}
                    meta={
                      item.rolledDays > 0 &&
                      (item.status === "pending" || item.status === "missed") ? (
                        <span className="opacity-60">
                          {t("todos.rolledFrom", {
                            date: formatShortDate(item.todo.createdDate),
                          })}
                        </span>
                      ) : undefined
                    }
                    actions={
                      item.status !== "cancelled" ? (
                        <button
                          type="button"
                          title={t("todos.cancelTemporary")}
                          aria-label={t("todos.cancelTemporary")}
                          onMouseDown={(event) => event.stopPropagation()}
                          onClick={() =>
                            void run(item.todo.id, () =>
                              setTemporaryTodoStatus(item.todo.id, "cancelled"),
                            )
                          }
                          className="shrink-0 px-1 text-[14px] leading-none opacity-0 transition-opacity hover:text-caution group-hover:opacity-60 group-focus-within:opacity-60"
                          style={{ color: palette.contentColor }}
                        >
                          <svg
                            width="12"
                            height="12"
                            viewBox="0 0 16 16"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            aria-hidden="true"
                          >
                            <path d="M4 4l8 8M12 4l-8 8" />
                          </svg>
                        </button>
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
                  />
                ))}
              </div>
            </section>
          ) : null}

          {!dailyReorder.items.length && !temporaryReorder.items.length && (
            <p className="py-3 text-center text-[11px]" style={{ color: palette.emptyColor }}>
              {t("todos.emptyTemporary")}
            </p>
          )}
        </div>

        <div className="border-t border-current/10 p-1.5">
          <input
            value={quickTitle}
            onChange={(event) => setQuickTitle(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") void handleQuickAdd();
            }}
            placeholder={t("notepad.quickTodo.placeholder")}
            className="todo-tile-input w-full rounded-md bg-[var(--todo-row-hover)] px-2 py-1 text-[11px]"
            style={
              {
                color: palette.contentColor,
                fontSize: `${surfaceFontSize}px`,
                "--tile-empty-color": palette.emptyColor,
              } as CSSProperties
            }
          />
        </div>
      </div>
      <SurfaceResizeHandles />
    </TileSurface>
  );
}

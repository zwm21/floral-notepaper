import type { HTMLAttributes, ReactNode } from "react";
import type { TodoKind } from "../types";
import type { TodoRowStatus } from "../todoState";

interface TodoCheckRowProps {
  title: string;
  checked: boolean;
  missed?: boolean;
  disabled?: boolean;
  cancelled?: boolean;
  kind?: TodoKind;
  id?: string;
  date?: string;
  compact?: boolean;
  fontSize?: number;
  meta?: ReactNode;
  actions?: ReactNode;
  dragProps?: HTMLAttributes<HTMLDivElement>;
  dropIndicator?: "before" | "after";
  onToggle: () => void;
}

export function TodoCheckRow({
  title,
  checked,
  missed = false,
  disabled = false,
  cancelled = false,
  kind,
  id,
  date,
  compact = false,
  fontSize,
  meta,
  actions,
  dragProps,
  dropIndicator,
  onToggle,
}: TodoCheckRowProps) {
  const status: TodoRowStatus = cancelled
    ? "cancelled"
    : missed
      ? "missed"
      : checked
        ? "completed"
        : "pending";
  const resolvedFontSize = fontSize ?? (compact ? 14 : 13);
  const rowDisabled = disabled || cancelled;

  return (
    <div
      {...dragProps}
      data-todo-item="true"
      data-todo-row="true"
      data-todo-kind={kind}
      data-todo-id={id}
      data-todo-status={status}
      data-todo-date={date}
      onClick={(event) => {
        if (rowDisabled || event.defaultPrevented) return;
        const target = event.target as HTMLElement;
        if (target.closest("button,input,textarea,select,a,[data-no-row-toggle]")) return;
        onToggle();
      }}
      className={`group relative flex items-start transition-colors ${
        compact ? "gap-2 rounded-md px-1.5 py-0.5" : "gap-3 rounded-lg border px-3 py-2.5"
      } ${
        cancelled
          ? "border-paper-deep/25 bg-paper-warm/30 opacity-70"
          : missed
            ? "border-red-400/25 bg-red-50/45"
            : checked
              ? "border-bamboo/20 bg-bamboo-mist/35"
              : "border-paper-deep/35 bg-cloud/45 hover:border-bamboo/25"
      } ${rowDisabled ? "cursor-default" : "cursor-pointer"}`}
    >
      <span
        className="flex h-[1.35em] shrink-0 items-center justify-center"
        style={{ fontSize: `${resolvedFontSize}px` }}
      >
        <input
          type="checkbox"
          checked={checked}
          disabled={rowDisabled}
          onChange={onToggle}
          aria-label={title}
          className="peer sr-only"
        />
        <span
          aria-hidden="true"
          className={`flex h-[1.05em] w-[1.05em] items-center justify-center rounded-[0.22em] border text-[0.78em] font-semibold leading-none transition-colors peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-bamboo ${
            status === "completed"
              ? "border-bamboo bg-bamboo text-white"
              : status === "missed"
                ? "border-red-400 bg-red-50 text-red-500"
                : status === "cancelled"
                  ? "border-ink-faint/40 bg-paper-warm text-ink-faint"
                  : "border-ink-faint/50 bg-transparent text-transparent"
          }`}
        >
          {status === "completed"
            ? "☑"
            : status === "missed"
              ? "✕"
              : status === "cancelled"
                ? "×"
                : ""}
        </span>
      </span>
      <div className="min-w-0 flex-1">
        <div
          className={`break-words leading-[1.35] ${
            cancelled
              ? "text-ink-faint line-through"
              : missed
                ? "text-red-500"
                : checked
                  ? "text-ink-faint line-through"
                  : "text-ink-soft"
          }`}
          style={{ fontSize: `${resolvedFontSize}px` }}
        >
          {title}
        </div>
        {meta && (
          <div
            className={`flex flex-wrap items-center gap-2 text-[10px] text-ink-ghost ${
              compact ? "mt-0.5" : "mt-1"
            }`}
          >
            {meta}
          </div>
        )}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-1">{actions}</div>}
      {dropIndicator && (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute left-1 right-1 h-0.5 rounded-full bg-bamboo ${
            dropIndicator === "before" ? "-top-0.5" : "-bottom-0.5"
          }`}
        />
      )}
    </div>
  );
}

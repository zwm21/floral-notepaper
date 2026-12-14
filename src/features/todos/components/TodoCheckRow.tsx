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

function TodoStatusMarker({ status }: { status: TodoRowStatus }) {
  const markerClass =
    "h-[1.05em] w-[1.05em] transition-colors peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-bamboo";

  if (status === "completed") {
    return (
      <svg
        viewBox="0 0 16 16"
        className={`${markerClass} text-bamboo`}
        data-todo-marker="completed"
        aria-hidden="true"
      >
        <rect x="1" y="1" width="14" height="14" rx="5" fill="currentColor" />
        <path
          d="M4.8 8.2 7.2 10.6 11.4 5.8"
          fill="none"
          stroke="white"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (status === "missed") {
    return (
      <svg
        viewBox="0 0 16 16"
        className={`${markerClass} text-caution`}
        data-todo-marker="missed"
        aria-hidden="true"
      >
        <rect
          x="1.25"
          y="1.25"
          width="13.5"
          height="13.5"
          rx="4.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
          opacity="0.55"
        />
        <path
          d="M5.6 5.6l4.8 4.8M10.4 5.6l-4.8 4.8"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (status === "cancelled") {
    return (
      <svg
        viewBox="0 0 16 16"
        className={`${markerClass} text-ink-faint`}
        data-todo-marker="cancelled"
        aria-hidden="true"
      >
        <rect
          x="1.25"
          y="1.25"
          width="13.5"
          height="13.5"
          rx="4.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
          opacity="0.55"
        />
        <path
          d="M5 8h6"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 16 16"
      className={`${markerClass} text-ink-faint/80 group-hover:text-bamboo`}
      data-todo-marker="pending"
      aria-hidden="true"
    >
      <rect
        x="1.25"
        y="1.25"
        width="13.5"
        height="13.5"
        rx="4.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
      />
    </svg>
  );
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
  const densityClass = compact
    ? "gap-2 rounded-md px-1.5 py-0.5"
    : "gap-3 rounded-lg border px-3 py-2";
  const stateClass = cancelled
    ? compact
      ? "bg-transparent opacity-60"
      : "border-paper-deep/25 bg-paper-warm/20 opacity-70"
    : missed
      ? compact
        ? "bg-caution-bg/60 hover:bg-caution-bg"
        : "border-caution-border bg-caution-bg"
      : checked
        ? compact
          ? "bg-transparent"
          : "border-bamboo/20 bg-bamboo-mist/25"
        : compact
          ? "bg-transparent hover:bg-[var(--todo-row-hover)]"
          : "border-paper-deep/35 bg-paper/35 hover:border-bamboo/25";
  const titleClass = cancelled
    ? "text-ink-faint line-through"
    : missed
      ? compact
        ? "text-inherit opacity-55"
        : "text-caution/75"
      : checked
        ? compact
          ? "text-inherit line-through opacity-50"
          : "text-ink-faint line-through"
        : compact
          ? "font-medium text-inherit"
          : "text-ink";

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
      className={`group relative flex items-start transition-colors ${densityClass} ${stateClass} ${
        rowDisabled ? "cursor-default" : "cursor-pointer"
      }`}
    >
      <span
        className="flex h-[1.35em] w-[1.35em] shrink-0 items-center justify-center"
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
        <TodoStatusMarker status={status} />
      </span>
      <div className="min-w-0 flex-1">
        <div
          className={`break-words leading-[1.35] ${titleClass}`}
          style={{ fontSize: `${resolvedFontSize}px` }}
        >
          {title}
        </div>
        {meta && (
          <div
            className={`flex flex-wrap items-center gap-2 text-[10px] text-ink-faint ${
              compact ? "mt-0.5 opacity-75" : "mt-1"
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

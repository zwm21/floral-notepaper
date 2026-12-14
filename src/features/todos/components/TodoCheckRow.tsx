import type { ReactNode } from "react";

interface TodoCheckRowProps {
  title: string;
  checked: boolean;
  disabled?: boolean;
  cancelled?: boolean;
  meta?: ReactNode;
  actions?: ReactNode;
  onToggle: () => void;
}

export function TodoCheckRow({
  title,
  checked,
  disabled = false,
  cancelled = false,
  meta,
  actions,
  onToggle,
}: TodoCheckRowProps) {
  return (
    <div
      className={`group flex items-start gap-3 rounded-lg border px-3 py-2.5 transition-colors ${
        cancelled
          ? "border-paper-deep/25 bg-paper-warm/30 opacity-70"
          : checked
            ? "border-bamboo/20 bg-bamboo-mist/35"
            : "border-paper-deep/35 bg-cloud/45 hover:border-bamboo/25"
      }`}
    >
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={onToggle}
        aria-label={title}
        className="mt-0.5 h-4 w-4 shrink-0 accent-bamboo disabled:cursor-default"
      />
      <div className="min-w-0 flex-1">
        <div
          className={`break-words text-[13px] leading-relaxed ${
            cancelled
              ? "text-ink-faint line-through"
              : checked
                ? "text-ink-faint line-through"
                : "text-ink-soft"
          }`}
        >
          {title}
        </div>
        {meta && (
          <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] text-ink-ghost">
            {meta}
          </div>
        )}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-1">{actions}</div>}
    </div>
  );
}

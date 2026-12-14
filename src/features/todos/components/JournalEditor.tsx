import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { MarkdownPreviewLazy as MarkdownPreview } from "../../markdown/MarkdownPreviewLazy";
import { getErrorMessage } from "../../notes/api";
import { showToast } from "../../../components/Toast";
import { deleteJournal, setJournal } from "../api";
import { SlidingButtonGroup } from "../../../components/SlidingButtonGroup";
import { formatDisplayDate } from "../date";
import { reconcileJournalDraft } from "../journalState";

interface JournalEditorProps {
  date: string;
  initialContent: string;
  readOnly?: boolean;
  onSaved?: () => void;
}

interface StaleDraft {
  date: string;
  content: string;
}

export function JournalEditor({
  date,
  initialContent,
  readOnly = false,
  onSaved,
}: JournalEditorProps) {
  const { t, i18n } = useTranslation();
  const [mode, setMode] = useState<"edit" | "preview">("edit");
  const [content, setContentState] = useState(initialContent);
  const [dirty, setDirty] = useState(false);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [staleDraft, setStaleDraft] = useState<StaleDraft | null>(null);
  const contentRef = useRef(initialContent);
  const savedRef = useRef(initialContent);
  const dirtyRef = useRef(false);
  const dateRef = useRef(date);
  const timerRef = useRef<number | null>(null);
  const queueRef = useRef<Promise<boolean>>(Promise.resolve(true));
  const onSavedRef = useRef(onSaved);
  onSavedRef.current = onSaved;

  const updateContent = useCallback((next: string) => {
    contentRef.current = next;
    const nextDirty = next !== savedRef.current;
    dirtyRef.current = nextDirty;
    setContentState(next);
    setDirty(nextDirty);
    setStatus("idle");
  }, []);

  const enqueue = useCallback((action: () => Promise<boolean>): Promise<boolean> => {
    const run = queueRef.current.then(action, action);
    queueRef.current = run.catch(() => false);
    return run;
  }, []);

  const persist = useCallback(
    (targetDate: string, value: string): Promise<boolean> =>
      enqueue(async () => {
        if (targetDate === dateRef.current) setStatus("saving");
        try {
          await setJournal(targetDate, value);
          if (targetDate === dateRef.current) {
            savedRef.current = value;
            const stillDirty = contentRef.current !== value;
            dirtyRef.current = stillDirty;
            setDirty(stillDirty);
            setStatus(stillDirty ? "idle" : "saved");
          }
          onSavedRef.current?.();
          return true;
        } catch (error) {
          if (targetDate === dateRef.current) setStatus("error");
          showToast(getErrorMessage(error), "error");
          return false;
        }
      }),
    [enqueue],
  );

  useEffect(() => {
    const result = reconcileJournalDraft(
      {
        date: dateRef.current,
        content: contentRef.current,
        savedContent: savedRef.current,
        dirty: dirtyRef.current,
      },
      date,
      initialContent,
    );
    dateRef.current = result.state.date;
    savedRef.current = result.state.savedContent;
    contentRef.current = result.state.content;
    dirtyRef.current = result.state.dirty;
    setContentState(result.state.content);
    setDirty(result.state.dirty);
    setStatus("idle");
    setConfirmDelete(false);
    const flush = result.flush;
    if (flush && !readOnly) {
      void persist(flush.date, flush.content).then((saved) => {
        if (!saved) setStaleDraft(flush);
      });
    }
  }, [date, initialContent, persist, readOnly]);

  const save = useCallback(async (): Promise<boolean> => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (readOnly || !dirtyRef.current) return false;
    return persist(dateRef.current, contentRef.current);
  }, [persist, readOnly]);

  useEffect(() => {
    if (readOnly || !dirty) return;
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      void save();
    }, 800);

    const now = new Date();
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const midnightDelay = Math.max(0, midnight.getTime() - now.getTime() - 500);
    const midnightTimer = window.setTimeout(() => void save(), midnightDelay);

    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      window.clearTimeout(midnightTimer);
    };
  }, [dirty, readOnly, save]);

  const handleDelete = async () => {
    const targetDate = dateRef.current;
    const saved = await enqueue(async () => {
      try {
        await deleteJournal(targetDate);
        if (targetDate === dateRef.current) {
          savedRef.current = "";
          contentRef.current = "";
          dirtyRef.current = false;
          setContentState("");
          setDirty(false);
          setStatus("saved");
          setConfirmDelete(false);
        }
        onSavedRef.current?.();
        return true;
      } catch (error) {
        showToast(getErrorMessage(error), "error");
        return false;
      }
    });
    if (!saved) setStatus("error");
  };

  const copyStaleDraft = async () => {
    if (!staleDraft) return;
    try {
      await navigator.clipboard.writeText(staleDraft.content);
      setStaleDraft(null);
    } catch (error) {
      showToast(getErrorMessage(error), "error");
    }
  };

  const statusLabel =
    status === "saving"
      ? t("journal.saving")
      : status === "saved"
        ? t("journal.saved")
        : status === "error"
          ? t("journal.saveFailed")
          : "";

  return (
    <section className="flex h-full min-h-0 flex-col rounded-xl border border-paper-deep/40 bg-paper/55 backdrop-blur-[1px]">
      <div className="flex items-start justify-between gap-3 border-b border-paper-deep/30 px-4 py-3">
        <div className="min-w-0">
          <h2 className="font-display text-[15px] font-medium tracking-wide text-ink">
            {t("journal.title")}
          </h2>
          <p className="mt-0.5 text-[11px] text-ink-ghost">{t("journal.subtitle")}</p>
        </div>
        {!readOnly && (
          <SlidingButtonGroup
            options={[
              { value: "edit" as const, label: t("journal.edit") },
              { value: "preview" as const, label: t("journal.preview") },
            ]}
            value={mode}
            onChange={setMode}
            className="w-[132px] shrink-0"
            buttonClassName="h-6"
          />
        )}
      </div>

      {staleDraft && (
        <div className="m-3 rounded-lg border border-amber-400/40 bg-amber-50/70 px-3 py-2 text-[11px] text-amber-800">
          <div className="font-medium">{t("journal.staleDraftTitle")}</div>
          <div className="mt-1">
            {t("journal.staleDraftBody", {
              date: formatDisplayDate(staleDraft.date, i18n.language),
            })}
          </div>
          <div className="mt-2 flex items-center gap-3">
            <button
              type="button"
              onClick={() => void copyStaleDraft()}
              className="cursor-pointer font-medium underline underline-offset-2"
            >
              {t("journal.copyStaleDraft")}
            </button>
            <button
              type="button"
              onClick={() => setStaleDraft(null)}
              className="cursor-pointer text-amber-700/70 hover:text-amber-900"
            >
              {t("common.cancel")}
            </button>
          </div>
        </div>
      )}

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden p-4">
        {readOnly || mode === "preview" ? (
          <div className="min-h-0 flex-1 overflow-y-auto">
            {content.trim() ? (
              <MarkdownPreview content={content} fontSize={13} renderHtml={false} />
            ) : (
              <p className="py-10 text-center text-[12px] text-ink-ghost">{t("journal.empty")}</p>
            )}
          </div>
        ) : (
          <textarea
            value={content}
            onChange={(event) => updateContent(event.target.value)}
            onBlur={() => void save()}
            placeholder={t("journal.placeholder")}
            className="min-h-0 w-full flex-1 resize-none overflow-y-auto bg-transparent text-[13px] leading-[1.9] text-ink-soft placeholder:text-ink-faint/80"
            style={{ tabSize: "var(--tab-indent-size, 2)" }}
            data-tab-indent="true"
          />
        )}
      </div>

      {!readOnly && (
        <div className="flex items-center justify-between gap-2 border-t border-paper-deep/30 px-4 py-2.5">
          <div className="flex items-center gap-2 text-[10px] text-ink-ghost">
            <span>{statusLabel}</span>
            {content.length > 0 &&
              (confirmDelete ? (
                <>
                  <button
                    type="button"
                    onClick={() => void handleDelete()}
                    className="cursor-pointer text-red-500 hover:text-red-600"
                  >
                    {t("common.delete")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="cursor-pointer hover:text-ink-soft"
                  >
                    {t("common.cancel")}
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="cursor-pointer hover:text-red-500"
                >
                  {t("journal.delete")}
                </button>
              ))}
          </div>
          <button
            type="button"
            onClick={() => void save()}
            disabled={!dirty || status === "saving"}
            className="rounded-lg bg-bamboo px-3 py-1.5 text-[11px] font-medium text-cloud transition-colors hover:bg-bamboo-light disabled:cursor-default disabled:opacity-40"
          >
            {t("journal.save")}
          </button>
        </div>
      )}
    </section>
  );
}

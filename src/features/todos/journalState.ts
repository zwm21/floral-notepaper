export interface JournalDraftState {
  date: string;
  content: string;
  savedContent: string;
  dirty: boolean;
}

export interface JournalReconcileResult {
  state: JournalDraftState;
  flush?: {
    date: string;
    content: string;
  };
}

export function reconcileJournalDraft(
  current: JournalDraftState,
  nextDate: string,
  nextInitialContent: string,
): JournalReconcileResult {
  if (current.date !== nextDate) {
    return {
      state: {
        date: nextDate,
        content: nextInitialContent,
        savedContent: nextInitialContent,
        dirty: false,
      },
      flush: current.dirty ? { date: current.date, content: current.content } : undefined,
    };
  }

  if (!current.dirty) {
    return {
      state: {
        date: nextDate,
        content: nextInitialContent,
        savedContent: nextInitialContent,
        dirty: false,
      },
    };
  }

  return {
    state: {
      ...current,
      savedContent: nextInitialContent,
      dirty: current.content !== nextInitialContent,
    },
  };
}

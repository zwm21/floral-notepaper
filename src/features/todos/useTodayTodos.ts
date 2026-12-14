import { useCallback, useEffect, useRef, useState } from "react";
import { getTodoDay } from "./api";
import { getErrorMessage } from "../notes/api";
import type { DayView } from "./types";
import { useTodosChanged } from "./useTodosChanged";

export interface UseTodayTodosResult {
  day: DayView | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

export function useTodayTodos(date: string, enabled = true): UseTodayTodosResult {
  const [day, setDay] = useState<DayView | null>(null);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);

  const refresh = useCallback(async () => {
    if (!enabled) return;
    const currentRequest = ++requestId.current;
    setLoading(true);
    try {
      const next = await getTodoDay(date);
      if (currentRequest === requestId.current) {
        setDay(next);
        setError(null);
      }
    } catch (cause) {
      if (currentRequest === requestId.current) {
        setError(getErrorMessage(cause));
      }
    } finally {
      if (currentRequest === requestId.current) setLoading(false);
    }
  }, [date, enabled]);

  useEffect(() => {
    setDay(null);
    setError(null);
    void refresh();
    return () => {
      requestId.current += 1;
    };
  }, [refresh]);

  useTodosChanged(() => void refresh(), enabled);

  return { day, loading, error, refresh };
}

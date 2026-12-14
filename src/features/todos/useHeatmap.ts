import { useCallback, useEffect, useRef, useState } from "react";
import { getTodoHeatmap } from "./api";
import { getErrorMessage } from "../notes/api";
import type { HeatmapDay } from "./types";
import { useTodosChanged } from "./useTodosChanged";

export interface UseHeatmapResult {
  days: HeatmapDay[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

export function useHeatmap(from: string, through: string): UseHeatmapResult {
  const [days, setDays] = useState<HeatmapDay[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);

  const refresh = useCallback(async () => {
    const currentRequest = ++requestId.current;
    setLoading(true);
    try {
      const next = await getTodoHeatmap(from, through);
      if (currentRequest === requestId.current) {
        setDays(next);
        setError(null);
      }
    } catch (cause) {
      if (currentRequest === requestId.current) {
        setError(getErrorMessage(cause));
      }
    } finally {
      if (currentRequest === requestId.current) setLoading(false);
    }
  }, [from, through]);

  useEffect(() => {
    void refresh();
    return () => {
      requestId.current += 1;
    };
  }, [refresh]);

  useTodosChanged(() => void refresh());

  return { days, loading, error, refresh };
}

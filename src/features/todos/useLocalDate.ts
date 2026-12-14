import { useEffect, useState } from "react";
import { formatLocalDateKey } from "./date";

export function useLocalDate(): string {
  const [dateKey, setDateKey] = useState(() => formatLocalDateKey());

  useEffect(() => {
    const check = () => {
      const next = formatLocalDateKey();
      setDateKey((current) => (current === next ? current : next));
    };
    const interval = window.setInterval(check, 30_000);
    const handleVisibility = () => {
      if (document.visibilityState === "visible") check();
    };
    window.addEventListener("focus", check);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", check);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  return dateKey;
}

import { useEffect, useRef } from "react";
import { listen } from "@tauri-apps/api/event";

export function useTodosChanged(callback: () => void, enabled = true): void {
  const callbackRef = useRef(callback);
  callbackRef.current = callback;

  useEffect(() => {
    if (!enabled) return;
    const unlisten = listen("todos-changed", () => callbackRef.current());
    return () => {
      void unlisten.then((fn) => fn());
    };
  }, [enabled]);
}

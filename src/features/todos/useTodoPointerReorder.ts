import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import {
  applyTodoOrderPreview,
  hasExceededDragThreshold,
  moveTodoWithinStatus,
  shouldRecapturePointerAfterLoss,
  type TodoSortItem,
} from "./todoState";

interface DragSession {
  pointerId: number;
  id: string;
  status: TodoSortItem["status"];
  startX: number;
  startY: number;
  dragging: boolean;
  originalIds: string[];
}

interface DropIndicator {
  id: string;
  placement: "before" | "after";
}

function findScrollableTodoContainer(element: HTMLElement): HTMLElement | null {
  let current = element.parentElement;
  while (current) {
    if (current.matches("[data-todo-scroll]")) {
      const overflowY = window.getComputedStyle(current).overflowY;
      if (overflowY === "auto" || overflowY === "scroll") return current;
    }
    current = current.parentElement;
  }
  return null;
}

interface UseTodoPointerReorderOptions<T extends TodoSortItem> {
  items: T[];
  disabled?: boolean;
  onReorder: (ids: string[]) => Promise<boolean>;
}

export function useTodoPointerReorder<T extends TodoSortItem>({
  items,
  disabled = false,
  onReorder,
}: UseTodoPointerReorderOptions<T>) {
  const itemsRef = useRef(items);
  const onReorderRef = useRef(onReorder);
  itemsRef.current = items;
  onReorderRef.current = onReorder;

  const dragRef = useRef<DragSession | null>(null);
  const previewIdsRef = useRef<string[] | null>(null);
  const suppressClickRef = useRef(false);
  const [previewIds, setPreviewIds] = useState<string[] | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dropIndicator, setDropIndicator] = useState<DropIndicator | null>(null);

  const resetVisuals = useCallback(() => {
    previewIdsRef.current = null;
    setPreviewIds(null);
    setDraggingId(null);
    setDropIndicator(null);
  }, []);

  const cancel = useCallback(() => {
    if (!dragRef.current) return;
    dragRef.current = null;
    resetVisuals();
  }, [resetVisuals]);

  const handleLostPointerCapture = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const session = dragRef.current;
      if (!session || session.pointerId !== event.pointerId) return;
      if (
        shouldRecapturePointerAfterLoss(session.dragging, event.buttons) &&
        event.currentTarget.isConnected
      ) {
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
          return;
        } catch {
          // Fall through to cancel when the pointer is no longer active.
        }
      }
      cancel();
    },
    [cancel],
  );

  useEffect(() => {
    const session = dragRef.current;
    if (!session?.dragging) return;
    const current = itemsRef.current.find((item) => item.id === session.id);
    if (disabled || !current || current.status !== session.status) cancel();
  }, [cancel, disabled, items]);

  const start = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>, id: string) => {
      if (disabled || event.button !== 0 || dragRef.current) return;
      const target = event.target as HTMLElement;
      if (target.closest("button,input,textarea,select,a,[data-no-row-toggle]")) return;
      const item = itemsRef.current.find((candidate) => candidate.id === id);
      if (!item) return;
      dragRef.current = {
        pointerId: event.pointerId,
        id,
        status: item.status,
        startX: event.clientX,
        startY: event.clientY,
        dragging: false,
        originalIds: itemsRef.current.map((candidate) => candidate.id),
      };
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    [disabled],
  );

  const move = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    const session = dragRef.current;
    if (!session || session.pointerId !== event.pointerId) return;
    if (
      !session.dragging &&
      !hasExceededDragThreshold(session.startX, session.startY, event.clientX, event.clientY)
    ) {
      return;
    }
    if (!session.dragging) {
      session.dragging = true;
      previewIdsRef.current = session.originalIds;
      setPreviewIds(session.originalIds);
      setDraggingId(session.id);
      event.preventDefault();
    }

    const scroller = findScrollableTodoContainer(event.currentTarget);
    if (scroller) {
      const rect = scroller.getBoundingClientRect();
      if (event.clientY < rect.top + 24) scroller.scrollBy({ top: -10 });
      else if (event.clientY > rect.bottom - 24) scroller.scrollBy({ top: 10 });
    }

    const target = document
      .elementFromPoint(event.clientX, event.clientY)
      ?.closest<HTMLElement>("[data-todo-row]");
    if (!target || target.dataset.todoId === session.id) return;
    if (target.closest("[data-todo-list]") !== event.currentTarget.closest("[data-todo-list]")) {
      return;
    }
    const targetId = target.dataset.todoId;
    if (!targetId) return;
    const rect = target.getBoundingClientRect();
    const placement = event.clientY >= rect.top + rect.height / 2 ? "after" : "before";
    const currentIds = previewIdsRef.current ?? session.originalIds;
    const byId = new Map(itemsRef.current.map((item) => [item.id, item]));
    const current = currentIds.map((id) => byId.get(id)).filter((item): item is T => Boolean(item));
    const nextItems = moveTodoWithinStatus(current, session.id, targetId, placement === "after");
    if (nextItems === current) return;
    const next = nextItems.map((item) => item.id);
    previewIdsRef.current = next;
    setPreviewIds(next);
    setDropIndicator({ id: targetId, placement });
  }, []);

  const finish = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const session = dragRef.current;
      if (!session || session.pointerId !== event.pointerId) return;
      dragRef.current = null;
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
      if (!session.dragging) {
        resetVisuals();
        return;
      }

      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 0);
      const finalIds = previewIdsRef.current ?? session.originalIds;
      const status = itemsRef.current.find((item) => item.id === session.id)?.status;
      const ids = status
        ? finalIds.filter(
            (id) => itemsRef.current.find((item) => item.id === id)?.status === status,
          )
        : finalIds;
      setDraggingId(null);
      setDropIndicator(null);
      void (async () => {
        try {
          await onReorderRef.current(ids);
        } catch {
          // The caller reports mutation failures; restore the authoritative order here.
        } finally {
          resetVisuals();
        }
      })();
    },
    [resetVisuals],
  );

  const shouldSuppressClick = useCallback(() => {
    if (!suppressClickRef.current) return false;
    suppressClickRef.current = false;
    return true;
  }, []);

  const orderedItems = useMemo(() => applyTodoOrderPreview(items, previewIds), [items, previewIds]);

  return {
    items: orderedItems,
    draggingId,
    dropIndicator,
    shouldSuppressClick,
    getDragProps: (id: string) => ({
      onPointerDown: (event: ReactPointerEvent<HTMLDivElement>) => start(event, id),
      onPointerMove: move,
      onPointerUp: finish,
      onPointerCancel: cancel,
      onLostPointerCapture: handleLostPointerCapture,
    }),
    getDropIndicator: (id: string) =>
      dropIndicator?.id === id ? dropIndicator.placement : undefined,
  };
}

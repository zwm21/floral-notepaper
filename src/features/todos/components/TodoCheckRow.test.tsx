import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TodoCheckRow } from "./TodoCheckRow";

describe("TodoCheckRow", () => {
  it("renders missed and cancelled states with distinct markers and row metadata", () => {
    const missed = renderToStaticMarkup(
      <TodoCheckRow
        title="Missed daily"
        checked={false}
        missed
        kind="daily"
        id="d1"
        date="2024-02-29"
        onToggle={() => undefined}
      />,
    );
    expect(missed).toContain('data-todo-status="missed"');
    expect(missed).toContain('data-todo-kind="daily"');
    expect(missed).toContain("✕");
    expect(missed).toContain("h-[1.35em]");
    expect(missed).toContain("leading-[1.35]");

    const cancelled = renderToStaticMarkup(
      <TodoCheckRow title="Cancelled" checked={false} cancelled onToggle={() => undefined} />,
    );
    expect(cancelled).toContain('data-todo-status="cancelled"');
    expect(cancelled).toContain('disabled=""');
    expect(cancelled).toContain("line-through");
  });

  it("keeps the checkbox aligned at small and large font sizes", () => {
    for (const fontSize of [8, 30]) {
      const html = renderToStaticMarkup(
        <TodoCheckRow
          title="Scaled"
          checked={false}
          fontSize={fontSize}
          onToggle={() => undefined}
        />,
      );
      expect(html).toContain(`font-size:${fontSize}px`);
      expect(html).toContain("h-[1.35em]");
    }
  });
});

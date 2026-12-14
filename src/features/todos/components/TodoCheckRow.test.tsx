import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TodoCheckRow } from "./TodoCheckRow";

describe("TodoCheckRow", () => {
  it("renders distinct SVG markers for every todo state", () => {
    const cases = [
      { status: "pending", props: { checked: false } },
      { status: "completed", props: { checked: true } },
      { status: "missed", props: { checked: false, missed: true } },
      { status: "cancelled", props: { checked: false, cancelled: true } },
    ] as const;

    for (const { status, props } of cases) {
      const html = renderToStaticMarkup(
        <TodoCheckRow title={status} {...props} onToggle={() => undefined} />,
      );
      expect(html).toContain(`data-todo-marker="${status}"`);
      expect(html).toContain('viewBox="0 0 16 16"');
      expect(html).not.toMatch(/[☑✕×]/);
    }
  });

  it("renders missed rows with semantic metadata and a compact transparent surface", () => {
    const html = renderToStaticMarkup(
      <TodoCheckRow
        title="Missed daily"
        checked={false}
        missed
        compact
        kind="daily"
        id="d1"
        date="2024-02-29"
        onToggle={() => undefined}
      />,
    );
    expect(html).toContain('data-todo-status="missed"');
    expect(html).toContain('data-todo-kind="daily"');
    expect(html).toContain("bg-caution-bg/60");
    expect(html).not.toContain("red-500");
    expect(html).not.toContain("bg-red-50");
  });

  it("keeps cancelled rows disabled and visually distinct", () => {
    const html = renderToStaticMarkup(
      <TodoCheckRow title="Cancelled" checked={false} cancelled onToggle={() => undefined} />,
    );
    expect(html).toContain('data-todo-status="cancelled"');
    expect(html).toContain('disabled=""');
    expect(html).toContain("line-through");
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
      expect(html).toContain("leading-[1.35]");
    }
  });
});

import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";

describe("app font stacks", () => {
  test("uses HarmonyOS Sans SC as the CJK fallback for monospace UI text", () => {
    const css = readFileSync(new URL("../src/App.css", import.meta.url), "utf8");

    expect(css).toMatch(/--font-mono:[\s\S]*"HarmonyOS Sans SC"[\s\S]*monospace;/);
  });

  test("keeps heatmap markers compact and distinguishes missed days", () => {
    const css = readFileSync(new URL("../src/App.css", import.meta.url), "utf8");

    expect(css).toMatch(/\.heatmap-marker-missed\s*\{[^}]*height:\s*1px;/);
    expect(css).toMatch(/\.heatmap-marker-inline\s*\{[^}]*position:\s*static;/);
  });
});

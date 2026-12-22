import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test, vi } from "vitest";
import { AboutPanel, formatDisplayVersion } from "./AboutPanel";

vi.mock("@tauri-apps/api/app", () => ({
  getVersion: vi.fn(() => Promise.resolve("1.0.4")),
}));

vi.mock("@tauri-apps/plugin-opener", () => ({
  openUrl: vi.fn(),
}));

vi.mock("../generated/contributors.json", () => ({
  default: [
    {
      login: "TestUser",
      avatar_url: "https://avatars.githubusercontent.com/u/1?v=4",
      html_url: "https://github.com/TestUser",
    },
  ],
}));

describe("AboutPanel", () => {
  test("formats Tauri build metadata as a dotted display version", () => {
    expect(formatDisplayVersion("1.2.0+29")).toBe("1.2.0.29");
    expect(formatDisplayVersion("1.2.0.29")).toBe("1.2.0.29");
  });

  test("renders app identity and manual update section", () => {
    const markup = renderToStaticMarkup(<AboutPanel onClose={vi.fn()} />);

    expect(markup).toContain("关于");
    expect(markup).toContain("花笺");
    expect(markup).toContain("轻量、优雅、现代化的本地便签工具");
    expect(markup).toContain("手动更新");
    expect(markup).toContain("便携版不提供应用内更新");
    expect(markup).toContain("打开发布页面");
  });

  test("renders github link, feedback link, releases entry, and contributors", () => {
    const markup = renderToStaticMarkup(<AboutPanel onClose={vi.fn()} />);

    expect(markup).toContain("GitHub");
    expect(markup).toContain("反馈问题");
    expect(markup).toContain("打开发布页面");
    expect(markup).toContain("许可证");
    expect(markup).toContain("贡献者");
    expect(markup).toContain("TestUser");
  });
});

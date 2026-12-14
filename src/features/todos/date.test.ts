import { describe, expect, it } from "vitest";
import {
  addDays,
  addMonths,
  formatLocalDateKey,
  formatShortDate,
  isPastDateKey,
  parseLocalDateKey,
} from "./date";

describe("local todo dates", () => {
  it("formats local calendar dates without UTC conversion", () => {
    expect(formatLocalDateKey(new Date(2024, 0, 1, 0, 0))).toBe("2024-01-01");
    expect(formatLocalDateKey(new Date(2024, 11, 31, 23, 59))).toBe("2024-12-31");
    expect(formatShortDate("2024-02-29")).toBe("02-29");
  });

  it("handles month ends, leap years and year boundaries", () => {
    expect(addDays("2024-01-31", 1)).toBe("2024-02-01");
    expect(addDays("2024-02-28", 1)).toBe("2024-02-29");
    expect(addDays("2023-02-28", 1)).toBe("2023-03-01");
    expect(addDays("2024-12-31", 1)).toBe("2025-01-01");
    expect(addMonths("2024-01-31", 1)).toBe("2024-02-29");
  });

  it("rejects impossible or non-canonical date keys", () => {
    expect(() => parseLocalDateKey("2023-02-29")).toThrow();
    expect(() => parseLocalDateKey("2024-2-01")).toThrow();
    expect(() => parseLocalDateKey("2024-02-01T00:00:00Z")).toThrow();
  });

  it("compares canonical local date keys", () => {
    expect(isPastDateKey("2024-01-01", "2024-01-02")).toBe(true);
    expect(isPastDateKey("2024-01-02", "2024-01-02")).toBe(false);
  });
});

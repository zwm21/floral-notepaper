import { describe, expect, it } from "vitest";
import { reconcileJournalDraft, type JournalDraftState } from "./journalState";

describe("journal draft reconciliation", () => {
  it("does not overwrite a dirty draft when a save refresh returns older content", () => {
    const current: JournalDraftState = {
      date: "2024-03-01",
      content: "alpha-BETA",
      savedContent: "alpha",
      dirty: true,
    };
    const result = reconcileJournalDraft(current, "2024-03-01", "alpha");
    expect(result.state.content).toBe("alpha-BETA");
    expect(result.state.savedContent).toBe("alpha");
    expect(result.state.dirty).toBe(true);
    expect(result.flush).toBeUndefined();
  });

  it("marks the draft clean when refreshed content catches up", () => {
    const current: JournalDraftState = {
      date: "2024-03-01",
      content: "alpha-BETA",
      savedContent: "alpha",
      dirty: true,
    };
    const result = reconcileJournalDraft(current, "2024-03-01", "alpha-BETA");
    expect(result.state.content).toBe("alpha-BETA");
    expect(result.state.dirty).toBe(false);
  });

  it("switches to the new day and requests a flush of the old dirty draft", () => {
    const current: JournalDraftState = {
      date: "2024-02-29",
      content: "before midnight",
      savedContent: "",
      dirty: true,
    };
    const result = reconcileJournalDraft(current, "2024-03-01", "");
    expect(result.state).toEqual({
      date: "2024-03-01",
      content: "",
      savedContent: "",
      dirty: false,
    });
    expect(result.flush).toEqual({ date: "2024-02-29", content: "before midnight" });
  });

  it("does not flush a clean draft across midnight", () => {
    const result = reconcileJournalDraft(
      { date: "2024-02-29", content: "saved", savedContent: "saved", dirty: false },
      "2024-03-01",
      "",
    );
    expect(result.flush).toBeUndefined();
  });
});

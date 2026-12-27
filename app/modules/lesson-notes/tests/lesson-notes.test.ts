import { describe, expect, it } from "vitest";
import { MAX_NOTE_LENGTH, noteDraft } from "~/modules/lesson-notes";

describe("noteDraft", () => {
  it("cannot save an untouched note", () => {
    expect(noteDraft("Generics", "Generics")).toEqual({
      length: 8,
      tooLong: false,
      unsaved: false,
      canSave: false,
    });
  });

  it("can save an edited note", () => {
    expect(noteDraft("Generics!", "Generics")).toEqual({
      length: 9,
      tooLong: false,
      unsaved: true,
      canSave: true,
    });
  });

  it("can save a first note when there is none yet", () => {
    expect(noteDraft("First", "").canSave).toBe(true);
  });

  it("cannot save a blank note", () => {
    expect(noteDraft("", "").canSave).toBe(false);
    expect(noteDraft("   \n", "").canSave).toBe(false);
    expect(noteDraft("   ", "old").unsaved).toBe(true);
    expect(noteDraft("   ", "old").canSave).toBe(false);
  });

  it("accepts a note exactly at the limit", () => {
    const draft = noteDraft("a".repeat(MAX_NOTE_LENGTH), "");
    expect(draft.tooLong).toBe(false);
    expect(draft.canSave).toBe(true);
  });

  it("refuses a note one character over the limit", () => {
    const draft = noteDraft("a".repeat(MAX_NOTE_LENGTH + 1), "");
    expect(draft.length).toBe(MAX_NOTE_LENGTH + 1);
    expect(draft.tooLong).toBe(true);
    expect(draft.canSave).toBe(false);
  });

  it("is saved once the server has stored the trimmed body", () => {
    const draft = noteDraft("Generics are neat  \n", "Generics are neat");
    expect(draft.unsaved).toBe(false);
    expect(draft.canSave).toBe(false);
  });

  it("counts the note as the server will store it, without edge whitespace", () => {
    const draft = noteDraft(`  ${"a".repeat(MAX_NOTE_LENGTH)}\n`, "");
    expect(draft.length).toBe(MAX_NOTE_LENGTH);
    expect(draft.tooLong).toBe(false);
    expect(draft.canSave).toBe(true);
  });
});

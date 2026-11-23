import { describe, expect, it } from "vitest";
import { outcomeOfLeaving } from "./name-leaving";

describe("leaving a name field", () => {
  it("saves a new name, trimmed", () => {
    expect(outcomeOfLeaving("  todo.txt ", "notes.txt", null)).toEqual({
      kind: "save",
      name: "todo.txt",
    });
  });

  it("gives up on an unchanged or empty name", () => {
    expect(outcomeOfLeaving("notes.txt", "notes.txt", null)).toEqual({
      kind: "give-up",
    });
    expect(outcomeOfLeaving("   ", "notes.txt", null)).toEqual({
      kind: "give-up",
    });
    expect(outcomeOfLeaving("", "", null)).toEqual({ kind: "give-up" });
  });

  it("gives up on the name it already sent, so a refusal is never sent twice", () => {
    expect(outcomeOfLeaving("song.mp3", "notes.txt", "song.mp3")).toEqual({
      kind: "give-up",
    });
    expect(outcomeOfLeaving("todo.txt", "notes.txt", "song.mp3")).toEqual({
      kind: "save",
      name: "todo.txt",
    });
  });
});

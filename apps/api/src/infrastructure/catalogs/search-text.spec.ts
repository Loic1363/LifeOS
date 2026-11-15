import { describe, expect, it } from "vitest";
import {
  containsTypedText,
  normalizeSearchText,
  withLastWordOrItsPrefix,
  withoutLastWord,
} from "./search-text.js";
import { TimedCache } from "./timed-cache.js";

describe("search text", () => {
  it("ignores case, accents and repeated spaces", () => {
    expect(normalizeSearchText("  L'Étranger   de  Camus ")).toBe(
      "l'etranger de camus",
    );
  });

  it("drops the last word only when several words are typed", () => {
    expect(withoutLastWord("breaking b")).toBe("breaking");
    expect(withoutLastWord("the office us")).toBe("the office");
    expect(withoutLastWord("friends")).toBeNull();
    expect(withoutLastWord("  ")).toBeNull();
  });

  it("sends a last word of three letters or more as itself or as a prefix", () => {
    expect(withLastWordOrItsPrefix("atomic hab")).toBe("atomic (hab OR hab*)");
    expect(withLastWordOrItsPrefix("les misérab")).toBe(
      "les (misérab OR misérab*)",
    );
    expect(withLastWordOrItsPrefix("atomic  habits ")).toBe(
      "atomic (habits OR habits*)",
    );
  });

  it("sends a short last word, or one with an apostrophe, as typed", () => {
    expect(withLastWordOrItsPrefix("le pe")).toBe("le pe");
    expect(withLastWordOrItsPrefix("l'étran")).toBe("l'étran");
    expect(withLastWordOrItsPrefix("")).toBe("");
  });

  it("finds the typed text inside a name whatever the accents", () => {
    expect(containsTypedText("Breaking Bad", "breaking b")).toBe(true);
    expect(containsTypedText("L'Étranger", "l'etran")).toBe(true);
    expect(containsTypedText("Breaking In", "breaking b")).toBe(false);
  });
});

describe("TimedCache", () => {
  it("keeps a value for its lifetime and forgets it afterwards", () => {
    let now = 1000;
    const cache = new TimedCache<string>(600_000, 10, () => now);
    cache.set("the office", "results");

    now += 599_999;
    expect(cache.get("the office")).toBe("results");
    now += 1;
    expect(cache.get("the office")).toBeUndefined();
    expect(cache.get("unknown")).toBeUndefined();
  });

  it("forgets the oldest entry beyond its capacity", () => {
    const cache = new TimedCache<number>(600_000, 2, () => 0);
    cache.set("a", 1);
    cache.set("b", 2);
    cache.set("a", 3);
    cache.set("c", 4);

    expect(cache.get("b")).toBeUndefined();
    expect(cache.get("a")).toBe(3);
    expect(cache.get("c")).toBe(4);
  });
});

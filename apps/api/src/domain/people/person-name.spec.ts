import { describe, expect, it } from "vitest";
import {
  displayPersonName,
  distinctPeople,
  normalizePersonName,
  samePerson,
} from "./person-name.js";

describe("the name of a person", () => {
  it("is shown without space around it or doubled inside it", () => {
    expect(displayPersonName("  Anne   Sophie ")).toBe("Anne Sophie");
    expect(displayPersonName("Romain")).toBe("Romain");
  });

  it("is matched without case", () => {
    expect(normalizePersonName("ROMAIN")).toBe("romain");
    expect(samePerson("Romain", "romain")).toBe(true);
  });

  it("is matched without accents", () => {
    expect(normalizePersonName("Zoé")).toBe("zoe");
    expect(samePerson("Zoé", "ZOE")).toBe(true);
    expect(samePerson("Loïc", "loic")).toBe(true);
    expect(samePerson("François", "Francois")).toBe(true);
  });

  it("is matched without extra spaces", () => {
    expect(samePerson(" Anne  Sophie", "anne sophie")).toBe(true);
  });

  it("stays different from another name", () => {
    expect(samePerson("Romain", "Romane")).toBe(false);
    expect(samePerson("Anne", "Anne Sophie")).toBe(false);
  });
});

describe("distinctPeople", () => {
  it("keeps the first spelling of each person, in order", () => {
    expect(distinctPeople(["Zoé", "Romain", "zoe", " ROMAIN "])).toEqual([
      "Zoé",
      "Romain",
    ]);
  });

  it("keeps nobody from an empty list", () => {
    expect(distinctPeople([])).toEqual([]);
  });
});

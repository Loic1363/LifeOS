import { describe, expect, it } from "vitest";
import { inNameOrder } from "./person.js";

describe("inNameOrder", () => {
  it("orders people by name, whatever the case or the accents", () => {
    expect(
      inNameOrder([
        { id: 1, name: "Zoé" },
        { id: 2, name: "émile" },
        { id: 3, name: "Anne" },
        { id: 4, name: "romain" },
      ]).map((person) => person.name),
    ).toEqual(["Anne", "émile", "romain", "Zoé"]);
  });

  it("leaves the list it was given untouched", () => {
    const people = [
      { id: 1, name: "Sarah" },
      { id: 2, name: "Anne" },
    ];

    inNameOrder(people);

    expect(people.map((person) => person.name)).toEqual(["Sarah", "Anne"]);
  });
});

import { describe, expect, it } from "vitest";
import { typeset, withFrenchSpaces } from "./french-typography";

describe("French typography", () => {
  it("makes the space before punctuation non-breaking", () => {
    expect(withFrenchSpaces("Clair : oui ; non ! quoi ?")).toBe(
      "Clair\u00a0: oui\u202f; non\u202f! quoi\u202f?",
    );
  });

  it("makes the spaces inside quotation marks non-breaking", () => {
    expect(withFrenchSpaces("« Sommeil »")).toBe("«\u00a0Sommeil\u00a0»");
  });

  it("keeps a number with its unit and a percentage together", () => {
    expect(withFrenchSpaces("81 kg, 12 min, 90 %, 3 matins")).toBe(
      "81\u00a0kg, 12\u00a0min, 90\u00a0%, 3 matins",
    );
  });

  it("leaves a time of day as it is", () => {
    expect(withFrenchSpaces("à 09:05")).toBe("à 09:05");
  });

  it("applies to texts, lists and sentences at any depth", () => {
    const catalogue = typeset({
      title: "Sûr ?",
      list: ["a : b"],
      inner: { sentence: (name: string) => `Voir : ${name}` },
    });

    expect(catalogue.title).toBe("Sûr\u202f?");
    expect(catalogue.list).toEqual(["a\u00a0: b"]);
    expect(catalogue.inner.sentence("x")).toBe("Voir\u00a0: x");
  });
});

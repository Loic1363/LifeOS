import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  PERSON_TONES,
  PersonAvatar,
  avatarsShown,
  initialOf,
  personToneOf,
} from "./PersonAvatar";

describe("the color of a person", () => {
  it("always gives the same id the same color, from ten tokens", () => {
    for (const id of [1, 2, 9, 10, 11, 47, 1000]) {
      expect(personToneOf(id)).toBe(personToneOf(id));
    }
    expect(PERSON_TONES).toHaveLength(10);
    expect(personToneOf(1)).toBe("one");
    expect(personToneOf(10)).toBe("zero");
    expect(personToneOf(23)).toBe("three");
    expect(
      new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(personToneOf)).size,
    ).toBe(10);
  });

  it("repeats past ten people, as the decision says", () => {
    expect(personToneOf(4)).toBe(personToneOf(14));
  });
});

describe("PersonAvatar", () => {
  it("draws the initial in the color of the person, and keeps the name for the hover", () => {
    render(<PersonAvatar person={{ id: 12, name: "élodie" }} />);

    const avatar = document.querySelector('[data-part="avatar"]');
    expect(avatar).toHaveAttribute("data-person", "two");
    expect(avatar).toHaveTextContent("É");
    expect(screen.getByText("élodie")).toBeInTheDocument();
  });

  it("takes the first letter of a name, accents and spaces included", () => {
    expect(initialOf("  zoé")).toBe("Z");
    expect(initialOf("Örjan")).toBe("Ö");
  });
});

describe("avatarsShown", () => {
  it("keeps room for the count of the others when not everyone fits", () => {
    expect(avatarsShown(4, 6)).toBe(4);
    expect(avatarsShown(6, 6)).toBe(6);
    expect(avatarsShown(9, 6)).toBe(5);
    expect(avatarsShown(3, 0)).toBe(0);
  });
});

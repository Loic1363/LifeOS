import { describe, expect, it } from "vitest";
import {
  FIRST_GUIDE_SECTION,
  GUIDE_SECTIONS,
  guideSectionNamed,
  movedGuideSection,
} from "./guide-sections";

describe("the sections of the style guide", () => {
  it("start with the colors, at the slug colors", () => {
    expect(FIRST_GUIDE_SECTION).toBe("colors");
    expect(GUIDE_SECTIONS[0]).toMatchObject({
      slug: "colors",
      label: "Colors",
    });
    expect(guideSectionNamed("colors")?.label).toBe("Colors");
    expect(guideSectionNamed("colours")).toBeNull();
  });

  it("know where a section that moved went, and nothing else", () => {
    expect(movedGuideSection("colours")).toBe("colors");
    expect(movedGuideSection("colors")).toBeNull();
    expect(movedGuideSection("wallpapers")).toBeNull();
    expect(movedGuideSection("toString")).toBeNull();
    expect(movedGuideSection(undefined)).toBeNull();
  });
});

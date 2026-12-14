import { describe, expect, it } from "vitest";
import { CLASSIC_STYLE_ID, interfaceStyleRegistry } from "../style";
import { STYLE_OVERRIDES } from "./style-overrides";

describe("the overrides of the styles", () => {
  it("only name registered styles", () => {
    for (const styleId of Object.keys(STYLE_OVERRIDES)) {
      expect(interfaceStyleRegistry.find(styleId), styleId).not.toBeNull();
    }
  });

  it("leave Classic without any override, as the reference of every component", () => {
    expect(STYLE_OVERRIDES[CLASSIC_STYLE_ID]).toBeUndefined();
  });

  it("override each component at most once per style", () => {
    for (const [styleId, overrides] of Object.entries(STYLE_OVERRIDES)) {
      const slots = overrides.map((override) => override.slotName);
      expect(new Set(slots).size, styleId).toBe(slots.length);
    }
  });
});

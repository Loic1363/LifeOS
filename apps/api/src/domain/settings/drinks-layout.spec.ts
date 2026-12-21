import { describe, expect, it } from "vitest";
import {
  DEFAULT_DRINKS_LAYOUT,
  DRINKS_LAYOUTS,
  drinksLayoutNamed,
} from "./drinks-layout.js";

describe("the layouts of Drinks", () => {
  it("are the tabs, the default, and the sidebar", () => {
    expect(DRINKS_LAYOUTS).toEqual(["tabs", "sidebar"]);
    expect(DEFAULT_DRINKS_LAYOUT).toBe("tabs");
  });

  it("are found by their name, and no other", () => {
    expect(drinksLayoutNamed("sidebar")).toBe("sidebar");
    expect(drinksLayoutNamed("Sidebar")).toBeNull();
    expect(drinksLayoutNamed("")).toBeNull();
  });
});

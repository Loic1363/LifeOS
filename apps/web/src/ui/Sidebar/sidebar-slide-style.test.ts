import { describe, expect, it } from "vitest";
import globalStyles from "../../style/global.css?raw";
import sidebarStyles from "./Sidebar.module.css?raw";

const REDUCED_MOTION =
  /@media \(prefers-reduced-motion: reduce\) \{\s*\*,\s*\*::before,\s*\*::after \{([^}]*)\}/;

describe("the slide of the sidebar", () => {
  it("is drawn only by animations with the duration of a drawer, in two opposite directions", () => {
    expect(
      [...sidebarStyles.matchAll(/animation: ([^;]+);/g)].map(
        ([, animation]) => animation,
      ),
    ).toEqual([
      "page-in var(--motion-drawer) ease-out",
      "menu-out var(--motion-drawer) ease-out forwards",
    ]);
    expect(
      [...sidebarStyles.matchAll(/animation-name: ([^;]+);/g)].map(
        ([, name]) => name,
      ),
    ).toEqual(["menu-in", "page-out"]);
  });

  it("does not move with reduced motion", () => {
    expect(REDUCED_MOTION.exec(globalStyles)?.[1]).toContain(
      "animation-duration: 0s !important;",
    );
  });
});

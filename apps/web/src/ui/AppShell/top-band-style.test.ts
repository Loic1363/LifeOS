import { describe, expect, it } from "vitest";
import sidebarStyles from "../Sidebar/Sidebar.module.css?raw";
import shellStyles from "./AppShell.module.css?raw";

function bodyOf(css: string, selector: string): string {
  const start = css.lastIndexOf(`${selector} {`);
  return start === -1 ? "" : css.slice(start, css.indexOf("}", start));
}

describe("the band of the top bar", () => {
  it("has one background and a hairline under the logo, not beside it", () => {
    const band = '.shell[data-band="true"] .rail';

    expect(bodyOf(shellStyles, band)).toContain("border-right: none;");
    expect(bodyOf(shellStyles, band)).toContain(
      "background: var(--color-surface-topbar);",
    );
    expect(bodyOf(sidebarStyles, '[data-band="true"] .header')).toContain(
      "background: var(--color-surface-topbar);",
    );
    expect(bodyOf(shellStyles, `${band}::before`)).toContain("border-bottom:");
    expect(bodyOf(shellStyles, `${band}::after`)).toContain(
      "top: var(--size-topbar);",
    );
  });

  it("stays still while the sidebar scrolls under it", () => {
    expect(bodyOf(sidebarStyles, '[data-band="true"] .sidebar')).toContain(
      "overflow: clip;",
    );
    expect(bodyOf(sidebarStyles, '[data-band="true"] .sections')).toContain(
      "overflow-y: auto;",
    );
  });
});

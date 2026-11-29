import { describe, expect, it } from "vitest";
import filesStyles from "./files.module.css?raw";

function ruleOf(selector: string): string {
  const start = filesStyles.indexOf(`\n${selector} {`);
  if (start === -1) {
    throw new Error(`No rule for ${selector}`);
  }
  return filesStyles.slice(start, filesStyles.indexOf("}", start));
}

describe("the explorer on a desktop", () => {
  it("fills the content area without an outer margin, border or rounded corner", () => {
    const explorer = ruleOf(".explorer");
    const sheet = ruleOf(".sheet");

    expect(explorer).toContain("flex: 1;");
    expect(explorer).not.toContain("padding");
    expect(filesStyles).not.toContain('[data-width="wide"] .explorer');
    expect(sheet).toContain("flex: 1;");
    expect(sheet).toContain("overflow: hidden;");
    expect(sheet).not.toContain("border");
  });

  it("scrolls the file list and the navigation pane inside it, never the page", () => {
    expect(ruleOf(".mainView")).toContain("overflow: auto;");
    expect(ruleOf(".navigationScroll")).toContain("overflow-y: auto;");
    expect(ruleOf(".panes")).toContain("min-height: 0;");
  });

  it("keeps its inner dividers", () => {
    expect(ruleOf(".addressBar")).toContain(
      "border-bottom: var(--border-hairline) solid var(--color-hairline);",
    );
    expect(ruleOf(".toolbarRow")).toContain(
      "border-bottom: var(--border-hairline) solid var(--color-hairline);",
    );
  });
});

describe("the explorer on a phone", () => {
  it("runs its list from one edge of the screen to the other, its rows in the page gutter", () => {
    const list = ruleOf(".browser .narrowList");

    expect(list).toContain("margin-inline: calc(-1 * var(--page-gutter));");
    expect(list).toContain("border-inline: none;");
    expect(list).toContain("border-radius: 0;");
    expect(ruleOf(".browser .narrowRow")).toContain(
      "padding-right: var(--page-gutter);",
    );
    expect(ruleOf(".browser .narrowCheck")).toContain(
      "padding-left: var(--page-gutter);",
    );
    expect(ruleOf(".browser .trashCard")).toContain(
      "padding-inline: var(--page-gutter);",
    );
  });
});

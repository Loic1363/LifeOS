import { describe, expect, it } from "vitest";

const stylesheets = import.meta.glob<string>("../**/*.module.css", {
  query: "?raw",
  import: "default",
  eager: true,
});

interface StyleRule {
  readonly file: string;
  readonly selector: string;
  readonly body: string;
}

const RULE = /([^{}]+)\{([^{}]*)\}/g;

function rulesOf(file: string, text: string): StyleRule[] {
  return [...text.matchAll(RULE)].map(([, selector = "", body = ""]) => ({
    file: file.slice(file.lastIndexOf("/") + 1),
    selector: selector.trim().replace(/\s+/g, " "),
    body,
  }));
}

const rules = Object.entries(stylesheets).flatMap(([file, text]) =>
  rulesOf(file, text),
);

const stickyRules = rules.filter((rule) =>
  rule.body.includes("position: sticky;"),
);

const nameOf = (rule: StyleRule): string => `${rule.file} ${rule.selector}`;

const SHELL_ITSELF = [
  "AppShell.module.css .rail",
  "AppShell.module.css .topBar",
];

const INSIDE_THEIR_OWN_SCROLLER = [
  "files.module.css thead .headCell, thead .checkCell, thead .fillerCell",
];

const AT_THE_BOTTOM = [
  "files.module.css .phoneSelection",
  "files.module.css .dropHint",
];

describe("sticky elements", () => {
  it("are all known, so that a new one is checked against the top bar", () => {
    expect(stickyRules.map(nameOf).sort()).toEqual(
      [
        ...SHELL_ITSELF,
        ...INSIDE_THEIR_OWN_SCROLLER,
        ...AT_THE_BOTTOM,
        "style-guide.module.css .menu",
      ].sort(),
    );
  });

  it("stick under the top bar, one gutter below it, when the page itself scrolls", () => {
    const underTheTopBar = stickyRules.filter(
      (rule) =>
        ![
          ...SHELL_ITSELF,
          ...INSIDE_THEIR_OWN_SCROLLER,
          ...AT_THE_BOTTOM,
        ].includes(nameOf(rule)),
    );

    expect(underTheTopBar.length).toBeGreaterThan(0);
    for (const rule of underTheTopBar) {
      expect(rule.body, nameOf(rule)).toContain("top: var(--sticky-top);");
    }
  });

  it("keep the shell at the top of the window and the bottom ones off the top", () => {
    for (const rule of stickyRules) {
      const name = nameOf(rule);
      if (
        SHELL_ITSELF.includes(name) ||
        INSIDE_THEIR_OWN_SCROLLER.includes(name)
      ) {
        expect(rule.body, name).toContain("top: 0;");
      }
      if (AT_THE_BOTTOM.includes(name)) {
        expect(rule.body, name).not.toMatch(/(?:^|[\s;])top:/);
        expect(rule.body, name).toMatch(/(?:^|[\s;])bottom:/);
      }
    }
  });

  it("use one offset, set by the shell for its width from the tokens of the top bar", () => {
    const shell = (selector: string): string =>
      rules.find(
        (rule) =>
          rule.file === "AppShell.module.css" && rule.selector === selector,
      )?.body ?? "";

    expect(shell(".shell")).toContain(
      "--sticky-top: var(--sticky-top-regular);",
    );
    expect(shell('.shell[data-width="wide"]')).toContain(
      "--sticky-top: var(--sticky-top-wide);",
    );
    expect(shell('.shell[data-layout="narrow"]')).toContain(
      "--sticky-top: var(--sticky-top-narrow);",
    );
    expect(
      rules.filter((rule) =>
        /\btop: calc\(var\(--size-topbar\)/.test(rule.body),
      ),
    ).toEqual([]);
  });
});

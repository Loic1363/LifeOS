import { describe, expect, it } from "vitest";
import {
  notesSummary,
  parseInline,
  parseReleaseNotes,
  safeLink,
} from "./release-notes";

const BASE = "https://github.com/owner/lifeos/blob/v0.2.0/";

describe("parseReleaseNotes", () => {
  it("reads the section of the changelog the release workflow publishes", () => {
    const notes = [
      "- 0033 — In-app updates ([report](docs/reports/0033-in-app-updates.md))",
      "- 0034 — **Home** upkeep with `npm run release`",
    ].join("\n");
    expect(parseReleaseNotes(notes, BASE)).toEqual([
      {
        kind: "list",
        items: [
          [
            { kind: "text", text: "0033 — In-app updates (" },
            {
              kind: "link",
              text: "report",
              href: "https://github.com/owner/lifeos/blob/v0.2.0/docs/reports/0033-in-app-updates.md",
            },
            { kind: "text", text: ")" },
          ],
          [
            { kind: "text", text: "0034 — " },
            { kind: "strong", text: "Home" },
            { kind: "text", text: " upkeep with " },
            { kind: "code", text: "npm run release" },
          ],
        ],
      },
    ]);
  });

  it("keeps headings, paragraphs joined across lines, and lists apart", () => {
    const blocks = parseReleaseNotes(
      "## What changed\r\nA first line\nand its end.\n\n* one\n* two\n\nLast words.",
      BASE,
    );
    expect(blocks.map((block) => block.kind)).toEqual([
      "heading",
      "paragraph",
      "list",
      "paragraph",
    ]);
    expect(blocks[1]).toEqual({
      kind: "paragraph",
      inline: [{ kind: "text", text: "A first line and its end." }],
    });
    expect(notesSummary(blocks)).toBe("2 changes");
  });

  it("never turns markup into anything but text", () => {
    expect(parseInline("<img src=x onerror=alert(1)>", BASE)).toEqual([
      { kind: "text", text: "<img src=x onerror=alert(1)>" },
    ]);
  });
});

describe("safeLink", () => {
  it.each([
    [
      "docs/reports/0033.md",
      "https://github.com/owner/lifeos/blob/v0.2.0/docs/reports/0033.md",
    ],
    [
      "https://github.com/owner/lifeos/releases",
      "https://github.com/owner/lifeos/releases",
    ],
    ["javascript:alert(1)", null],
    ["http://github.com/owner", null],
    ["https://evil.example/phish", null],
    ["//evil.example/x", null],
  ])("resolves %s to %s", (href, expected) => {
    expect(safeLink(href, BASE)).toBe(expected);
  });
});

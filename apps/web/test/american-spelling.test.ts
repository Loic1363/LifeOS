import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const sources = import.meta.glob<string>(
  [
    "../src/**/*.{ts,tsx}",
    "!../src/**/*.test.{ts,tsx}",
    "!../src/language/messages/fr/**",
  ],
  { query: "?raw", import: "default", eager: true },
);

const BRITISH =
  /\b(?:colour\w*|grey\w*|centre\w*|centred|behaviour\w*|organis\w*|favourite\w*|\w*metres?|\w*litres?|programme\w*|analys(?:e|ed|es|ing)|recognis\w*|realis\w*|summaris\w*|cancell\w*|labell\w*|travell\w*|catalogue\w*|dialogue\w*|licence|defence|judgement|ageing|whilst|amongst|learnt|labour\w*|honour\w*|neighbour\w*|flavour\w*|humour\w*|fibre\w*|theatre\w*|normalis\w*|optimis\w*|minimis\w*|maximis\w*|prioritis\w*|customis\w*|apologis\w*|emphasis(?:e|ed|es|ing))\b/i;

const QUOTED =
  /"((?:[^"\\\n]|\\.)*)"|'((?:[^'\\\n]|\\.)*)'|`((?:[^`\\]|\\.)*)`/g;

const JSX_TEXT = />([^<>{}]*[A-Za-z][^<>{}]*)</g;

const NOT_SHOWN = new Set([
  "../src/style/theme-contrast.ts",
  "../src/data/http/upload-request.ts",
]);

const INTERPOLATION = /\$\{[^{}]*\}/g;

function shownTexts(source: string): string[] {
  const quoted = [...source.matchAll(QUOTED)].map(
    ([, double, single, template]) => double ?? single ?? template ?? "",
  );
  const jsx = [...source.matchAll(JSX_TEXT)].map(([, text = ""]) => text);
  return [...quoted, ...jsx]
    .map((text) => text.replace(INTERPOLATION, " ").replace(/\s+/g, " ").trim())
    .filter((text) => text.includes(" ") || /^[A-Z]/.test(text));
}

function britishIn(texts: readonly string[]): string[] {
  return texts.flatMap((text) => {
    const found = BRITISH.exec(text);
    return found === null ? [] : [`${found[0]} in “${text}”`];
  });
}

describe("the interface text", () => {
  it("is found in the sources, apart from the names of the contrast pairs and an internal error", () => {
    const texts = Object.values(sources).flatMap(shownTexts);
    expect(texts.length).toBeGreaterThan(1000);
    expect(texts).toContain("Cropped to a square from its center.");
    expect(Object.keys(sources)).toEqual(
      expect.arrayContaining([...NOT_SHOWN]),
    );
  });

  it("uses American spelling", () => {
    const found = Object.entries(sources)
      .filter(([path]) => !NOT_SHOWN.has(path))
      .flatMap(([path, source]) =>
        britishIn(shownTexts(source)).map((text) => `${path}: ${text}`),
      );
    expect(found).toEqual([]);
  });

  it("reports a British spelling", () => {
    expect(
      britishIn(
        shownTexts('const label = "Calendar colour"; <p>Grey</p> "cancelled";'),
      ),
    ).toEqual(["colour in “Calendar colour”", "Grey in “Grey”"]);
  });
});

describe("the names and descriptions of achievements and missions", () => {
  it.each(["achievements.json", "missions.json"])(
    "use American spelling in %s",
    (file) => {
      const shown = [
        ...readFileSync(`../../config/${file}`, "utf8").matchAll(
          /"(?:name|description)": "([^"]*)"/g,
        ),
      ].map(([, text = ""]) => text);

      expect(shown.length).toBeGreaterThan(10);
      expect(britishIn(shown)).toEqual([]);
    },
  );
});

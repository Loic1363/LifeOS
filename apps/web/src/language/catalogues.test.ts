import { describe, expect, it } from "vitest";
import { leavesOf, quotedTexts } from "../../test/shown-texts";
import { messagesOf } from ".";

const english = leavesOf(messagesOf("en"));
const french = leavesOf(messagesOf("fr"));

const frenchSources = import.meta.glob<string>("./messages/fr/*.ts", {
  query: "?raw",
  import: "default",
  eager: true,
});

const INTERPOLATION = /\$\{(?:[^{}]|\{[^{}]*\})*\}/g;

const frenchTexts = Object.entries(frenchSources).flatMap(([path, source]) =>
  quotedTexts(source)
    .filter((text) => !text.startsWith("."))
    .map((text) => ({ path, text: text.replace(INTERPOLATION, "x") })),
);

const ENGLISH_GLOSSARY = [
  "LifeOS",
  "Atlas",
  "Classic",
  "Source",
  "Body Battery",
  "Insights",
  "Garmin",
  "GitHub",
  "YouTube",
  "Dawarich",
  "RESET",
];

describe("the catalogues", () => {
  it("hold the same messages, texts where the other has texts and sentences where it has sentences", () => {
    const kinds = (leaves: ReadonlyMap<string, unknown>): string[] =>
      [...leaves].map(([path, value]) => `${path}: ${typeof value}`).sort();

    expect(english.size).toBeGreaterThan(100);
    expect(kinds(french)).toEqual(kinds(english));
  });

  it("hold no empty text", () => {
    const empty = [...english, ...french]
      .filter(([, value]) => typeof value === "string" && value.trim() === "")
      .map(([path]) => path);

    expect(empty).toEqual([]);
  });
});

describe("the French texts", () => {
  it("use typographic apostrophes and French quotation marks", () => {
    expect(
      frenchTexts.filter(({ text }) => /\p{L}'\p{L}|[“”"]/u.test(text)),
    ).toEqual([]);
  });

  it("leave a space before a colon, a semicolon, a question mark and an exclamation mark", () => {
    expect(
      frenchTexts.filter(({ text }) => /[\p{L}\d»)][:;!?](?=\s|$)/u.test(text)),
    ).toEqual([]);
  });

  it("speak to the user with vous, never with tu", () => {
    expect(
      frenchTexts.filter(({ text }) =>
        /(?<![\p{L}’])(?:tu|toi|ton|tes|ta|te|t’\p{L}+)(?![\p{L}’])/iu.test(
          text,
        ),
      ),
    ).toEqual([]);
  });

  it("keep the names of the glossary in English, wherever the English text has them", () => {
    const changed = [...english].flatMap(([path, text]) => {
      const translated = french.get(path);
      return typeof text === "string" && typeof translated === "string"
        ? ENGLISH_GLOSSARY.filter(
            (name) => text.includes(name) && !translated.includes(name),
          ).map((name) => `${path}: ${name}`)
        : [];
    });

    expect(changed).toEqual([]);
  });

  it("write breaking spaces nowhere around French punctuation once typeset", () => {
    const loose = [...french].filter(
      ([, value]) => typeof value === "string" && / [:;!?»%]|« /.test(value),
    );

    expect(loose).toEqual([]);
  });
});

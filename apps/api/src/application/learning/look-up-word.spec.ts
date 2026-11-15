import { describe, expect, it } from "vitest";
import type {
  Dictionary,
  DictionaryEntry,
  DictionarySense,
  Pronunciation,
  PronunciationSource,
  TranslationBatch,
  TranslationOutcome,
  Translator,
} from "./dictionary.js";
import {
  LookUpWord,
  MACHINE_TRANSLATIONS_MAX,
  dictionaryFrenchFirst,
  withoutUsageLabels,
} from "./look-up-word.js";

function sense(
  definition: string,
  translation: string | null = null,
): DictionarySense {
  return { partOfSpeech: "verb", definition, example: null, translation };
}

function entry(
  headword: string,
  senses: readonly DictionarySense[],
  extras: Partial<DictionaryEntry> = {},
): DictionaryEntry {
  return {
    headword,
    phonetic: null,
    sourceUrl: null,
    senses,
    baseForm: null,
    ...extras,
  };
}

class ScriptedDictionary implements Dictionary {
  readonly asked: string[] = [];

  constructor(
    private readonly entries: Readonly<Record<string, DictionaryEntry>>,
  ) {}

  entry(term: string): Promise<DictionaryEntry | null> {
    this.asked.push(term);
    return Promise.resolve(this.entries[term] ?? null);
  }
}

class ScriptedTranslator implements Translator {
  readonly batches: { texts: readonly string[]; context: string }[] = [];

  constructor(private readonly outcome: TranslationOutcome = "complete") {}

  translate(
    texts: readonly string[],
    context: string,
  ): Promise<TranslationBatch> {
    this.batches.push({ texts, context });
    return Promise.resolve({
      translations: texts.map((text) =>
        this.outcome === "complete" ? `fr(${text})` : null,
      ),
      outcome: this.outcome,
    });
  }
}

class ScriptedPronunciations implements PronunciationSource {
  readonly asked: string[] = [];

  constructor(private readonly found: Pronunciation | null = null) {}

  find(term: string): Promise<Pronunciation | null> {
    this.asked.push(term);
    return Promise.resolve(this.found);
  }

  audio(): Promise<null> {
    return Promise.resolve(null);
  }
}

function lookUp(
  entries: Readonly<Record<string, DictionaryEntry>>,
  parts: {
    translator?: ScriptedTranslator;
    pronunciations?: ScriptedPronunciations;
  } = {},
) {
  const dictionary = new ScriptedDictionary(entries);
  const translator = parts.translator ?? new ScriptedTranslator();
  const pronunciations = parts.pronunciations ?? new ScriptedPronunciations();
  return {
    dictionary,
    translator,
    pronunciations,
    useCase: new LookUpWord(dictionary, translator, pronunciations),
  };
}

describe("LookUpWord", () => {
  it("asks the term as typed, then in lower case, then without a leading to, and stops at the first entry", async () => {
    const { dictionary, useCase } = lookUp({
      "get along": entry("get along", [
        sense("To coexist well.", "s'entendre"),
      ]),
    });

    const found = await useCase.execute("  To  Get Along ");

    expect(dictionary.asked).toEqual([
      "To Get Along",
      "to get along",
      "Get Along",
      "get along",
    ]);
    expect(found.term).toBe("To Get Along");
    expect(found.headword).toBe("get along");
    expect(found.found).toBe(true);
  });

  it("asks once for a plain lower-case word", async () => {
    const { dictionary, useCase } = lookUp({
      awkward: entry("awkward", [sense("Embarrassing.", "embarrassant")]),
    });

    await useCase.execute("awkward");

    expect(dictionary.asked).toEqual(["awkward"]);
  });

  it("offers the base form of an inflected form, and keeps the form when the base is unknown", async () => {
    const form = entry(
      "working out",
      [sense("present participle and gerund of work out")],
      { baseForm: "work out" },
    );
    const known = lookUp({
      "working out": form,
      "work out": entry("work out", [sense("To exercise.", "s'entraîner")]),
    });
    const unknown = lookUp({ "working out": form });

    expect((await known.useCase.execute("working out")).headword).toBe(
      "work out",
    );
    expect((await unknown.useCase.execute("working out")).headword).toBe(
      "working out",
    );
    expect(unknown.dictionary.asked).toEqual(["working out", "work out"]);
  });

  it("keeps the French of the dictionary and translates only the definitions without it", async () => {
    const { translator, useCase } = lookUp({
      "work out": entry("work out", [
        sense("To calculate.", "calculer"),
        sense("To succeed."),
        sense("To exercise.", "s'entraîner"),
      ]),
    });

    const found = await useCase.execute("work out");

    expect(translator.batches).toEqual([
      { texts: ["To succeed."], context: "work out" },
    ]);
    expect(
      found.senses.map((each) => [each.translation, each.translationOrigin]),
    ).toEqual([
      ["calculer", "dictionary"],
      ["s'entraîner", "dictionary"],
      ["fr(To succeed.)", "machine"],
    ]);
    expect(found.translation).toBe("complete");
  });

  it("translates twelve definitions at most and leaves the others without French", async () => {
    const definitions = Array.from(
      { length: MACHINE_TRANSLATIONS_MAX + 3 },
      (_, position) => `Definition ${String(position + 1)}.`,
    );
    const { translator, useCase } = lookUp({
      set: entry(
        "set",
        definitions.map((definition) => sense(definition)),
      ),
    });

    const found = await useCase.execute("set");

    expect(translator.batches[0]?.texts).toHaveLength(12);
    expect(
      found.senses.filter((each) => each.translationOrigin === "machine"),
    ).toHaveLength(12);
    expect(found.senses.slice(12).map((each) => each.translation)).toEqual([
      null,
      null,
      null,
    ]);
  });

  it("translates a definition without its usage labels, and keeps them in the English definition", async () => {
    const { translator, useCase } = lookUp({
      "work out": entry("work out", [
        sense(
          "(intransitive) To succeed; to result in a satisfactory situation.",
        ),
        sense("(transitive, intransitive) (mining) To remove all the mineral."),
      ]),
    });

    const found = await useCase.execute("work out");

    expect(translator.batches[0]?.texts).toEqual([
      "To succeed; to result in a satisfactory situation.",
      "To remove all the mineral.",
    ]);
    expect(found.senses[0]).toMatchObject({
      definition:
        "(intransitive) To succeed; to result in a satisfactory situation.",
      translation: "fr(To succeed; to result in a satisfactory situation.)",
      translationOrigin: "machine",
    });
    expect(withoutUsageLabels("(colloquial) A disappointment.")).toBe(
      "A disappointment.",
    );
    expect(withoutUsageLabels("To exercise (at the gym).")).toBe(
      "To exercise (at the gym).",
    );
    expect(withoutUsageLabels("(dated)")).toBe("(dated)");
  });

  it("lists first the senses the dictionary gives in French, each group in dictionary order", () => {
    const lookupSense = (
      definition: string,
      translationOrigin: "dictionary" | "machine" | null,
    ) => ({
      partOfSpeech: "verb" as const,
      definition,
      translation: translationOrigin === null ? null : "fr",
      translationOrigin,
      example: null,
    });

    expect(
      dictionaryFrenchFirst([
        lookupSense("first", "machine"),
        lookupSense("second", "dictionary"),
        lookupSense("third", null),
        lookupSense("fourth", "dictionary"),
      ]).map((each) => each.definition),
    ).toEqual(["second", "fourth", "first", "third"]);
  });

  it("does not call the translator when every sense has its French", async () => {
    const { translator, useCase } = lookUp({
      awkward: entry("awkward", [sense("Embarrassing.", "embarrassant")]),
    });

    const found = await useCase.execute("awkward");

    expect(translator.batches).toEqual([]);
    expect(found.translation).toBe("complete");
  });

  it.each(["allowance_used_up", "unavailable"] as const)(
    "reports %s and still offers the senses",
    async (outcome) => {
      const { useCase } = lookUp(
        {
          "work out": entry("work out", [
            sense("To calculate.", "calculer"),
            sense("To succeed."),
          ]),
        },
        { translator: new ScriptedTranslator(outcome) },
      );

      const found = await useCase.execute("work out");

      expect(found.translation).toBe(outcome);
      expect(found.senses.map((each) => each.translation)).toEqual([
        "calculer",
        null,
      ]);
    },
  );

  it("takes the phonetics of the dictionary first, and the pronunciation of the headword", async () => {
    const pronunciation = {
      phonetic: "/from-the-recording/",
      audioAddress: "https://upload.wikimedia.org/work_out.mp3",
    };
    const withPhonetic = lookUp(
      {
        "work out": entry("work out", [sense("To exercise.", "s'entraîner")], {
          phonetic: "/ˌwɝk ˈaʊt/",
          sourceUrl: "https://en.wiktionary.org/wiki/work%20out",
        }),
      },
      { pronunciations: new ScriptedPronunciations(pronunciation) },
    );
    const withoutPhonetic = lookUp(
      { "work out": entry("work out", [sense("To exercise.", "s'entraîner")]) },
      { pronunciations: new ScriptedPronunciations(pronunciation) },
    );

    expect(await withPhonetic.useCase.execute("Work out")).toMatchObject({
      phonetic: "/ˌwɝk ˈaʊt/",
      pronunciationSource: "https://upload.wikimedia.org/work_out.mp3",
      sourceUrl: "https://en.wiktionary.org/wiki/work%20out",
    });
    expect(withPhonetic.pronunciations.asked).toEqual(["work out"]);
    expect((await withoutPhonetic.useCase.execute("work out")).phonetic).toBe(
      "/from-the-recording/",
    );
  });

  it("suggests a translation of the term when no dictionary knows it, without asking for a pronunciation", async () => {
    const { translator, pronunciations, useCase } = lookUp({});

    const found = await useCase.execute("assistant to the regional manager");

    expect(found).toEqual({
      term: "assistant to the regional manager",
      headword: "assistant to the regional manager",
      found: false,
      phonetic: null,
      pronunciationSource: null,
      sourceUrl: null,
      senses: [],
      termTranslation: "fr(assistant to the regional manager)",
      translation: "complete",
    });
    expect(translator.batches).toHaveLength(1);
    expect(pronunciations.asked).toEqual([]);
  });

  it("lets a failure of the dictionary through", async () => {
    const failing: Dictionary = {
      entry: () => Promise.reject(new Error("the dictionary is down")),
    };
    const useCase = new LookUpWord(
      failing,
      new ScriptedTranslator(),
      new ScriptedPronunciations(),
    );

    await expect(useCase.execute("work out")).rejects.toThrow(
      "the dictionary is down",
    );
  });
});

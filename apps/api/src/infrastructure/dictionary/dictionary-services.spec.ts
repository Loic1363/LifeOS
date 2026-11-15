import { describe, expect, it } from "vitest";
import {
  FakeCatalogServer,
  audioReply,
  dictionaryFixture,
  dictionaryFixtureText,
  jsonLinesReply,
  jsonReply,
  textReply,
} from "../../../test/fake-catalog-server.js";
import { CatalogUnavailableError } from "../../application/learning/catalogs.js";
import {
  DEEPL_FREE_URL,
  DEEPL_PAID_URL,
  type DictionaryServices,
  FREE_DICTIONARY_PAUSE_MILLISECONDS,
  FREE_DICTIONARY_URL,
  KAIKKI_URL,
  MY_MEMORY_URL,
  createDictionaryServices,
  deeplUrlOf,
} from "./create-dictionary-services.js";
import { deeplTranslateUrl } from "./deepl-translator.js";
import { freeDictionaryEntryUrl } from "./free-dictionary-client.js";
import {
  baseFormOf,
  joinWithinLength,
  partOfSpeechOf,
} from "./free-dictionary-mapping.js";
import {
  PRONUNCIATION_MAX_BYTES,
  kaikkiWordUrl,
  toPronunciation,
} from "./kaikki-client.js";
import { myMemoryUrl } from "./my-memory-translator.js";
import { decodeEntities, worstOutcome } from "./translation-text.js";

const WORK_OUT_AUDIO =
  "https://upload.wikimedia.org/wikipedia/commons/transcoded/e/ec/LL-Q1860_%28eng%29-Persent101-work_out.wav/LL-Q1860_%28eng%29-Persent101-work_out.wav.mp3";
const MP3 = new Uint8Array([73, 68, 51, 4, 0, 0, 0]);
const SUCCEED = "To succeed; to result in a satisfactory situation.";
const EXERCISE = "To exercise, especially by lifting weights.";
const SUCCEED_IN_FRENCH = "Réussir ; aboutir à une situation satisfaisante.";
const DEEPL_KEY = "key-given-by-the-owner:fx";

interface Harness extends DictionaryServices {
  readonly server: FakeCatalogServer;
  readonly pauses: number[];
  readonly advance: (milliseconds: number) => void;
}

function harness(
  settings: { deeplApiKey?: string; myMemoryContact?: string } = {},
): Harness {
  const server = new FakeCatalogServer();
  const pauses: number[] = [];
  let now = 1_000_000;
  const services = createDictionaryServices({
    deeplApiKey: settings.deeplApiKey ?? null,
    myMemoryContact: settings.myMemoryContact ?? null,
    fetch: server.fetch,
    pause: (milliseconds) => {
      pauses.push(milliseconds);
      return Promise.resolve();
    },
    now: () => now,
  });
  return {
    ...services,
    server,
    pauses,
    advance: (milliseconds) => {
      now += milliseconds;
    },
  };
}

function entryUrl(term: string): string {
  return freeDictionaryEntryUrl(FREE_DICTIONARY_URL, term);
}

function translationUrl(text: string, contact: string | null = null): string {
  return myMemoryUrl(MY_MEMORY_URL, text, contact);
}

async function failureOf(action: Promise<unknown>): Promise<unknown> {
  try {
    await action;
  } catch (error) {
    return error;
  }
  return undefined;
}

describe("the dictionary", () => {
  it("maps the recorded entry of work out: senses, examples, phonetics and the French of a sense", async () => {
    const { server, dictionary } = harness();
    server.on(
      entryUrl("work out"),
      jsonReply(dictionaryFixture("free-dictionary-work-out")),
    );

    const entry = await dictionary.entry("work out");

    expect(entry?.headword).toBe("work out");
    expect(entry?.phonetic).toBe("/ˌwɝk ˈaʊt/");
    expect(entry?.sourceUrl).toBe("https://en.wiktionary.org/wiki/work%20out");
    expect(entry?.baseForm).toBeNull();
    expect(entry?.senses).toHaveLength(14);
    expect(entry?.senses[0]).toEqual({
      partOfSpeech: "verb",
      definition: "(transitive) To calculate.",
      example: "Can you work out 250 × 12 in your head for me?",
      translation: "calculer",
    });
    expect(entry?.senses[9]).toEqual({
      partOfSpeech: "verb",
      definition: "(intransitive) To exercise, especially by lifting weights.",
      example: "John won't be here for a while because he's working out.",
      translation: "s'entraîner",
    });
    expect(entry?.senses[8]).toMatchObject({
      definition:
        "(intransitive) To succeed; to result in a satisfactory situation.",
      translation: null,
    });
  });

  it("skips an example that is a list of related words", async () => {
    const { server, dictionary } = harness();
    server.on(
      entryUrl("work out"),
      jsonReply(dictionaryFixture("free-dictionary-work-out")),
    );

    const entry = await dictionary.entry("work out");

    expect(entry?.senses[3]).toMatchObject({
      definition:
        "(transitive) To bring about or cause to happen by work or effort.",
      example: "I think we can work out a compromise.",
    });
  });

  it("maps several parts of speech and joins the French words of a sense", async () => {
    const { server, dictionary } = harness();
    server.on(
      entryUrl("awkward"),
      jsonReply(dictionaryFixture("free-dictionary-awkward")),
    );

    const entry = await dictionary.entry("awkward");

    expect(entry?.phonetic).toBe("/ˈɔk.wɚd/");
    expect(entry?.senses.map((sense) => sense.partOfSpeech)).toEqual([
      "adjective",
      "adjective",
      "adjective",
      "adjective",
      "noun",
    ]);
    expect(entry?.senses[0]?.translation).toBe("maladroit, gauche");
    expect(entry?.senses[2]).toMatchObject({
      definition:
        "Lacking social skills, or uncomfortable with social interaction.",
      translation: null,
    });
  });

  it("leaves out an inflected form among real senses", async () => {
    const { server, dictionary } = harness();
    server.on(
      entryUrl("bummer"),
      jsonReply(dictionaryFixture("free-dictionary-bummer")),
    );

    const entry = await dictionary.entry("bummer");

    expect(entry?.senses).toHaveLength(7);
    expect(entry?.baseForm).toBeNull();
    expect(
      entry?.senses.some((sense) => sense.definition.includes("more bum")),
    ).toBe(false);
    expect(entry?.senses[3]).toMatchObject({
      partOfSpeech: "noun",
      definition: "(colloquial) A disappointment, a pity, a shame.",
      translation: "déception, flop",
    });
    expect(entry?.senses[5]?.partOfSpeech).toBe("interjection");
  });

  it("names the base form when the entry only holds an inflected form", async () => {
    const { server, dictionary } = harness();
    server.on(
      entryUrl("working out"),
      jsonReply(dictionaryFixture("free-dictionary-working-out")),
    );

    const entry = await dictionary.entry("working out");

    expect(entry?.baseForm).toBe("work out");
    expect(entry?.senses).toEqual([
      {
        partOfSpeech: "verb",
        definition: "present participle and gerund of work out",
        example: null,
        translation: null,
      },
    ]);
  });

  it("maps a phrase without phonetics or French", async () => {
    const { server, dictionary } = harness();
    server.on(
      entryUrl("that's what she said"),
      jsonReply(dictionaryFixture("free-dictionary-thats-what-she-said")),
    );

    const entry = await dictionary.entry("that's what she said");

    expect(entry?.phonetic).toBeNull();
    expect(entry?.senses).toHaveLength(1);
    expect(entry?.senses[0]).toMatchObject({
      partOfSpeech: "phrase",
      translation: null,
    });
  });

  it("answers nothing for a term without entry, or an unknown address", async () => {
    const { server, dictionary } = harness();
    server
      .on(
        entryUrl("pull a prank"),
        jsonReply(dictionaryFixture("free-dictionary-pull-a-prank")),
      )
      .on(entryUrl("zzz"), jsonReply({ message: "not found" }, 404));

    expect(await dictionary.entry("pull a prank")).toBeNull();
    expect(await dictionary.entry("zzz")).toBeNull();
  });

  it("answers the same term from its cache for ten minutes, a missing entry included", async () => {
    const { server, dictionary, advance } = harness();
    server
      .on(
        entryUrl("work out"),
        jsonReply(dictionaryFixture("free-dictionary-work-out")),
      )
      .on(
        entryUrl("pull a prank"),
        jsonReply(dictionaryFixture("free-dictionary-pull-a-prank")),
      );

    await dictionary.entry("work out");
    await dictionary.entry("pull a prank");
    advance(599_000);
    await dictionary.entry("work out");
    await dictionary.entry("pull a prank");
    expect(server.requests).toHaveLength(2);

    advance(2000);
    await dictionary.entry("work out");
    expect(server.requests).toHaveLength(3);
  });

  it("identifies itself as LifeOS, asks for JSON and paces its requests", async () => {
    const { server, dictionary, pauses } = harness();
    server
      .on(
        entryUrl("work out"),
        jsonReply(dictionaryFixture("free-dictionary-work-out")),
      )
      .on(
        entryUrl("awkward"),
        jsonReply(dictionaryFixture("free-dictionary-awkward")),
      );

    await dictionary.entry("work out");
    await dictionary.entry("awkward");

    expect(server.requests.map((request) => request.userAgent)).toEqual([
      "LifeOS",
      "LifeOS",
    ]);
    expect(server.requests[0]?.accept).toBe("application/json");
    expect(pauses).toEqual([FREE_DICTIONARY_PAUSE_MILLISECONDS]);
  });

  it.each([
    ["a timeout", "timeout" as const, "unreachable"],
    ["too many requests", jsonReply({}, 429), "rate_limited"],
    ["a server error", jsonReply({}, 503), "unreachable"],
    ["an unreadable body", textReply("<html>"), "unexpected_response"],
    ["a body without entries", jsonReply({ word: "x" }), "unexpected_response"],
  ])(
    "is unavailable after %s, and the failure is not cached",
    async (_, reply, failure) => {
      const { server, dictionary } = harness();
      server.on(entryUrl("work out"), reply);

      const error = await failureOf(dictionary.entry("work out"));

      expect(error).toBeInstanceOf(CatalogUnavailableError);
      expect(error).toMatchObject({ catalog: "free_dictionary", failure });
      server.on(
        entryUrl("work out"),
        jsonReply(dictionaryFixture("free-dictionary-work-out")),
      );
      expect((await dictionary.entry("work out"))?.senses).toHaveLength(14);
    },
  );

  it("is unavailable without network", async () => {
    const { server, dictionary } = harness();
    server.networkCut = true;

    expect(await failureOf(dictionary.entry("work out"))).toMatchObject({
      catalog: "free_dictionary",
      failure: "unreachable",
    });
  });
});

describe("dictionary mapping", () => {
  it("names the parts of speech LifeOS keeps, and other for the rest", () => {
    expect(partOfSpeechOf("verb")).toBe("verb");
    expect(partOfSpeechOf("Proper noun")).toBe("noun");
    expect(partOfSpeechOf("prepositional phrase")).toBe("phrase");
    expect(partOfSpeechOf("proverb")).toBe("phrase");
    expect(partOfSpeechOf("article")).toBe("determiner");
    expect(partOfSpeechOf("numeral")).toBe("other");
    expect(partOfSpeechOf(null)).toBe("other");
  });

  it("reads the base form at the end of a form definition", () => {
    expect(baseFormOf("present participle and gerund of work out")).toBe(
      "work out",
    );
    expect(baseFormOf("comparative form of bum: more bum")).toBe("bum");
    expect(baseFormOf("plural of prank.")).toBe("prank");
    expect(baseFormOf("An exercise session")).toBeNull();
  });

  it("joins French words until the length allowed", () => {
    expect(joinWithinLength(["cependant", "pourtant", "néanmoins"], 20)).toBe(
      "cependant, pourtant",
    );
    expect(joinWithinLength([], 20)).toBeNull();
    expect(joinWithinLength(["anticonstitutionnellement"], 10)).toBeNull();
  });
});

describe("pronunciations", () => {
  it("finds the recorded MP3 address and phonetics of work out", async () => {
    const { server, pronunciations } = harness();
    server.on(
      kaikkiWordUrl(KAIKKI_URL, "work out"),
      jsonLinesReply(dictionaryFixtureText("kaikki-work-out.jsonl")),
    );

    expect(await pronunciations.find("work out")).toEqual({
      phonetic: "/ˌwɝk ˈaʊt/",
      audioAddress: WORK_OUT_AUDIO,
    });
    expect(server.requestedUrls()).toEqual([
      "https://kaikki.org/dictionary/English/meaning/w/wo/work%20out.jsonl",
    ]);
  });

  it("prefers an American recording and reads every entry of the word", async () => {
    const { server, pronunciations } = harness();
    server.on(
      kaikkiWordUrl(KAIKKI_URL, "awkward"),
      jsonLinesReply(dictionaryFixtureText("kaikki-awkward.jsonl")),
    );

    expect(await pronunciations.find("awkward")).toEqual({
      phonetic: "/ˈɔk.wɚd/",
      audioAddress:
        "https://upload.wikimedia.org/wikipedia/commons/transcoded/b/bf/En-us-ne-awkward.ogg/En-us-ne-awkward.ogg.mp3",
    });
  });

  it("takes the only recording when none is American, without phonetics", async () => {
    const { server, pronunciations } = harness();
    server.on(
      kaikkiWordUrl(KAIKKI_URL, "get along"),
      jsonLinesReply(dictionaryFixtureText("kaikki-get-along.jsonl")),
    );

    expect(await pronunciations.find("get along")).toEqual({
      phonetic: null,
      audioAddress:
        "https://upload.wikimedia.org/wikipedia/commons/transcoded/a/a1/En-au-get_along.ogg/En-au-get_along.ogg.mp3",
    });
  });

  it("answers nothing for an unknown word, a failure or no network, without failing", async () => {
    const { server, pronunciations } = harness();
    server
      .on(kaikkiWordUrl(KAIKKI_URL, "zzz"), textReply("<html>", 404))
      .on(kaikkiWordUrl(KAIKKI_URL, "slow"), "timeout")
      .on(kaikkiWordUrl(KAIKKI_URL, "odd"), jsonLinesReply("not json\n{}\n"));

    expect(await pronunciations.find("zzz")).toBeNull();
    expect(await pronunciations.find("slow")).toBeNull();
    expect(await pronunciations.find("odd")).toBeNull();
    server.networkCut = true;
    expect(await pronunciations.find("work out")).toBeNull();
  });

  it("ignores a recording outside Wikimedia Commons", () => {
    const line = JSON.stringify({
      sounds: [{ mp3_url: "https://example.org/a.mp3", tags: ["US"] }],
    });

    expect(toPronunciation(line)).toBeNull();
  });

  it("fetches the MP3 file with its media type", async () => {
    const { server, pronunciations } = harness();
    server.on(WORK_OUT_AUDIO, audioReply(MP3));

    const audio = await pronunciations.audio(WORK_OUT_AUDIO);

    expect(audio?.mediaType).toBe("audio/mpeg");
    expect([...(audio?.content ?? [])]).toEqual([...MP3]);
    expect(server.requests[0]?.accept).toBe("audio/mpeg");
  });

  it("returns no file for another site, another type, an oversized file or no network", async () => {
    const { server, pronunciations } = harness();
    const elsewhere = "https://example.org/work-out.mp3";
    const html = `${WORK_OUT_AUDIO}?html`;
    const large = `${WORK_OUT_AUDIO}?large`;
    server
      .on(elsewhere, audioReply(MP3))
      .on(html, textReply("<html>"))
      .on(large, audioReply(new Uint8Array(PRONUNCIATION_MAX_BYTES + 1)));

    expect(await pronunciations.audio(elsewhere)).toBeNull();
    expect(server.requests).toHaveLength(0);
    expect(await pronunciations.audio(html)).toBeNull();
    expect(await pronunciations.audio(large)).toBeNull();
    server.networkCut = true;
    expect(await pronunciations.audio(WORK_OUT_AUDIO)).toBeNull();
  });
});

describe("MyMemory", () => {
  it("translates each definition with one recorded request", async () => {
    const { server, translator } = harness();
    server
      .on(
        translationUrl(SUCCEED),
        jsonReply(dictionaryFixture("my-memory-definition-succeed")),
      )
      .on(
        translationUrl(EXERCISE),
        jsonReply(dictionaryFixture("my-memory-definition-exercise")),
      );

    expect(await translator.translate([SUCCEED, EXERCISE], "work out")).toEqual(
      {
        translations: [
          SUCCEED_IN_FRENCH,
          "Faire de l'exercice, en particulier en soulevant des poids.",
        ],
        outcome: "complete",
      },
    );
    expect(server.requestedUrls()).toEqual([
      "https://api.mymemory.translated.net/get?q=To+succeed%3B+to+result+in+a+satisfactory+situation.&langpair=en%7Cfr",
      "https://api.mymemory.translated.net/get?q=To+exercise%2C+especially+by+lifting+weights.&langpair=en%7Cfr",
    ]);
  });

  it("translates an expression no dictionary knows", async () => {
    const { server, translator } = harness();
    server.on(
      translationUrl("pull a prank"),
      jsonReply(dictionaryFixture("my-memory-pull-a-prank")),
    );

    expect(
      await translator.translate(["pull a prank"], "pull a prank"),
    ).toEqual({ translations: ["faire une farce"], outcome: "complete" });
  });

  it("sends the contact address only when one is configured", async () => {
    const contact = "address-given-by-the-owner@example.org";
    const identified = harness({ myMemoryContact: contact });
    identified.server.on(
      translationUrl(SUCCEED, contact),
      jsonReply(dictionaryFixture("my-memory-definition-succeed")),
    );

    await identified.translator.translate([SUCCEED], "work out");

    expect(identified.server.requestedUrls()[0]).toContain(
      "&de=address-given-by-the-owner%40example.org",
    );
    expect(translationUrl(SUCCEED)).not.toContain("de=");
  });

  it("answers a translated text from its cache", async () => {
    const { server, translator } = harness();
    server.on(
      translationUrl(SUCCEED),
      jsonReply(dictionaryFixture("my-memory-definition-succeed")),
    );

    await translator.translate([SUCCEED], "work out");
    await translator.translate([SUCCEED], "work out");

    expect(server.requests).toHaveLength(1);
  });

  it.each([
    [
      "the quota flag",
      jsonReply({
        quotaFinished: true,
        responseStatus: 200,
        responseData: { translatedText: "x" },
      }),
    ],
    [
      "the status of the body",
      jsonReply({ responseStatus: 429, responseData: { translatedText: "" } }),
    ],
    [
      "the warning text",
      jsonReply({
        responseStatus: 200,
        responseData: {
          translatedText:
            "MYMEMORY WARNING: YOU USED ALL AVAILABLE FREE TRANSLATIONS FOR TODAY.",
        },
      }),
    ],
    ["HTTP 429", jsonReply({}, 429)],
  ])(
    "says the allowance is used up on %s, and keeps what was translated",
    async (_, reply) => {
      const { server, translator } = harness();
      server
        .on(
          translationUrl(SUCCEED),
          jsonReply(dictionaryFixture("my-memory-definition-succeed")),
        )
        .on(translationUrl(EXERCISE), reply);

      expect(
        await translator.translate([SUCCEED, EXERCISE], "work out"),
      ).toEqual({
        translations: [SUCCEED_IN_FRENCH, null],
        outcome: "allowance_used_up",
      });
    },
  );

  it("says the translator is unavailable on a failure or without network", async () => {
    const { server, translator } = harness();
    server
      .on(translationUrl(SUCCEED), jsonReply({}, 500))
      .on(translationUrl(EXERCISE), textReply("<html>"));

    expect(await translator.translate([SUCCEED, EXERCISE], "work out")).toEqual(
      { translations: [null, null], outcome: "unavailable" },
    );
    server.networkCut = true;
    expect((await translator.translate(["other"], "x")).outcome).toBe(
      "unavailable",
    );
  });

  it("does not send a text above 500 bytes and translates nothing for an empty list", async () => {
    const { server, translator } = harness();

    expect(await translator.translate(["é".repeat(251)], "x")).toEqual({
      translations: [null],
      outcome: "complete",
    });
    expect(await translator.translate([], "x")).toEqual({
      translations: [],
      outcome: "complete",
    });
    expect(server.requests).toHaveLength(0);
  });

  it("decodes the entities of a translation", () => {
    expect(decodeEntities("l&apos;activit&#39;e &amp; &quot;plus&quot;")).toBe(
      "l'activit'e & \"plus\"",
    );
  });

  it("keeps the worst outcome of a batch", () => {
    expect(worstOutcome([])).toBe("complete");
    expect(worstOutcome(["complete", "unavailable"])).toBe("unavailable");
    expect(worstOutcome(["unavailable", "allowance_used_up"])).toBe(
      "allowance_used_up",
    );
  });
});

describe("DeepL", () => {
  const url = deeplTranslateUrl(DEEPL_FREE_URL);

  it("replaces MyMemory when a key is configured and sends every text in one request", async () => {
    const { server, translator } = harness({ deeplApiKey: DEEPL_KEY });
    server.on(
      url,
      jsonReply({
        translations: [
          {
            detected_source_language: "EN",
            text: "Réussir ; bien se terminer.",
          },
          {
            detected_source_language: "EN",
            text: "S'entraîner, faire de la musculation.",
          },
        ],
      }),
    );

    expect(await translator.translate([SUCCEED, EXERCISE], "work out")).toEqual(
      {
        translations: [
          "Réussir ; bien se terminer.",
          "S'entraîner, faire de la musculation.",
        ],
        outcome: "complete",
      },
    );
    expect(server.requests).toHaveLength(1);
    expect(server.requests[0]).toMatchObject({
      url: "https://api-free.deepl.com/v2/translate",
      method: "POST",
      authorization: `DeepL-Auth-Key ${DEEPL_KEY}`,
      userAgent: "LifeOS",
    });
    expect(JSON.parse(server.requests[0]?.body ?? "{}")).toEqual({
      text: [SUCCEED, EXERCISE],
      source_lang: "EN",
      target_lang: "FR",
      context: "work out",
    });
  });

  it("asks only for the texts it has not translated yet", async () => {
    const { server, translator } = harness({ deeplApiKey: DEEPL_KEY });
    server.on(url, jsonReply({ translations: [{ text: "Réussir." }] }));
    await translator.translate([SUCCEED], "work out");
    server.on(url, jsonReply({ translations: [{ text: "S'entraîner." }] }));

    expect(await translator.translate([SUCCEED, EXERCISE], "work out")).toEqual(
      { translations: ["Réussir.", "S'entraîner."], outcome: "complete" },
    );
    expect(JSON.parse(server.requests[1]?.body ?? "{}")).toMatchObject({
      text: [EXERCISE],
    });
    await translator.translate([SUCCEED, EXERCISE], "work out");
    expect(server.requests).toHaveLength(2);
  });

  it("says the allowance is used up on HTTP 456", async () => {
    const { server, translator } = harness({ deeplApiKey: DEEPL_KEY });
    server.on(url, jsonReply({ message: "Quota Exceeded" }, 456));

    expect(await translator.translate([SUCCEED], "work out")).toEqual({
      translations: [null],
      outcome: "allowance_used_up",
    });
  });

  it("says the translator is unavailable on 429, a wrong body or no network", async () => {
    const { server, translator } = harness({ deeplApiKey: DEEPL_KEY });
    server.on(url, jsonReply({}, 429));
    expect((await translator.translate([SUCCEED], "x")).outcome).toBe(
      "unavailable",
    );
    server.on(url, jsonReply({ translations: [] }));
    expect((await translator.translate([SUCCEED], "x")).outcome).toBe(
      "unavailable",
    );
    server.networkCut = true;
    expect(await translator.translate([SUCCEED], "x")).toEqual({
      translations: [null],
      outcome: "unavailable",
    });
  });

  it("uses the free address for a free key and the paid one otherwise", () => {
    expect(deeplUrlOf("abc:fx")).toBe(DEEPL_FREE_URL);
    expect(deeplUrlOf("abc")).toBe(DEEPL_PAID_URL);
  });

  it("never sends the key to the dictionary or to kaikki.org", async () => {
    const { server, dictionary, pronunciations } = harness({
      deeplApiKey: DEEPL_KEY,
    });
    server
      .on(
        entryUrl("work out"),
        jsonReply(dictionaryFixture("free-dictionary-work-out")),
      )
      .on(
        kaikkiWordUrl(KAIKKI_URL, "work out"),
        jsonLinesReply(dictionaryFixtureText("kaikki-work-out.jsonl")),
      );

    await dictionary.entry("work out");
    await pronunciations.find("work out");

    expect(server.requests.map((request) => request.authorization)).toEqual([
      null,
      null,
    ]);
  });
});

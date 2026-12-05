import type {
  ApiErrorResponse,
  BookWord,
  CalendarDateText,
  LookupSense,
  PartOfSpeech,
  PlaceWord,
  SenseSource,
  SightingPlace,
  TranslationOutcome,
  VocabularyEntry,
  VocabularyLookupResponse,
  WordDetail,
  WordListResponse,
  WordSummary,
} from "@lifeos/contracts";

interface Answer {
  readonly status: number;
  readonly body: unknown;
}

export type PlaceReference =
  | { readonly kind: "episode"; readonly episodeId: number }
  | {
      readonly kind: "book";
      readonly bookId: number;
      readonly page: number | null;
    }
  | { readonly kind: "video"; readonly videoId: number };

export interface PlaceResolver {
  readonly episode: (episodeId: number) => SightingPlace | null;
  readonly book: (bookId: number, page: number | null) => SightingPlace | null;
  readonly video: (videoId: number) => SightingPlace | null;
}

interface StoredSighting {
  readonly id: number;
  readonly place: PlaceReference;
  readonly day: CalendarDateText;
  readonly line: string | null;
  readonly contextNote: string | null;
}

interface StoredSense {
  readonly id: number;
  partOfSpeech: PartOfSpeech;
  definition: string | null;
  translation: string | null;
  example: string | null;
  source: SenseSource;
  ownNote: string | null;
  sightings: StoredSighting[];
}

interface StoredWord {
  readonly id: number;
  readonly term: string;
  readonly phonetic: string | null;
  readonly audioUrl: string | null;
  readonly sourceUrl: string | null;
  senses: StoredSense[];
}

export interface PlacedEntry {
  readonly place: SightingPlace;
  readonly entry: VocabularyEntry;
}

export function oldestEntryFirst(
  left: VocabularyEntry,
  right: VocabularyEntry,
): number {
  return (
    left.day.localeCompare(right.day) || left.sightingId - right.sightingId
  );
}

export interface SeededSighting {
  readonly place: PlaceReference;
  readonly day: CalendarDateText;
  readonly line?: string;
  readonly contextNote?: string;
}

export interface SeededSense {
  readonly partOfSpeech?: PartOfSpeech;
  readonly definition?: string | null;
  readonly translation?: string | null;
  readonly example?: string | null;
  readonly source?: SenseSource;
  readonly ownNote?: string | null;
  readonly sightings: readonly SeededSighting[];
}

export interface SeededWord {
  readonly term: string;
  readonly phonetic?: string;
  readonly audio?: boolean;
  readonly senses: readonly SeededSense[];
}

export const EXERCISE_DEFINITION =
  "(intransitive) To exercise, especially by lifting weights.";
export const SUCCEED_DEFINITION =
  "(intransitive) To succeed; to result in a satisfactory situation.";
export const CALCULATE_DEFINITION = "(transitive) To calculate.";
export const WORK_OUT_AUDIO =
  "https://upload.wikimedia.org/wikipedia/commons/transcoded/e/ec/work_out.wav/work_out.wav.mp3";

export const WORK_OUT_SENSES: readonly LookupSense[] = [
  {
    partOfSpeech: "verb",
    definition: CALCULATE_DEFINITION,
    translation: "calculer",
    translationOrigin: "dictionary",
    example: "Can you work out 250 × 12 in your head for me?",
  },
  {
    partOfSpeech: "verb",
    definition: SUCCEED_DEFINITION,
    translation: "Réussir ; aboutir à une situation satisfaisante.",
    translationOrigin: "machine",
    example: "Are you still seeing John? – No, it didn't work out.",
  },
  {
    partOfSpeech: "verb",
    definition: EXERCISE_DEFINITION,
    translation: "s'entraîner",
    translationOrigin: "dictionary",
    example: "John won't be here for a while because he's working out.",
  },
];

export const WORK_OUT_LOOKUP: VocabularyLookupResponse = {
  term: "work out",
  headword: "work out",
  found: true,
  phonetic: "/ˌwɝk ˈaʊt/",
  pronunciationSource: WORK_OUT_AUDIO,
  sourceUrl: "https://en.wiktionary.org/wiki/work%20out",
  senses: [...WORK_OUT_SENSES],
  termTranslation: null,
  translation: "complete",
};

export const AWKWARD_LOOKUP: VocabularyLookupResponse = {
  term: "awkward",
  headword: "awkward",
  found: true,
  phonetic: "/ˈɔk.wɚd/",
  pronunciationSource: null,
  sourceUrl: "https://en.wiktionary.org/wiki/awkward",
  senses: [
    {
      partOfSpeech: "adjective",
      definition: "Not easily managed; embarrassing.",
      translation: "embarrassant",
      translationOrigin: "dictionary",
      example: "An awkward silence had fallen.",
    },
  ],
  termTranslation: null,
  translation: "complete",
};

const NO_CONTENT: Answer = { status: 204, body: undefined };

function refusal(
  status: number,
  code: ApiErrorResponse["error"]["code"],
  message: string,
  issues: ApiErrorResponse["error"]["issues"] = [],
): Answer {
  return { status, body: { error: { code, message, issues } } };
}

const NOT_FOUND = refusal(
  404,
  "not_found",
  "The requested resource does not exist",
);
const DICTIONARY_UNAVAILABLE = refusal(
  503,
  "dictionary_unavailable",
  "The dictionary cannot be reached right now",
);

function invalid(path: string, message: string): Answer {
  return refusal(400, "validation_failed", "The request is invalid", [
    { path, message },
  ]);
}

function fieldsOf(body: unknown): Readonly<Record<string, unknown>> {
  return typeof body === "object" && body !== null
    ? (body as Readonly<Record<string, unknown>>)
    : {};
}

function textOf(value: unknown): string | null {
  return typeof value === "string" && value.trim() !== "" ? value.trim() : null;
}

export function displayTerm(text: string): string {
  return text.replace(/[’‘`]/g, "'").replace(/\s+/g, " ").trim();
}

export function normalizeTerm(text: string): string {
  return displayTerm(text).toLowerCase();
}

function withoutMachineFrench(sense: LookupSense): LookupSense {
  return sense.translationOrigin === "machine"
    ? { ...sense, translation: null, translationOrigin: null }
    : sense;
}

export class FakeVocabularyApi {
  dictionaryDown = false;
  translation: TranslationOutcome = "complete";
  lookups: VocabularyLookupResponse[] = [WORK_OUT_LOOKUP, AWKWARD_LOOKUP];
  termTranslations = new Map<string, string>([
    ["pull a prank", "faire une farce"],
  ]);
  readonly lookedUp: string[] = [];
  readonly posted: unknown[] = [];
  readonly sightingEdits: unknown[] = [];
  private readonly words = new Map<number, StoredWord>();
  private nextId = 1000;

  constructor(
    private readonly places: PlaceResolver,
    private readonly today: () => CalendarDateText,
  ) {}

  addWord(seed: SeededWord): number {
    const id = this.takeId();
    this.words.set(id, {
      id,
      term: seed.term,
      phonetic: seed.phonetic ?? null,
      audioUrl:
        seed.audio === true
          ? `/api/learning/pronunciations/${String(id)}`
          : null,
      sourceUrl: null,
      senses: seed.senses.map((sense) => ({
        id: this.takeId(),
        partOfSpeech: sense.partOfSpeech ?? "verb",
        definition: sense.definition ?? null,
        translation: sense.translation ?? null,
        example: sense.example ?? null,
        source: sense.source ?? "dictionary",
        ownNote: sense.ownNote ?? null,
        sightings: sense.sightings.map((sighting) => ({
          id: this.takeId(),
          place: sighting.place,
          day: sighting.day,
          line: sighting.line ?? null,
          contextNote: sighting.contextNote ?? null,
        })),
      })),
    });
    return id;
  }

  wordDetail(id: number): WordDetail {
    const word = this.words.get(id);
    if (word === undefined) {
      throw new Error(`No fake word ${String(id)}`);
    }
    return this.detailOf(word);
  }

  wordByTerm(term: string): WordDetail | null {
    const word = this.find(term);
    return word === undefined ? null : this.detailOf(word);
  }

  wordCount(): number {
    return this.words.size;
  }

  wordsOfEpisode(episodeId: number): PlaceWord[] {
    return this.details()
      .flatMap((word) =>
        word.senses.flatMap((sense) =>
          sense.sightings
            .filter(
              ({ place }) =>
                place.kind === "episode" && place.episodeId === episodeId,
            )
            .slice(0, 1)
            .map(() => ({
              wordId: word.id,
              term: word.term,
              meaning: sense.translation ?? sense.ownNote,
            })),
        ),
      )
      .filter(
        (entry, index, all) =>
          all.findIndex((other) => other.wordId === entry.wordId) === index,
      )
      .sort((left, right) => left.term.localeCompare(right.term));
  }

  wordsOfBook(bookId: number): BookWord[] {
    return this.details().flatMap((word) =>
      word.senses
        .flatMap((sense) =>
          sense.sightings.flatMap(({ place }) =>
            place.kind === "book" && place.bookId === bookId
              ? [
                  {
                    wordId: word.id,
                    term: word.term,
                    meaning: sense.translation ?? sense.ownNote,
                    page: place.page,
                  },
                ]
              : [],
          ),
        )
        .slice(0, 1),
    );
  }

  entriesWhere(matches: (place: SightingPlace) => boolean): PlacedEntry[] {
    return this.details().flatMap((word) =>
      word.senses.flatMap((sense) =>
        sense.sightings
          .filter((sighting) => matches(sighting.place))
          .map((sighting) => ({
            place: sighting.place,
            entry: {
              sightingId: sighting.id,
              day: sighting.day,
              line: sighting.line,
              contextNote: sighting.contextNote,
              word: {
                id: word.id,
                term: word.term,
                phonetic: word.phonetic,
                audioUrl: word.audioUrl,
              },
              sense: {
                id: sense.id,
                partOfSpeech: sense.partOfSpeech,
                translation: sense.translation,
                ownNote: sense.ownNote,
              },
            },
          })),
      ),
    );
  }

  sightingsWhere(matches: (place: SightingPlace) => boolean): number {
    return this.details()
      .flatMap((word) => word.senses.flatMap((sense) => sense.sightings))
      .filter((sighting) => matches(sighting.place)).length;
  }

  forgetPlace(matches: (place: PlaceReference) => boolean): void {
    for (const word of this.words.values()) {
      for (const sense of word.senses) {
        sense.sightings = sense.sightings.filter(
          (sighting) => !matches(sighting.place),
        );
      }
    }
  }

  route(
    method: string,
    parts: readonly string[],
    query: URLSearchParams,
    body: unknown,
  ): Answer {
    const [resource, second, third] = parts;
    if (resource === "lookup") {
      return this.lookup(query.get("term") ?? "");
    }
    if (resource === "words") {
      return this.wordRoute(method, second, third, query, body);
    }
    if (resource === "senses") {
      return this.senseRoute(method, Number(second), third, body);
    }
    if (resource === "sightings" && method === "DELETE") {
      return this.removeSighting(Number(second));
    }
    if (resource === "sightings" && method === "PUT") {
      return this.putSighting(Number(second), body);
    }
    return NOT_FOUND;
  }

  private takeId(): number {
    const id = this.nextId;
    this.nextId += 1;
    return id;
  }

  private find(term: string): StoredWord | undefined {
    const wanted = normalizeTerm(term);
    return [...this.words.values()].find(
      (word) => normalizeTerm(word.term) === wanted,
    );
  }

  private lookup(typed: string): Answer {
    this.lookedUp.push(typed);
    if (this.dictionaryDown) {
      return DICTIONARY_UNAVAILABLE;
    }
    const term = displayTerm(typed);
    const found = this.lookups.find(
      (entry) =>
        normalizeTerm(entry.term) === normalizeTerm(term) ||
        normalizeTerm(entry.headword) === normalizeTerm(term),
    );
    if (found === undefined) {
      return {
        status: 200,
        body: {
          term,
          headword: term,
          found: false,
          phonetic: null,
          pronunciationSource: null,
          sourceUrl: null,
          senses: [],
          termTranslation:
            this.translation === "complete"
              ? (this.termTranslations.get(normalizeTerm(term)) ?? null)
              : null,
          translation: this.translation,
        } satisfies VocabularyLookupResponse,
      };
    }
    return {
      status: 200,
      body: {
        ...found,
        term,
        senses:
          this.translation === "complete"
            ? found.senses
            : found.senses.map(withoutMachineFrench),
        translation: this.translation,
      } satisfies VocabularyLookupResponse,
    };
  }

  private wordRoute(
    method: string,
    second: string | undefined,
    third: string | undefined,
    query: URLSearchParams,
    body: unknown,
  ): Answer {
    if (second === undefined) {
      return method === "POST"
        ? this.postWord(body)
        : { status: 200, body: this.list(query) };
    }
    if (second === "match") {
      return {
        status: 200,
        body: { word: this.wordByTerm(query.get("term") ?? "") },
      };
    }
    const word = this.words.get(Number(second));
    if (word === undefined) {
      return NOT_FOUND;
    }
    if (third === "senses" && method === "POST") {
      return this.postSense(word, body);
    }
    if (method === "DELETE") {
      this.words.delete(word.id);
      return NO_CONTENT;
    }
    return { status: 200, body: this.detailOf(word) };
  }

  private senseOf(body: unknown): StoredSense | Answer {
    const fields = fieldsOf(body);
    const source = (fields["source"] as SenseSource | undefined) ?? "own";
    const definition = textOf(fields["definition"]);
    const translation = textOf(fields["translation"]);
    const ownNote = textOf(fields["ownNote"]);
    if (source === "dictionary" && definition === null) {
      return invalid(
        "sense.definition",
        "a dictionary sense needs its definition",
      );
    }
    if (translation === null && ownNote === null) {
      return invalid(
        "sense.translation",
        "a sense needs a French translation or an own note",
      );
    }
    return {
      id: this.takeId(),
      partOfSpeech:
        (fields["partOfSpeech"] as PartOfSpeech | undefined) ?? "other",
      definition,
      translation,
      example: textOf(fields["example"]),
      source,
      ownNote,
      sightings: [],
    };
  }

  private sightingOf(body: unknown): StoredSighting | Answer {
    const fields = fieldsOf(body);
    const place = fields["place"] as PlaceReference | undefined;
    if (place === undefined || this.resolve(place) === null) {
      return invalid(
        "sighting.place",
        "must be an episode or a book of the library",
      );
    }
    return {
      id: this.takeId(),
      place,
      day: (fields["day"] as CalendarDateText | undefined) ?? this.today(),
      line: textOf(fields["line"]),
      contextNote: textOf(fields["contextNote"]),
    };
  }

  private postWord(body: unknown): Answer {
    this.posted.push(body);
    const fields = fieldsOf(body);
    const term = displayTerm((fields["term"] as string | undefined) ?? "");
    if (this.find(term) !== undefined) {
      return refusal(
        409,
        "conflict",
        "This word is already in your vocabulary",
      );
    }
    const sense = this.senseOf(fields["sense"]);
    if ("status" in sense) {
      return sense;
    }
    const sighting = this.sightingOf(fields["sighting"]);
    if ("status" in sighting) {
      return sighting;
    }
    const id = this.takeId();
    const word: StoredWord = {
      id,
      term,
      phonetic: textOf(fields["phonetic"]),
      audioUrl:
        textOf(fields["pronunciationSource"]) === null
          ? null
          : `/api/learning/pronunciations/${String(id)}`,
      sourceUrl: textOf(fields["sourceUrl"]),
      senses: [{ ...sense, sightings: [sighting] }],
    };
    this.words.set(id, word);
    return { status: 201, body: this.detailOf(word) };
  }

  private postSense(word: StoredWord, body: unknown): Answer {
    this.posted.push(body);
    const fields = fieldsOf(body);
    const sense = this.senseOf(fields["sense"]);
    if ("status" in sense) {
      return sense;
    }
    const sighting = this.sightingOf(fields["sighting"]);
    if ("status" in sighting) {
      return sighting;
    }
    word.senses = [...word.senses, { ...sense, sightings: [sighting] }];
    return { status: 201, body: this.detailOf(word) };
  }

  private senseRoute(
    method: string,
    senseId: number,
    third: string | undefined,
    body: unknown,
  ): Answer {
    const word = [...this.words.values()].find((candidate) =>
      candidate.senses.some((sense) => sense.id === senseId),
    );
    const sense = word?.senses.find((candidate) => candidate.id === senseId);
    if (word === undefined || sense === undefined) {
      return NOT_FOUND;
    }
    if (third === "sightings" && method === "POST") {
      this.posted.push(body);
      const sighting = this.sightingOf(body);
      if ("status" in sighting) {
        return sighting;
      }
      sense.sightings = [...sense.sightings, sighting];
      return { status: 201, body: this.detailOf(word) };
    }
    if (method === "DELETE") {
      word.senses = word.senses.filter((candidate) => candidate.id !== senseId);
      if (word.senses.length === 0) {
        this.words.delete(word.id);
      }
      return NO_CONTENT;
    }
    return this.putSense(word, sense, body);
  }

  private putSense(
    word: StoredWord,
    sense: StoredSense,
    body: unknown,
  ): Answer {
    const fields = fieldsOf(body);
    const definition = textOf(fields["definition"]);
    const translation = textOf(fields["translation"]);
    const ownNote = textOf(fields["ownNote"]);
    if (translation === null && ownNote === null) {
      return invalid(
        "translation",
        "a sense needs a French translation or an own note",
      );
    }
    if (definition !== sense.definition || translation !== sense.translation) {
      sense.source = "own";
    }
    sense.partOfSpeech =
      (fields["partOfSpeech"] as PartOfSpeech | undefined) ??
      sense.partOfSpeech;
    sense.definition = definition;
    sense.translation = translation;
    sense.example = textOf(fields["example"]);
    sense.ownNote = ownNote;
    return { status: 200, body: this.detailOf(word) };
  }

  private putSighting(sightingId: number, body: unknown): Answer {
    this.sightingEdits.push(body);
    const fields = fieldsOf(body);
    const page = fields["page"] as number | null;
    for (const word of this.words.values()) {
      for (const sense of word.senses) {
        const stored = sense.sightings.find(
          (sighting) => sighting.id === sightingId,
        );
        if (stored === undefined) {
          continue;
        }
        if (stored.place.kind !== "book" && page !== null) {
          return invalid("page", "only a sighting in a book has a page");
        }
        const day = fields["day"] as CalendarDateText;
        if (day > this.today()) {
          return invalid("day", "must not be in the future");
        }
        sense.sightings = sense.sightings.map((sighting) =>
          sighting.id === sightingId
            ? {
                ...sighting,
                day,
                line: textOf(fields["line"]),
                contextNote: textOf(fields["contextNote"]),
                place:
                  sighting.place.kind === "book"
                    ? { ...sighting.place, page }
                    : sighting.place,
              }
            : sighting,
        );
        return { status: 200, body: this.detailOf(word) };
      }
    }
    return NOT_FOUND;
  }

  private removeSighting(sightingId: number): Answer {
    for (const word of this.words.values()) {
      for (const sense of word.senses) {
        if (sense.sightings.some((sighting) => sighting.id === sightingId)) {
          sense.sightings = sense.sightings.filter(
            (sighting) => sighting.id !== sightingId,
          );
          return NO_CONTENT;
        }
      }
    }
    return NOT_FOUND;
  }

  private resolve(place: PlaceReference): SightingPlace | null {
    if (place.kind === "video") {
      return this.places.video(place.videoId);
    }
    return place.kind === "episode"
      ? this.places.episode(place.episodeId)
      : this.places.book(place.bookId, place.page);
  }

  private detailOf(word: StoredWord): WordDetail {
    const senses = word.senses.map((sense) => ({
      id: sense.id,
      partOfSpeech: sense.partOfSpeech,
      definition: sense.definition,
      translation: sense.translation,
      example: sense.example,
      source: sense.source,
      ownNote: sense.ownNote,
      sightings: sense.sightings
        .flatMap((sighting) => {
          const place = this.resolve(sighting.place);
          return place === null
            ? []
            : [
                {
                  id: sighting.id,
                  place,
                  day: sighting.day,
                  line: sighting.line,
                  contextNote: sighting.contextNote,
                },
              ];
        })
        .sort(
          (left, right) =>
            right.day.localeCompare(left.day) || right.id - left.id,
        ),
    }));
    return {
      id: word.id,
      term: word.term,
      phonetic: word.phonetic,
      audioUrl: word.audioUrl,
      sourceUrl: word.sourceUrl,
      senses,
      sightingCount: senses.reduce(
        (sum, sense) => sum + sense.sightings.length,
        0,
      ),
    };
  }

  private details(): WordDetail[] {
    return [...this.words.values()].map((word) => this.detailOf(word));
  }

  private summaryOf(word: WordDetail): WordSummary {
    const sightings = word.senses
      .flatMap((sense) => sense.sightings)
      .sort(
        (left, right) =>
          right.day.localeCompare(left.day) || right.id - left.id,
      );
    const [latest] = sightings;
    return {
      id: word.id,
      term: word.term,
      phonetic: word.phonetic,
      meanings: word.senses.flatMap((sense) => {
        const meaning = sense.translation ?? sense.ownNote;
        return meaning === null ? [] : [meaning];
      }),
      sightingCount: word.sightingCount,
      latest:
        latest === undefined
          ? null
          : { place: latest.place, day: latest.day, line: latest.line },
    };
  }

  private list(query: URLSearchParams): WordListResponse {
    const all = this.details();
    const text = (query.get("q") ?? "").toLowerCase();
    const numberOf = (name: string): number | null =>
      query.get(name) === null ? null : Number(query.get(name));
    const seriesId = numberOf("seriesId");
    const season = numberOf("season");
    const episodeId = numberOf("episodeId");
    const bookId = numberOf("bookId");
    const videoId = numberOf("videoId");
    const filtersPlace =
      seriesId !== null ||
      season !== null ||
      episodeId !== null ||
      bookId !== null ||
      videoId !== null;
    const metIn = (place: SightingPlace): boolean => {
      if (place.kind === "video") {
        return (
          videoId === place.videoId && bookId === null && seriesId === null
        );
      }
      if (place.kind === "book") {
        return bookId === place.bookId && seriesId === null && videoId === null;
      }
      return (
        bookId === null &&
        videoId === null &&
        (seriesId === null || seriesId === place.seriesId) &&
        (season === null || season === place.season) &&
        (episodeId === null || episodeId === place.episodeId)
      );
    };
    const summaries = all
      .filter(
        (word) =>
          (text === "" ||
            [
              word.term,
              ...word.senses.flatMap((sense) => [
                sense.translation ?? "",
                sense.ownNote ?? "",
              ]),
            ].some((candidate) => candidate.toLowerCase().includes(text))) &&
          (!filtersPlace ||
            word.senses.some((sense) =>
              sense.sightings.some((sighting) => metIn(sighting.place)),
            )),
      )
      .map((word) => this.summaryOf(word));
    const sort = query.get("sort") ?? "recent";
    const alphabetically = (left: WordSummary, right: WordSummary): number =>
      left.term.toLowerCase().localeCompare(right.term.toLowerCase());
    const orders: Record<
      string,
      (left: WordSummary, right: WordSummary) => number
    > = {
      alphabetical: alphabetically,
      most_met: (left, right) =>
        right.sightingCount - left.sightingCount || alphabetically(left, right),
      recent: (left, right) =>
        (right.latest?.day ?? "").localeCompare(left.latest?.day ?? "") ||
        right.id - left.id,
    };
    const places = all.flatMap((word) =>
      word.senses.flatMap((sense) =>
        sense.sightings.map((sighting) => sighting.place),
      ),
    );
    return {
      words: summaries.sort(orders[sort] ?? orders["recent"]),
      wordCount: all.length,
      filters: filtersOf(places),
    };
  }
}

function filtersOf(
  places: readonly SightingPlace[],
): WordListResponse["filters"] {
  const series = new Map<
    number,
    WordListResponse["filters"]["series"][number]
  >();
  const books = new Map<number, { bookId: number; title: string }>();
  const videos = new Map<number, { videoId: number; title: string }>();
  for (const place of places) {
    if (place.kind === "book") {
      books.set(place.bookId, { bookId: place.bookId, title: place.title });
      continue;
    }
    if (place.kind === "video") {
      videos.set(place.videoId, { videoId: place.videoId, title: place.title });
      continue;
    }
    const known = series.get(place.seriesId) ?? {
      seriesId: place.seriesId,
      name: place.seriesName,
      seasons: [],
    };
    const season = known.seasons.find(
      (candidate) => candidate.number === place.season,
    ) ?? { number: place.season, episodes: [] };
    const episodes = season.episodes.some(
      (episode) => episode.episodeId === place.episodeId,
    )
      ? season.episodes
      : [
          ...season.episodes,
          {
            episodeId: place.episodeId,
            number: place.number,
            title: place.title,
          },
        ].sort((left, right) => left.number - right.number);
    series.set(place.seriesId, {
      ...known,
      seasons: [
        ...known.seasons.filter(
          (candidate) => candidate.number !== place.season,
        ),
        { number: place.season, episodes },
      ].sort((left, right) => left.number - right.number),
    });
  }
  return {
    series: [...series.values()].sort((left, right) =>
      left.name.localeCompare(right.name),
    ),
    books: [...books.values()].sort((left, right) =>
      left.title.localeCompare(right.title),
    ),
    videos: [...videos.values()].sort((left, right) =>
      left.title.localeCompare(right.title),
    ),
  };
}

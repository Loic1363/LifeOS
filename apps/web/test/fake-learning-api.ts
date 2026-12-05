import type {
  ApiErrorResponse,
  BookDetail,
  BookSearchResult,
  BookSummary,
  BookVocabulary,
  CalendarDateText,
  EpisodePosition,
  LearningDayResponse,
  LearningLanguage,
  LearningStatus,
  SeriesDetail,
  SeriesSearchResult,
  SeriesSummary,
  SeriesVocabulary,
  SubtitleChoice,
  Video,
  VideoChannel,
  VideoDetail,
  VideoPreviewResponse,
  VocabularyEntry,
  Viewing,
  ViewingLanguages,
  EnglishWeek,
} from "@lifeos/contracts";
import {
  FakeVocabularyApi,
  oldestEntryFirst,
  type PlacedEntry,
} from "./fake-vocabulary-api";

interface Answer {
  readonly status: number;
  readonly body: unknown;
}

export type CatalogSeries = Omit<SeriesSearchResult, "added"> & {
  readonly episodesPerSeason: readonly number[];
};

export type CatalogBook = Omit<BookSearchResult, "added">;

interface StoredEpisode {
  readonly id: number;
  readonly season: number;
  readonly number: number;
  readonly title: string;
}

interface StoredSeries {
  readonly id: number;
  readonly tvmazeId: number;
  readonly name: string;
  readonly premieredYear: number | null;
  readonly endedYear: number | null;
  readonly network: string | null;
  status: LearningStatus;
  readonly coverUrl: string | null;
  refreshedAt: string;
  episodes: StoredEpisode[];
}

interface StoredViewing extends ViewingLanguages {
  readonly id: number;
  episodeId: number;
  day: CalendarDateText;
}

interface StoredBook {
  readonly id: number;
  title: string;
  authors: string[];
  language: LearningLanguage;
  pageCount: number | null;
  status: LearningStatus;
  finishedOn: CalendarDateText | null;
  coverUrl: string | null;
  readonly openLibraryUrl: string | null;
  readonly workKey: string | null;
  marks: Map<CalendarDateText, number>;
}

const NO_CONTENT: Answer = { status: 204, body: undefined };
const FIRST_LANGUAGES: ViewingLanguages = {
  audioLanguage: "english",
  subtitles: "english",
};

interface StoredVideo {
  id: number;
  youtubeId: string;
  title: string;
  channel: string;
  channelId: string | null;
  durationSeconds: number;
  thumbnailUrl: string;
  day: CalendarDateText;
}

export type VideoSeed = Partial<Omit<StoredVideo, "id">> & {
  readonly title: string;
};

export const EPISODE_MINUTES = 40;

const SECONDS_PER_MINUTE = 60;
const DAYS_PER_WEEK = 7;
const MILLISECONDS_PER_DAY = 86_400_000;

function channelKeyOf(video: Pick<StoredVideo, "channel" | "channelId">) {
  return video.channelId === null
    ? `name:${video.channel.trim().toLowerCase()}`
    : `id:${video.channelId}`;
}

function weekOf(day: CalendarDateText): {
  from: CalendarDateText;
  to: CalendarDateText;
} {
  const date = new Date(`${day}T00:00:00Z`);
  const sinceMonday = (date.getUTCDay() + DAYS_PER_WEEK - 1) % DAYS_PER_WEEK;
  const monday = date.getTime() - sinceMonday * MILLISECONDS_PER_DAY;
  const text = (time: number): CalendarDateText =>
    new Date(time).toISOString().slice(0, 10);
  return {
    from: text(monday),
    to: text(monday + (DAYS_PER_WEEK - 1) * MILLISECONDS_PER_DAY),
  };
}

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
const CATALOG_UNAVAILABLE = refusal(
  503,
  "catalog_unavailable",
  "The catalog cannot be reached right now",
);

function invalid(path: string, message: string): Answer {
  return refusal(400, "validation_failed", "The request is invalid", [
    { path, message },
  ]);
}

function distinctWords(entries: readonly VocabularyEntry[]): number {
  return new Set(entries.map((entry) => entry.word.id)).size;
}

function pageOf(placed: PlacedEntry): number | null {
  return placed.place.kind === "book" ? placed.place.page : null;
}

function fieldsOf(body: unknown): Readonly<Record<string, unknown>> {
  return typeof body === "object" && body !== null
    ? (body as Readonly<Record<string, unknown>>)
    : {};
}

export const THE_OFFICE: CatalogSeries = {
  tvmazeId: 526,
  name: "The Office",
  premieredYear: 2005,
  endedYear: 2013,
  network: "NBC",
  episodesPerSeason: [6, 22, 25],
};

export const THE_OFFICE_UK: CatalogSeries = {
  tvmazeId: 1292,
  name: "The Office",
  premieredYear: 2001,
  endedYear: 2003,
  network: "BBC Two",
  episodesPerSeason: [6, 6],
};

export const FRIENDS: CatalogSeries = {
  tvmazeId: 431,
  name: "Friends",
  premieredYear: 1994,
  endedYear: 2004,
  network: "NBC",
  episodesPerSeason: [24, 24],
};

export const ETRANGER: CatalogBook = {
  workKey: "OL1230613W",
  editionKey: "OL58707091M",
  title: "L’étranger",
  authors: ["Albert Camus"],
  firstPublishYear: 1942,
  language: "french",
  pageCount: 194,
  coverId: 15152916,
};

export const VEILLER_SUR_ELLE: CatalogBook = {
  workKey: "OL44097765W",
  editionKey: "OL60315412M",
  title: "Veiller Sur Elle",
  authors: ["Jean-Baptiste Andrea"],
  firstPublishYear: 2023,
  language: null,
  pageCount: null,
  coverId: null,
};

export class FakeLearningApi {
  catalogDown = false;
  seriesCatalog: CatalogSeries[] = [THE_OFFICE, THE_OFFICE_UK, FRIENDS];
  bookCatalog: CatalogBook[] = [ETRANGER, VEILLER_SUR_ELLE];
  private readonly series = new Map<number, StoredSeries>();
  private readonly viewings = new Map<number, StoredViewing>();
  private readonly books = new Map<number, StoredBook>();
  private readonly videos = new Map<number, StoredVideo>();
  readonly videoLookups = new Map<string, VideoPreviewResponse>();
  readonly requestedVideoLinks: string[] = [];
  englishGoalHours = 5;
  videoLookupDown = false;
  private nextId = 1;
  readonly uploadedCovers: { bookId: number; type: string; size: number }[] =
    [];
  readonly vocabulary: FakeVocabularyApi;

  constructor(private readonly today: () => CalendarDateText) {
    this.vocabulary = new FakeVocabularyApi(
      {
        episode: (episodeId) => {
          for (const series of this.series.values()) {
            const episode = series.episodes.find(
              (candidate) => candidate.id === episodeId,
            );
            if (episode !== undefined) {
              return {
                kind: "episode",
                seriesId: series.id,
                seriesName: series.name,
                episodeId,
                season: episode.season,
                number: episode.number,
                title: episode.title,
              };
            }
          }
          return null;
        },
        book: (bookId, page) => {
          const book = this.books.get(bookId);
          return book === undefined
            ? null
            : { kind: "book", bookId, title: book.title, page };
        },
        video: (videoId) => {
          const video = this.videos.get(videoId);
          return video === undefined
            ? null
            : {
                kind: "video",
                videoId,
                title: video.title,
                channel: video.channel,
              };
        },
      },
      today,
    );
  }

  episodeId(seriesId: number, season: number, number: number): number {
    const episode = this.series
      .get(seriesId)
      ?.episodes.find(
        (candidate) =>
          candidate.season === season && candidate.number === number,
      );
    if (episode === undefined) {
      throw new Error(
        `No episode ${String(season)}x${String(number)} in the fake series`,
      );
    }
    return episode.id;
  }

  addSeries(
    catalog: CatalogSeries = THE_OFFICE,
    status: LearningStatus = "in_progress",
  ): number {
    const id = this.takeId();
    this.series.set(id, {
      id,
      tvmazeId: catalog.tvmazeId,
      name: catalog.name,
      premieredYear: catalog.premieredYear,
      endedYear: catalog.endedYear,
      network: catalog.network,
      status,
      coverUrl: `/api/learning/covers/${String(id)}`,
      refreshedAt: "2026-11-14T10:00:00.000Z",
      episodes: catalog.episodesPerSeason.flatMap((count, seasonIndex) =>
        Array.from({ length: count }, (_unused, index) => ({
          id: this.takeId(),
          season: seasonIndex + 1,
          number: index + 1,
          title: `Episode ${String(seasonIndex + 1)}.${String(index + 1)}`,
        })),
      ),
    });
    return id;
  }

  watch(
    seriesId: number,
    season: number,
    number: number,
    day: CalendarDateText,
    languages: ViewingLanguages = FIRST_LANGUAGES,
  ): number {
    const episode = this.series
      .get(seriesId)
      ?.episodes.find(
        (candidate) =>
          candidate.season === season && candidate.number === number,
      );
    if (episode === undefined) {
      throw new Error(
        `No episode ${String(season)}x${String(number)} in the fake series`,
      );
    }
    const id = this.takeId();
    this.viewings.set(id, { id, episodeId: episode.id, day, ...languages });
    return id;
  }

  addBook(
    book: Partial<StoredBook> & { title: string },
    marks: Readonly<Record<CalendarDateText, number>> = {},
  ): number {
    const id = this.takeId();
    this.books.set(id, {
      id,
      authors: [],
      language: "french",
      pageCount: null,
      status: "in_progress",
      finishedOn: null,
      coverUrl: null,
      openLibraryUrl: null,
      workKey: null,
      ...book,
      marks: new Map(Object.entries(marks)),
    });
    return id;
  }

  addVideo(seed: VideoSeed): number {
    const id = this.takeId();
    const youtubeId =
      seed.youtubeId ?? `fakeVideo${String(id).padStart(2, "0")}`;
    this.videos.set(id, {
      id,
      youtubeId,
      channel: "Tidewater Notes",
      channelId: null,
      durationSeconds: 600,
      thumbnailUrl: `https://i.ytimg.com/vi/${youtubeId}/mqdefault.jpg`,
      day: this.today(),
      ...seed,
    });
    return id;
  }

  videoDetail(id: number): VideoDetail {
    const video = this.videos.get(id);
    if (video === undefined) {
      throw new Error(`No fake video ${String(id)}`);
    }
    return this.videoDetailOf(video);
  }

  videoCount(): number {
    return this.videos.size;
  }

  seriesDetail(id: number): SeriesDetail {
    const series = this.series.get(id);
    if (series === undefined) {
      throw new Error(`No fake series ${String(id)}`);
    }
    return this.detailOf(series);
  }

  bookDetail(id: number): BookDetail {
    const book = this.books.get(id);
    if (book === undefined) {
      throw new Error(`No fake book ${String(id)}`);
    }
    return this.bookDetailOf(book);
  }

  seriesCount(): number {
    return this.series.size;
  }

  bookCount(): number {
    return this.books.size;
  }

  route(
    method: string,
    path: string,
    query: URLSearchParams,
    body: unknown,
  ): Answer | null {
    if (!path.startsWith("/learning/")) {
      return null;
    }
    const parts = path.replace("/learning/", "").split("/");
    const [resource, second, third, fourth] = parts;
    const id = Number(second);
    if (resource === "days" && method === "GET" && second !== undefined) {
      return { status: 200, body: this.day(second) };
    }
    if (resource === "series") {
      return this.seriesRoute(method, second, third, fourth, id, query, body);
    }
    if (resource === "viewings") {
      return this.viewingRoute(method, id, body);
    }
    if (resource === "books") {
      return this.bookRoute(method, second, third, fourth, id, query, body);
    }
    if (resource === "vocabulary") {
      return this.vocabulary.route(method, parts.slice(1), query, body);
    }
    if (resource === "videos") {
      return this.videoRoute(method, second, id, query, body);
    }
    if (resource === "english-week" && method === "GET") {
      return { status: 200, body: this.englishWeek() };
    }
    return NOT_FOUND;
  }

  private videosNewestFirst(): StoredVideo[] {
    return [...this.videos.values()].sort(
      (left, right) => right.day.localeCompare(left.day) || right.id - left.id,
    );
  }

  private videoOf(video: StoredVideo): Video {
    return {
      id: video.id,
      youtubeId: video.youtubeId,
      title: video.title,
      channel: video.channel,
      channelKey: channelKeyOf(video),
      durationSeconds: video.durationSeconds,
      thumbnailUrl: video.thumbnailUrl,
      day: video.day,
      wordCount: distinctWords(
        this.videoEntries(video.id).map(({ entry }) => entry),
      ),
    };
  }

  private videoEntries(videoId: number): PlacedEntry[] {
    return this.vocabulary.entriesWhere(
      (place) => place.kind === "video" && place.videoId === videoId,
    );
  }

  private videoDetailOf(video: StoredVideo): VideoDetail {
    const words = new Map<number, VideoDetail["words"][number]>();
    for (const { entry } of this.videoEntries(video.id)) {
      words.set(entry.word.id, {
        wordId: entry.word.id,
        term: entry.word.term,
        meaning: entry.sense.translation ?? entry.sense.ownNote,
      });
    }
    return {
      ...this.videoOf(video),
      watchUrl: `https://www.youtube.com/watch?v=${video.youtubeId}`,
      words: [...words.values()].sort((left, right) =>
        left.term.localeCompare(right.term),
      ),
      sightingCount: this.vocabulary.sightingsWhere(
        (place) => place.kind === "video" && place.videoId === video.id,
      ),
    };
  }

  private channels(): VideoChannel[] {
    const channels = new Map<string, VideoChannel>();
    for (const video of this.videosNewestFirst()) {
      const key = channelKeyOf(video);
      const known = channels.get(key);
      channels.set(
        key,
        known === undefined
          ? {
              key,
              name: video.channel,
              videoCount: 1,
              totalSeconds: video.durationSeconds,
              lastWatchedOn: video.day,
            }
          : {
              ...known,
              videoCount: known.videoCount + 1,
              totalSeconds: known.totalSeconds + video.durationSeconds,
            },
      );
    }
    return [...channels.values()];
  }

  private englishWeek(): EnglishWeek {
    const { from, to } = weekOf(this.today());
    const inWeek = (day: CalendarDateText): boolean => day >= from && day <= to;
    const episodeCount = [...this.viewings.values()].filter(
      (viewing) => viewing.audioLanguage === "english" && inWeek(viewing.day),
    ).length;
    const watched = [...this.videos.values()].filter((video) =>
      inWeek(video.day),
    );
    const seriesSeconds = episodeCount * EPISODE_MINUTES * SECONDS_PER_MINUTE;
    const videoSeconds = watched.reduce(
      (total, video) => total + video.durationSeconds,
      0,
    );
    return {
      weekStart: from,
      weekEnd: to,
      episodeCount,
      episodeMinutes: EPISODE_MINUTES,
      seriesSeconds,
      videoCount: watched.length,
      videoSeconds,
      totalSeconds: seriesSeconds + videoSeconds,
      goalHours: this.englishGoalHours,
    };
  }

  private previewOf(link: string): Answer {
    this.requestedVideoLinks.push(link);
    if (this.videoLookupDown) {
      return refusal(500, "internal_error", "The lookup failed");
    }
    const answer = this.videoLookups.get(link) ?? {
      outcome: "refused",
      reason: "not_a_link",
    };
    if (answer.outcome !== "preview") {
      return { status: 200, body: answer };
    }
    const [latest] = this.videosNewestFirst().filter(
      (video) => video.youtubeId === answer.youtubeId,
    );
    return {
      status: 200,
      body: { ...answer, alreadyWatchedOn: latest?.day ?? null },
    };
  }

  private videoRoute(
    method: string,
    second: string | undefined,
    id: number,
    query: URLSearchParams,
    body: unknown,
  ): Answer {
    if (second === undefined) {
      if (method === "POST") {
        const fields = fieldsOf(body);
        const day =
          (fields["day"] as CalendarDateText | undefined) ?? this.today();
        if (day > this.today()) {
          return invalid("day", "must not be in the future");
        }
        const added = this.addVideo({
          ...(fields as unknown as Omit<StoredVideo, "id" | "day">),
          day,
        });
        return { status: 201, body: this.videoDetail(added) };
      }
      return {
        status: 200,
        body: {
          videos: this.videosNewestFirst().map((video) => this.videoOf(video)),
          channels: this.channels(),
        },
      };
    }
    if (second === "preview") {
      return this.previewOf(query.get("url") ?? "");
    }
    const video = this.videos.get(id);
    if (video === undefined) {
      return NOT_FOUND;
    }
    if (method === "DELETE") {
      this.videos.delete(id);
      this.vocabulary.forgetPlace(
        (place) => place.kind === "video" && place.videoId === id,
      );
      return { status: 204, body: null };
    }
    if (method === "PUT") {
      const fields = fieldsOf(body);
      const day = fields["day"] as CalendarDateText;
      if (day > this.today()) {
        return invalid("day", "must not be in the future");
      }
      video.day = day;
      video.durationSeconds = fields["durationSeconds"] as number;
    }
    return { status: 200, body: this.videoDetailOf(video) };
  }

  private takeId(): number {
    const id = this.nextId;
    this.nextId += 1;
    return id;
  }

  private seriesRoute(
    method: string,
    second: string | undefined,
    third: string | undefined,
    fourth: string | undefined,
    id: number,
    query: URLSearchParams,
    body: unknown,
  ): Answer {
    if (second === undefined) {
      return method === "POST"
        ? this.postSeries(body)
        : {
            status: 200,
            body: {
              series: [...this.series.values()].map((each) =>
                this.summaryOf(each),
              ),
            },
          };
    }
    if (second === "search") {
      return this.searchSeries(query.get("q") ?? "");
    }
    const series = this.series.get(id);
    if (series === undefined) {
      return NOT_FOUND;
    }
    if (third === "refresh") {
      if (this.catalogDown) {
        return CATALOG_UNAVAILABLE;
      }
      series.refreshedAt = "2026-11-20T08:00:00.000Z";
      return { status: 200, body: this.detailOf(series) };
    }
    if (third === "viewings") {
      return this.postViewing(series, fourth === "next", body);
    }
    if (third === "vocabulary") {
      return { status: 200, body: this.vocabularyOfSeries(series) };
    }
    if (method === "DELETE") {
      for (const viewing of this.viewingsOf(series)) {
        this.viewings.delete(viewing.id);
      }
      const episodeIds = new Set(series.episodes.map((episode) => episode.id));
      this.vocabulary.forgetPlace(
        (place) => place.kind === "episode" && episodeIds.has(place.episodeId),
      );
      this.series.delete(id);
      return NO_CONTENT;
    }
    if (method === "PUT") {
      series.status =
        (fieldsOf(body)["status"] as LearningStatus | undefined) ?? "want";
    }
    return { status: 200, body: this.detailOf(series) };
  }

  private searchSeries(text: string): Answer {
    if (this.catalogDown) {
      return CATALOG_UNAVAILABLE;
    }
    const added = new Set(
      [...this.series.values()].map((series) => series.tvmazeId),
    );
    return {
      status: 200,
      body: {
        results: this.seriesCatalog
          .filter((series) =>
            series.name.toLowerCase().includes(text.toLowerCase()),
          )
          .map((result) => ({
            tvmazeId: result.tvmazeId,
            name: result.name,
            premieredYear: result.premieredYear,
            endedYear: result.endedYear,
            network: result.network,
            added: added.has(result.tvmazeId),
          })),
      },
    };
  }

  private postSeries(body: unknown): Answer {
    if (this.catalogDown) {
      return CATALOG_UNAVAILABLE;
    }
    const tvmazeId = fieldsOf(body)["tvmazeId"] as number | undefined;
    const catalog = this.seriesCatalog.find(
      (series) => series.tvmazeId === tvmazeId,
    );
    if (catalog === undefined) {
      return NOT_FOUND;
    }
    if (
      [...this.series.values()].some((series) => series.tvmazeId === tvmazeId)
    ) {
      return refusal(409, "conflict", "This series is already in your library");
    }
    return {
      status: 201,
      body: this.seriesDetail(this.addSeries(catalog, "want")),
    };
  }

  private postViewing(
    series: StoredSeries,
    next: boolean,
    body: unknown,
  ): Answer {
    const episodeId = next
      ? this.progressOf(series).next?.episodeId
      : (fieldsOf(body)["episodeId"] as number | undefined);
    if (
      episodeId === undefined ||
      !series.episodes.some((episode) => episode.id === episodeId)
    ) {
      return invalid(
        "episodeId",
        "there is no episode after the latest viewing",
      );
    }
    const usual = this.defaultsOf(series);
    const id = this.takeId();
    this.viewings.set(id, {
      id,
      episodeId,
      day:
        (fieldsOf(body)["day"] as CalendarDateText | undefined) ?? this.today(),
      audioLanguage:
        (fieldsOf(body)["audioLanguage"] as LearningLanguage | undefined) ??
        usual.audioLanguage,
      subtitles:
        (fieldsOf(body)["subtitles"] as SubtitleChoice | undefined) ??
        usual.subtitles,
    });
    if (series.status === "want") {
      series.status = "in_progress";
    }
    return { status: 201, body: this.detailOf(series) };
  }

  private viewingRoute(method: string, id: number, body: unknown): Answer {
    const viewing = this.viewings.get(id);
    const series = [...this.series.values()].find((candidate) =>
      candidate.episodes.some((episode) => episode.id === viewing?.episodeId),
    );
    if (viewing === undefined || series === undefined) {
      return NOT_FOUND;
    }
    if (method === "DELETE") {
      this.viewings.delete(id);
      return NO_CONTENT;
    }
    this.viewings.set(id, {
      id,
      episodeId:
        (fieldsOf(body)["episodeId"] as number | undefined) ??
        viewing.episodeId,
      day:
        (fieldsOf(body)["day"] as CalendarDateText | undefined) ?? viewing.day,
      audioLanguage:
        (fieldsOf(body)["audioLanguage"] as LearningLanguage | undefined) ??
        viewing.audioLanguage,
      subtitles:
        (fieldsOf(body)["subtitles"] as SubtitleChoice | undefined) ??
        viewing.subtitles,
    });
    return { status: 200, body: this.detailOf(series) };
  }

  private bookRoute(
    method: string,
    second: string | undefined,
    third: string | undefined,
    fourth: string | undefined,
    id: number,
    query: URLSearchParams,
    body: unknown,
  ): Answer {
    if (second === undefined) {
      return method === "POST"
        ? this.postBook(body)
        : {
            status: 200,
            body: {
              books: [...this.books.values()].map((each) =>
                this.bookSummaryOf(each),
              ),
            },
          };
    }
    if (second === "search") {
      return this.searchBooks(query.get("q") ?? "");
    }
    const book = this.books.get(id);
    if (book === undefined) {
      return NOT_FOUND;
    }
    if (third === "progress" && fourth !== undefined) {
      return this.progressRoute(method, book, fourth, body);
    }
    if (third === "cover" && method === "PUT") {
      return this.putCover(book, body);
    }
    if (third === "vocabulary") {
      return { status: 200, body: this.vocabularyOfBook(book) };
    }
    if (method === "DELETE") {
      this.vocabulary.forgetPlace(
        (place) => place.kind === "book" && place.bookId === id,
      );
      this.books.delete(id);
      return NO_CONTENT;
    }
    if (method === "PUT") {
      return this.putBook(book, body);
    }
    return { status: 200, body: this.bookDetailOf(book) };
  }

  private searchBooks(text: string): Answer {
    if (this.catalogDown) {
      return CATALOG_UNAVAILABLE;
    }
    const added = new Set([...this.books.values()].map((book) => book.workKey));
    return {
      status: 200,
      body: {
        results: this.bookCatalog
          .filter((book) =>
            book.title.toLowerCase().includes(text.toLowerCase()),
          )
          .map((book) => ({ ...book, added: added.has(book.workKey) })),
      },
    };
  }

  private postBook(body: unknown): Answer {
    const fromCatalog =
      (fieldsOf(body)["source"] as string | undefined) === "open_library";
    const workKey = (fieldsOf(body)["workKey"] as string | undefined) ?? null;
    const id = this.addBook({
      title: (fieldsOf(body)["title"] as string | undefined) ?? "",
      authors: (fieldsOf(body)["authors"] as string[] | undefined) ?? [],
      language:
        (fieldsOf(body)["language"] as LearningLanguage | undefined) ??
        "french",
      pageCount:
        (fieldsOf(body)["pageCount"] as number | null | undefined) ?? null,
      status: "want",
      workKey: fromCatalog ? workKey : null,
      coverUrl:
        fromCatalog &&
        (fieldsOf(body)["coverId"] as number | null | undefined) != null
          ? `/api/learning/covers/${String(this.nextId)}`
          : null,
      openLibraryUrl:
        fromCatalog && workKey !== null
          ? `https://openlibrary.org/works/${workKey}`
          : null,
    });
    return { status: 201, body: this.bookDetail(id) };
  }

  private putCover(book: StoredBook, body: unknown): Answer {
    if (!(body instanceof Blob) || !body.type.startsWith("image/")) {
      return invalid("cover", "must be a JPEG, PNG or WebP image");
    }
    this.uploadedCovers.push({
      bookId: book.id,
      type: body.type,
      size: body.size,
    });
    book.coverUrl = `/api/learning/covers/${String(this.takeId())}`;
    return { status: 200, body: this.bookDetailOf(book) };
  }

  private putBook(book: StoredBook, body: unknown): Answer {
    const status =
      (fieldsOf(body)["status"] as LearningStatus | undefined) ?? book.status;
    const pageCount =
      (fieldsOf(body)["pageCount"] as number | null | undefined) ?? null;
    const furthest = Math.max(0, ...book.marks.values());
    if (pageCount !== null && pageCount < furthest) {
      return invalid(
        "pageCount",
        `must not be below page ${String(furthest)}, already entered`,
      );
    }
    if (status === "finished" && book.status !== "finished") {
      const day =
        (fieldsOf(body)["day"] as CalendarDateText | undefined) ?? this.today();
      book.finishedOn = day;
      if (pageCount !== null) {
        book.marks.set(day, pageCount);
      }
    }
    if (status !== "finished") {
      book.finishedOn = null;
    }
    book.title = (fieldsOf(body)["title"] as string | undefined) ?? book.title;
    book.authors =
      (fieldsOf(body)["authors"] as string[] | undefined) ?? book.authors;
    book.language =
      (fieldsOf(body)["language"] as LearningLanguage | undefined) ??
      book.language;
    book.pageCount = pageCount;
    book.status = status;
    return { status: 200, body: this.bookDetailOf(book) };
  }

  private progressRoute(
    method: string,
    book: StoredBook,
    day: CalendarDateText,
    body: unknown,
  ): Answer {
    if (method === "DELETE") {
      return book.marks.delete(day)
        ? { status: 200, body: this.bookDetailOf(book) }
        : NOT_FOUND;
    }
    const page = (fieldsOf(body)["page"] as number | undefined) ?? 0;
    const earlier = this.sortedMarks(book)
      .filter(([markDay]) => markDay < day)
      .at(-1);
    if (book.pageCount !== null && page > book.pageCount) {
      return invalid(
        "page",
        `must not be above the ${String(book.pageCount)} pages of the book`,
      );
    }
    if (earlier !== undefined && page < earlier[1]) {
      return invalid(
        "page",
        `must not be below page ${String(earlier[1])}, entered on ${earlier[0]}`,
      );
    }
    book.marks.set(day, page);
    if (book.pageCount !== null && page >= book.pageCount) {
      book.status = "finished";
      book.finishedOn = day;
    } else if (book.status === "want") {
      book.status = "in_progress";
    }
    return { status: 200, body: this.bookDetailOf(book) };
  }

  private viewingsOf(series: StoredSeries): StoredViewing[] {
    const episodeIds = new Set(series.episodes.map((episode) => episode.id));
    return [...this.viewings.values()]
      .filter((viewing) => episodeIds.has(viewing.episodeId))
      .sort(
        (left, right) =>
          left.day.localeCompare(right.day) || left.id - right.id,
      );
  }

  private defaultsOf(series: StoredSeries): ViewingLanguages {
    const latest = this.viewingsOf(series).at(-1);
    return latest === undefined
      ? FIRST_LANGUAGES
      : { audioLanguage: latest.audioLanguage, subtitles: latest.subtitles };
  }

  private positionOf(episode: StoredEpisode): EpisodePosition {
    return {
      episodeId: episode.id,
      season: episode.season,
      number: episode.number,
      title: episode.title,
    };
  }

  private progressOf(series: StoredSeries): SeriesSummary["progress"] {
    const viewings = this.viewingsOf(series);
    const latestViewing = viewings.at(-1);
    const latestIndex = series.episodes.findIndex(
      (episode) => episode.id === latestViewing?.episodeId,
    );
    const latest = series.episodes[latestIndex];
    const next = series.episodes[latestIndex + 1];
    return {
      episodeCount: series.episodes.length,
      watchedEpisodes: new Set(viewings.map((viewing) => viewing.episodeId))
        .size,
      viewingCount: viewings.length,
      latest:
        latest === undefined
          ? null
          : {
              season: latest.season,
              number: latest.number,
              seasonEpisodeCount: series.episodes.filter(
                (episode) => episode.season === latest.season,
              ).length,
            },
      next: next === undefined ? null : this.positionOf(next),
    };
  }

  private summaryOf(series: StoredSeries): SeriesSummary {
    return {
      id: series.id,
      name: series.name,
      premieredYear: series.premieredYear,
      endedYear: series.endedYear,
      network: series.network,
      status: series.status,
      coverUrl: series.coverUrl,
      progress: this.progressOf(series),
      wordCount: distinctWords(
        this.entriesOfSeries(series).map((placed) => placed.entry),
      ),
    };
  }

  private entriesOfSeries(series: StoredSeries): PlacedEntry[] {
    return this.vocabulary.entriesWhere(
      (place) => place.kind === "episode" && place.seriesId === series.id,
    );
  }

  private vocabularyOfSeries(series: StoredSeries): SeriesVocabulary {
    const placed = this.entriesOfSeries(series);
    const everyEntry = placed.map((each) => each.entry);
    const seasons = [...new Set(series.episodes.map((each) => each.season))];
    const withEntries = seasons.map((number) => {
      const episodes = series.episodes
        .filter((episode) => episode.season === number)
        .map((episode) => {
          const entries = placed
            .filter(
              ({ place }) =>
                place.kind === "episode" && place.episodeId === episode.id,
            )
            .map((each) => each.entry)
            .sort(oldestEntryFirst);
          return {
            id: episode.id,
            number: episode.number,
            title: episode.title,
            wordCount: distinctWords(entries),
            entries,
          };
        });
      return {
        number,
        wordCount: distinctWords(episodes.flatMap((each) => each.entries)),
        episodes,
      };
    });
    return {
      seriesId: series.id,
      name: series.name,
      coverUrl: series.coverUrl,
      totals: {
        words: distinctWords(everyEntry),
        sightings: everyEntry.length,
        episodes: withEntries
          .flatMap((season) => season.episodes)
          .filter((episode) => episode.entries.length > 0).length,
      },
      latestViewingSeason: this.progressOf(series).latest?.season ?? null,
      seasons: withEntries,
    };
  }

  private vocabularyOfBook(book: StoredBook): BookVocabulary {
    const placed = this.vocabulary
      .entriesWhere(
        (place) => place.kind === "book" && place.bookId === book.id,
      )
      .sort(
        (left, right) =>
          (pageOf(left) ?? Number.MAX_SAFE_INTEGER) -
            (pageOf(right) ?? Number.MAX_SAFE_INTEGER) ||
          oldestEntryFirst(left.entry, right.entry),
      );
    return {
      bookId: book.id,
      title: book.title,
      authors: book.authors,
      coverUrl: book.coverUrl,
      totals: {
        words: distinctWords(placed.map((each) => each.entry)),
        sightings: placed.length,
      },
      entries: placed.map((each) => ({ ...each.entry, page: pageOf(each) })),
    };
  }

  private viewingOf(series: StoredSeries, viewing: StoredViewing): Viewing[] {
    const episode = series.episodes.find(
      (candidate) => candidate.id === viewing.episodeId,
    );
    return episode === undefined
      ? []
      : [
          {
            id: viewing.id,
            episodeId: episode.id,
            season: episode.season,
            number: episode.number,
            title: episode.title,
            day: viewing.day,
            audioLanguage: viewing.audioLanguage,
            subtitles: viewing.subtitles,
          },
        ];
  }

  private detailOf(series: StoredSeries): SeriesDetail {
    const viewings = this.viewingsOf(series);
    const seasons = [...new Set(series.episodes.map((each) => each.season))];
    return {
      ...this.summaryOf(series),
      tvmazeUrl: `https://www.tvmaze.com/shows/${String(series.tvmazeId)}`,
      refreshedAt: series.refreshedAt,
      seasons: seasons.map((number) => {
        const episodes = series.episodes
          .filter((episode) => episode.season === number)
          .map((episode) => ({
            id: episode.id,
            number: episode.number,
            title: episode.title,
            airDate: null,
            viewingCount: viewings.filter(
              (viewing) => viewing.episodeId === episode.id,
            ).length,
            words: this.vocabulary.wordsOfEpisode(episode.id),
          }));
        return {
          number,
          wordCount: new Set(
            episodes.flatMap((episode) =>
              episode.words.map((word) => word.wordId),
            ),
          ).size,
          episodes,
        };
      }),
      sightingCount: this.vocabulary.sightingsWhere(
        (place) => place.kind === "episode" && place.seriesId === series.id,
      ),
      viewings: [...viewings]
        .reverse()
        .flatMap((viewing) => this.viewingOf(series, viewing)),
      viewingDefaults: this.defaultsOf(series),
    };
  }

  private sortedMarks(book: StoredBook): [CalendarDateText, number][] {
    return [...book.marks].sort(([left], [right]) => left.localeCompare(right));
  }

  private entriesOf(book: StoredBook): BookDetail["progress"] {
    let previous = 0;
    return this.sortedMarks(book).map(([day, page]) => {
      const pagesRead = Math.max(0, page - previous);
      previous = page;
      return { day, page, pagesRead };
    });
  }

  private bookSummaryOf(book: StoredBook): BookSummary {
    const marks = this.sortedMarks(book);
    return {
      id: book.id,
      title: book.title,
      authors: book.authors,
      language: book.language,
      pageCount: book.pageCount,
      status: book.status,
      coverUrl: book.coverUrl,
      currentPage: marks.at(-1)?.[1] ?? null,
      startedOn: marks[0]?.[0] ?? null,
      finishedOn: book.finishedOn,
    };
  }

  private bookDetailOf(book: StoredBook): BookDetail {
    return {
      ...this.bookSummaryOf(book),
      openLibraryUrl: book.openLibraryUrl,
      progress: [...this.entriesOf(book)].reverse(),
      words: this.vocabulary.wordsOfBook(book.id),
      sightingCount: this.vocabulary.sightingsWhere(
        (place) => place.kind === "book" && place.bookId === book.id,
      ),
    };
  }

  private day(date: CalendarDateText): LearningDayResponse {
    const library = [...this.series.values()];
    const shelf = [...this.books.values()];
    const viewings = library.flatMap((series) =>
      this.viewingsOf(series)
        .filter((viewing) => viewing.day === date)
        .flatMap((viewing) =>
          this.viewingOf(series, viewing).map((each) => ({
            ...each,
            seriesId: series.id,
            seriesName: series.name,
            wordCount: this.vocabulary.wordsOfEpisode(each.episodeId).length,
          })),
        ),
    );
    const reading = shelf.flatMap((book) =>
      this.entriesOf(book)
        .filter((entry) => entry.day === date)
        .map((entry) => ({
          bookId: book.id,
          title: book.title,
          page: entry.page,
          pagesRead: entry.pagesRead,
        })),
    );
    return {
      date,
      viewings,
      reading,
      totals: {
        episodes: viewings.length,
        episodesByAudio: {
          english: viewings.filter((each) => each.audioLanguage === "english")
            .length,
          french: viewings.filter((each) => each.audioLanguage === "french")
            .length,
        },
        pagesRead: reading.reduce((sum, entry) => sum + entry.pagesRead, 0),
      },
      watching: library
        .filter((series) => series.status === "in_progress")
        .map((series) => ({
          seriesId: series.id,
          name: series.name,
          next: this.progressOf(series).next,
          defaults: this.defaultsOf(series),
        })),
      books: shelf
        .filter((book) => book.status === "in_progress" || book.marks.has(date))
        .map((book) => ({
          bookId: book.id,
          title: book.title,
          pageCount: book.pageCount,
          pageOnDay: book.marks.get(date) ?? null,
          pageBefore:
            this.sortedMarks(book)
              .filter(([day]) => day < date)
              .at(-1)?.[1] ?? null,
        })),
    };
  }
}

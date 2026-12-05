import type {
  BookDescription,
  BookRecord,
  BookRepository,
  BookState,
  NewBook,
} from "../src/application/learning/book-repository.js";
import type {
  CoverImage,
  CoverRepository,
} from "../src/application/learning/cover-image.js";
import type {
  CatalogSnapshot,
  NewSeries,
  SeriesRecord,
  SeriesRepository,
  ViewingOfSeries,
} from "../src/application/learning/series-repository.js";
import {
  type CalendarDate,
  calendarDatesEqual,
  compareCalendarDates,
} from "../src/domain/calendar/calendar-date.js";
import type { Episode } from "../src/domain/learning/episodes.js";
import type { LearningStatus } from "../src/domain/learning/learning-values.js";
import {
  type ReadingMark,
  inDayOrder,
} from "../src/domain/learning/reading-progress.js";
import type {
  Viewing,
  ViewingDetails,
} from "../src/domain/learning/viewings.js";
import type { VideoRepository } from "../src/application/learning/video-repository.js";
import type {
  Video,
  VideoDetails,
  VideoEdit,
} from "../src/domain/learning/video.js";
import type {
  NewSighting,
  NewWord,
  PlaceReference,
  SenseOfWord,
  SightingOfWord,
  VocabularyRepository,
  VocabularyScope,
  WordAudio,
} from "../src/application/learning/vocabulary-repository.js";
import type {
  Sense,
  SenseDetails,
  Sighting,
  SightingEdit,
  SightingPlace,
  Word,
} from "../src/domain/learning/vocabulary.js";

export class FakeCoverRepository implements CoverRepository {
  private readonly stored = new Map<number, CoverImage>();
  private nextId = 1;

  find(id: number): Promise<CoverImage | null> {
    return Promise.resolve(this.stored.get(id) ?? null);
  }

  keep(cover: CoverImage | null): number | null {
    if (cover === null) {
      return null;
    }
    const id = this.nextId;
    this.nextId += 1;
    this.stored.set(id, cover);
    return id;
  }

  discard(id: number | null): void {
    if (id !== null) {
      this.stored.delete(id);
    }
  }

  count(): number {
    return this.stored.size;
  }
}

interface StoredEpisode extends Episode {
  readonly tvmazeId: number;
}

interface StoredSeries extends Omit<SeriesRecord, "episodes" | "viewings"> {
  readonly episodes: readonly StoredEpisode[];
}

export class FakeSeriesRepository implements SeriesRepository {
  private readonly stored = new Map<number, StoredSeries>();
  private readonly viewings = new Map<number, Viewing>();
  private nextSeriesId = 1;
  private nextEpisodeId = 1;
  private nextViewingId = 1;

  constructor(private readonly covers = new FakeCoverRepository()) {}

  list(): Promise<readonly SeriesRecord[]> {
    return Promise.resolve(
      [...this.stored.values()].map((series) => this.recordOf(series)),
    );
  }

  find(id: number): Promise<SeriesRecord | null> {
    const series = this.stored.get(id);
    return Promise.resolve(series === undefined ? null : this.recordOf(series));
  }

  findByTvmazeId(tvmazeId: number): Promise<SeriesRecord | null> {
    const series = [...this.stored.values()].find(
      (candidate) => candidate.tvmazeId === tvmazeId,
    );
    return Promise.resolve(series === undefined ? null : this.recordOf(series));
  }

  addedTvmazeIds(): Promise<readonly number[]> {
    return Promise.resolve(
      [...this.stored.values()].map((series) => series.tvmazeId),
    );
  }

  add(series: NewSeries): Promise<SeriesRecord> {
    const stored: StoredSeries = {
      id: this.nextSeriesId,
      tvmazeId: series.tvmazeId,
      name: series.name,
      premiered: series.premiered,
      ended: series.ended,
      network: series.network,
      tvmazeUrl: series.tvmazeUrl,
      status: series.status,
      coverId: this.covers.keep(series.cover),
      refreshedAt: series.takenAt,
      episodes: series.episodes.map((episode) => ({
        ...episode,
        id: this.takeEpisodeId(),
      })),
    };
    this.nextSeriesId += 1;
    this.stored.set(stored.id, stored);
    return Promise.resolve(this.recordOf(stored));
  }

  setStatus(id: number, status: LearningStatus): Promise<boolean> {
    const series = this.stored.get(id);
    if (series === undefined) {
      return Promise.resolve(false);
    }
    this.stored.set(id, { ...series, status });
    return Promise.resolve(true);
  }

  refresh(id: number, snapshot: CatalogSnapshot): Promise<boolean> {
    const series = this.stored.get(id);
    if (series === undefined) {
      return Promise.resolve(false);
    }
    const listed = new Set(snapshot.episodes.map((each) => each.tvmazeId));
    const watched = new Set(
      [...this.viewings.values()].map((viewing) => viewing.episodeId),
    );
    const kept = series.episodes.filter(
      (episode) => !listed.has(episode.tvmazeId) && watched.has(episode.id),
    );
    const refreshed = snapshot.episodes.map((episode) => ({
      ...episode,
      id:
        series.episodes.find((known) => known.tvmazeId === episode.tvmazeId)
          ?.id ?? this.takeEpisodeId(),
    }));
    const coverId =
      snapshot.cover === null
        ? series.coverId
        : this.replaceCover(series.coverId, snapshot.cover);
    this.stored.set(id, {
      ...series,
      name: snapshot.name,
      premiered: snapshot.premiered,
      ended: snapshot.ended,
      network: snapshot.network,
      tvmazeUrl: snapshot.tvmazeUrl,
      refreshedAt: snapshot.takenAt,
      coverId,
      episodes: [...kept, ...refreshed],
    });
    return Promise.resolve(true);
  }

  remove(id: number): Promise<boolean> {
    const series = this.stored.get(id);
    if (series === undefined) {
      return Promise.resolve(false);
    }
    for (const viewing of this.recordOf(series).viewings) {
      this.viewings.delete(viewing.id);
    }
    this.covers.discard(series.coverId);
    this.stored.delete(id);
    return Promise.resolve(true);
  }

  removeAll(): Promise<void> {
    for (const series of this.stored.values()) {
      this.covers.discard(series.coverId);
    }
    this.stored.clear();
    this.viewings.clear();
    return Promise.resolve();
  }

  findViewingsBetween(
    from: CalendarDate,
    to: CalendarDate,
  ): Promise<readonly Viewing[]> {
    return Promise.resolve(
      [...this.viewings.values()].filter(
        (viewing) =>
          compareCalendarDates(viewing.day, from) >= 0 &&
          compareCalendarDates(viewing.day, to) <= 0,
      ),
    );
  }

  findViewing(viewingId: number): Promise<ViewingOfSeries | null> {
    const viewing = this.viewings.get(viewingId);
    const series =
      viewing === undefined
        ? undefined
        : this.seriesOfEpisode(viewing.episodeId);
    return Promise.resolve(
      viewing === undefined || series === undefined
        ? null
        : { seriesId: series.id, viewing },
    );
  }

  addViewing(details: ViewingDetails): Promise<Viewing> {
    const viewing = { ...details, id: this.nextViewingId };
    this.nextViewingId += 1;
    this.viewings.set(viewing.id, viewing);
    return Promise.resolve(viewing);
  }

  updateViewing(
    viewingId: number,
    details: ViewingDetails,
  ): Promise<Viewing | null> {
    if (!this.viewings.has(viewingId)) {
      return Promise.resolve(null);
    }
    const viewing = { ...details, id: viewingId };
    this.viewings.set(viewingId, viewing);
    return Promise.resolve(viewing);
  }

  removeViewing(viewingId: number): Promise<boolean> {
    return Promise.resolve(this.viewings.delete(viewingId));
  }

  viewingCount(): number {
    return this.viewings.size;
  }

  private takeEpisodeId(): number {
    const id = this.nextEpisodeId;
    this.nextEpisodeId += 1;
    return id;
  }

  private replaceCover(
    current: number | null,
    cover: CoverImage,
  ): number | null {
    this.covers.discard(current);
    return this.covers.keep(cover);
  }

  private seriesOfEpisode(episodeId: number): StoredSeries | undefined {
    return [...this.stored.values()].find((series) =>
      series.episodes.some((episode) => episode.id === episodeId),
    );
  }

  private recordOf(series: StoredSeries): SeriesRecord {
    const episodeIds = new Set(series.episodes.map((episode) => episode.id));
    return {
      ...series,
      episodes: series.episodes.map((episode) => ({
        id: episode.id,
        season: episode.season,
        number: episode.number,
        title: episode.title,
        airDate: episode.airDate,
      })),
      viewings: [...this.viewings.values()].filter((viewing) =>
        episodeIds.has(viewing.episodeId),
      ),
    };
  }
}

export class FakeBookRepository implements BookRepository {
  private readonly stored = new Map<number, BookRecord>();
  private nextId = 1;

  constructor(private readonly covers = new FakeCoverRepository()) {}

  list(): Promise<readonly BookRecord[]> {
    return Promise.resolve([...this.stored.values()]);
  }

  find(id: number): Promise<BookRecord | null> {
    return Promise.resolve(this.stored.get(id) ?? null);
  }

  addedWorkKeys(): Promise<readonly string[]> {
    return Promise.resolve(
      [...this.stored.values()].flatMap((book) =>
        book.openLibraryWorkKey === null ? [] : [book.openLibraryWorkKey],
      ),
    );
  }

  add(book: NewBook): Promise<BookRecord> {
    const record: BookRecord = {
      id: this.nextId,
      openLibraryWorkKey: book.openLibraryWorkKey,
      openLibraryEditionKey: book.openLibraryEditionKey,
      title: book.title,
      authors: book.authors,
      language: book.language,
      pageCount: book.pageCount,
      status: book.status,
      finishedOn: book.finishedOn,
      coverId: this.covers.keep(book.cover),
      marks: [],
    };
    this.nextId += 1;
    this.stored.set(record.id, record);
    return Promise.resolve(record);
  }

  describe(id: number, description: BookDescription): Promise<boolean> {
    return Promise.resolve(this.change(id, () => description));
  }

  setState(id: number, state: BookState): Promise<boolean> {
    return Promise.resolve(this.change(id, () => state));
  }

  setCover(id: number, cover: CoverImage): Promise<boolean> {
    const book = this.stored.get(id);
    if (book === undefined) {
      return Promise.resolve(false);
    }
    this.covers.discard(book.coverId);
    return Promise.resolve(
      this.change(id, () => ({ coverId: this.covers.keep(cover) })),
    );
  }

  saveMark(id: number, mark: ReadingMark): Promise<void> {
    this.change(id, (book) => ({
      marks: inDayOrder([
        ...book.marks.filter(
          (other) => !calendarDatesEqual(other.day, mark.day),
        ),
        mark,
      ]),
    }));
    return Promise.resolve();
  }

  removeMark(id: number, day: CalendarDate): Promise<boolean> {
    const book = this.stored.get(id);
    const marks = book?.marks.filter(
      (mark) => !calendarDatesEqual(mark.day, day),
    );
    if (
      book === undefined ||
      marks === undefined ||
      marks.length === book.marks.length
    ) {
      return Promise.resolve(false);
    }
    this.stored.set(id, { ...book, marks });
    return Promise.resolve(true);
  }

  remove(id: number): Promise<boolean> {
    this.covers.discard(this.stored.get(id)?.coverId ?? null);
    return Promise.resolve(this.stored.delete(id));
  }

  removeAll(): Promise<void> {
    for (const book of this.stored.values()) {
      this.covers.discard(book.coverId);
    }
    this.stored.clear();
    return Promise.resolve();
  }

  private change(
    id: number,
    changes: (book: BookRecord) => Partial<BookRecord>,
  ): boolean {
    const book = this.stored.get(id);
    if (book === undefined) {
      return false;
    }
    this.stored.set(id, { ...book, ...changes(book) });
    return true;
  }
}

interface StoredSighting extends NewSighting {
  readonly id: number;
  readonly senseId: number;
}

interface StoredSense extends SenseDetails {
  readonly id: number;
  readonly wordId: number;
}

interface StoredWord {
  readonly id: number;
  readonly term: string;
  readonly normalizedTerm: string;
  readonly phonetic: string | null;
  readonly sourceUrl: string | null;
  readonly audioId: number | null;
}

export class FakeVideoRepository implements VideoRepository {
  private readonly stored = new Map<number, Video>();
  private nextId = 1;

  list(): Promise<readonly Video[]> {
    return Promise.resolve([...this.stored.values()]);
  }

  find(id: number): Promise<Video | null> {
    return Promise.resolve(this.stored.get(id) ?? null);
  }

  async findByYoutubeId(youtubeId: string): Promise<readonly Video[]> {
    return (await this.list()).filter((video) => video.youtubeId === youtubeId);
  }

  async findBetween(
    from: CalendarDate,
    to: CalendarDate,
  ): Promise<readonly Video[]> {
    return (await this.list()).filter(
      (video) =>
        compareCalendarDates(video.day, from) >= 0 &&
        compareCalendarDates(video.day, to) <= 0,
    );
  }

  add(details: VideoDetails): Promise<Video> {
    const video = { ...details, id: this.nextId };
    this.nextId += 1;
    this.stored.set(video.id, video);
    return Promise.resolve(video);
  }

  update(id: number, edit: VideoEdit): Promise<Video | null> {
    const video = this.stored.get(id);
    if (video === undefined) {
      return Promise.resolve(null);
    }
    const updated = { ...video, ...edit };
    this.stored.set(id, updated);
    return Promise.resolve(updated);
  }

  remove(id: number): Promise<boolean> {
    return Promise.resolve(this.stored.delete(id));
  }

  removeAll(): Promise<void> {
    this.stored.clear();
    return Promise.resolve();
  }
}

function isWithin(place: SightingPlace, scope: VocabularyScope): boolean {
  if (place.kind === "book") {
    return scope.bookId === place.bookId;
  }
  if (place.kind === "video") {
    return scope.videoId === place.videoId;
  }
  return (
    scope.seriesId === place.seriesId ||
    (scope.episodeIds?.includes(place.episodeId) ?? false)
  );
}

export class FakeVocabularyRepository implements VocabularyRepository {
  private readonly words = new Map<number, StoredWord>();
  private readonly senses = new Map<number, StoredSense>();
  private readonly sightings = new Map<number, StoredSighting>();
  private readonly audio = new Map<number, WordAudio>();
  private nextId = 1;

  constructor(
    private readonly series: SeriesRepository,
    private readonly books: BookRepository,
    private readonly videos: VideoRepository = new FakeVideoRepository(),
  ) {}

  async list(scope?: VocabularyScope): Promise<readonly Word[]> {
    const words = await Promise.all(
      [...this.words.values()].map((word) => this.wordOf(word)),
    );
    return scope === undefined
      ? words
      : words.filter((word) =>
          word.senses.some((sense) =>
            sense.sightings.some(({ place }) => isWithin(place, scope)),
          ),
        );
  }

  async find(id: number): Promise<Word | null> {
    const word = this.words.get(id);
    return word === undefined ? null : this.wordOf(word);
  }

  async findByNormalizedTerm(normalizedTerm: string): Promise<Word | null> {
    const word = [...this.words.values()].find(
      (candidate) => candidate.normalizedTerm === normalizedTerm,
    );
    return word === undefined ? null : this.wordOf(word);
  }

  async findSense(senseId: number): Promise<SenseOfWord | null> {
    const sense = this.senses.get(senseId);
    return sense === undefined
      ? null
      : { wordId: sense.wordId, sense: await this.senseOf(sense) };
  }

  async findSighting(sightingId: number): Promise<SightingOfWord | null> {
    const stored = this.sightings.get(sightingId);
    const sense =
      stored === undefined ? undefined : this.senses.get(stored.senseId);
    if (stored === undefined || sense === undefined) {
      return null;
    }
    const sighting = (await this.sightingsOf(sense.id)).find(
      (candidate) => candidate.id === sightingId,
    );
    return sighting === undefined ? null : { wordId: sense.wordId, sighting };
  }

  async resolvePlace(place: PlaceReference): Promise<SightingPlace | null> {
    if (place.kind === "book") {
      const book = await this.books.find(place.bookId);
      return book === null
        ? null
        : {
            kind: "book",
            bookId: book.id,
            title: book.title,
            page: place.page,
          };
    }
    if (place.kind === "video") {
      const video = await this.videos.find(place.videoId);
      return video === null
        ? null
        : {
            kind: "video",
            videoId: video.id,
            title: video.title,
            channel: video.channel,
          };
    }
    for (const series of await this.series.list()) {
      const episode = series.episodes.find(
        (candidate) => candidate.id === place.episodeId,
      );
      if (episode !== undefined) {
        return {
          kind: "episode",
          seriesId: series.id,
          seriesName: series.name,
          episodeId: episode.id,
          season: episode.season,
          number: episode.number,
          title: episode.title,
        };
      }
    }
    return null;
  }

  async add(word: NewWord): Promise<Word> {
    if ((await this.findByNormalizedTerm(word.normalizedTerm)) !== null) {
      throw new Error(`${word.normalizedTerm} is already stored`);
    }
    const stored: StoredWord = {
      id: this.takeId(),
      term: word.term,
      normalizedTerm: word.normalizedTerm,
      phonetic: word.phonetic,
      sourceUrl: word.sourceUrl,
      audioId: word.audio === null ? null : this.keepAudio(word.audio),
    };
    this.words.set(stored.id, stored);
    await this.addSense(stored.id, word.sense, word.sighting);
    return this.wordOf(stored);
  }

  async addSense(
    wordId: number,
    sense: SenseDetails,
    sighting: NewSighting,
  ): Promise<boolean> {
    if (!this.words.has(wordId)) {
      return false;
    }
    const stored: StoredSense = { ...sense, id: this.takeId(), wordId };
    this.senses.set(stored.id, stored);
    return this.addSighting(stored.id, sighting);
  }

  updateSense(senseId: number, sense: SenseDetails): Promise<boolean> {
    const stored = this.senses.get(senseId);
    if (stored === undefined) {
      return Promise.resolve(false);
    }
    this.senses.set(senseId, { ...stored, ...sense });
    return Promise.resolve(true);
  }

  addSighting(senseId: number, sighting: NewSighting): Promise<boolean> {
    if (!this.senses.has(senseId)) {
      return Promise.resolve(false);
    }
    const id = this.takeId();
    this.sightings.set(id, { ...sighting, id, senseId });
    return Promise.resolve(true);
  }

  updateSighting(sightingId: number, edit: SightingEdit): Promise<boolean> {
    const stored = this.sightings.get(sightingId);
    if (stored === undefined) {
      return Promise.resolve(false);
    }
    this.sightings.set(sightingId, {
      ...stored,
      day: edit.day,
      line: edit.line,
      contextNote: edit.contextNote,
      place:
        stored.place.kind === "book"
          ? { ...stored.place, page: edit.page }
          : stored.place,
    });
    return Promise.resolve(true);
  }

  removeSighting(sightingId: number): Promise<boolean> {
    return Promise.resolve(this.sightings.delete(sightingId));
  }

  removeSense(senseId: number): Promise<boolean> {
    for (const sighting of this.sightings.values()) {
      if (sighting.senseId === senseId) {
        this.sightings.delete(sighting.id);
      }
    }
    return Promise.resolve(this.senses.delete(senseId));
  }

  async remove(wordId: number): Promise<boolean> {
    const word = this.words.get(wordId);
    if (word === undefined) {
      return false;
    }
    for (const sense of this.senses.values()) {
      if (sense.wordId === wordId) {
        await this.removeSense(sense.id);
      }
    }
    if (word.audioId !== null) {
      this.audio.delete(word.audioId);
    }
    return this.words.delete(wordId);
  }

  removeAll(): Promise<void> {
    this.words.clear();
    this.senses.clear();
    this.sightings.clear();
    this.audio.clear();
    return Promise.resolve();
  }

  findAudio(audioId: number): Promise<WordAudio | null> {
    return Promise.resolve(this.audio.get(audioId) ?? null);
  }

  audioCount(): number {
    return this.audio.size;
  }

  sightingCount(): number {
    return this.sightings.size;
  }

  private takeId(): number {
    const id = this.nextId;
    this.nextId += 1;
    return id;
  }

  private keepAudio(audio: WordAudio): number {
    const id = this.takeId();
    this.audio.set(id, audio);
    return id;
  }

  private async sightingsOf(senseId: number): Promise<readonly Sighting[]> {
    const stored = [...this.sightings.values()].filter(
      (sighting) => sighting.senseId === senseId,
    );
    const resolved = await Promise.all(
      stored.map(async (sighting) => ({
        sighting,
        place: await this.resolvePlace(sighting.place),
      })),
    );
    return resolved.flatMap(({ sighting, place }) =>
      place === null
        ? []
        : [
            {
              id: sighting.id,
              place,
              day: sighting.day,
              line: sighting.line,
              contextNote: sighting.contextNote,
            },
          ],
    );
  }

  private async senseOf(stored: StoredSense): Promise<Sense> {
    return {
      id: stored.id,
      partOfSpeech: stored.partOfSpeech,
      definition: stored.definition,
      translation: stored.translation,
      example: stored.example,
      source: stored.source,
      ownNote: stored.ownNote,
      sightings: await this.sightingsOf(stored.id),
    };
  }

  private async wordOf(stored: StoredWord): Promise<Word> {
    const senses = [...this.senses.values()].filter(
      (sense) => sense.wordId === stored.id,
    );
    return {
      id: stored.id,
      term: stored.term,
      phonetic: stored.phonetic,
      audioId: stored.audioId,
      sourceUrl: stored.sourceUrl,
      senses: await Promise.all(senses.map((sense) => this.senseOf(sense))),
    };
  }
}

export interface FakeLearningStore {
  readonly covers: FakeCoverRepository;
  readonly series: FakeSeriesRepository;
  readonly books: FakeBookRepository;
  readonly videos: FakeVideoRepository;
  readonly vocabulary: FakeVocabularyRepository;
}

export function createFakeLearningStore(): FakeLearningStore {
  const covers = new FakeCoverRepository();
  const series = new FakeSeriesRepository(covers);
  const books = new FakeBookRepository(covers);
  const videos = new FakeVideoRepository();
  return {
    covers,
    series,
    books,
    videos,
    vocabulary: new FakeVocabularyRepository(series, books, videos),
  };
}

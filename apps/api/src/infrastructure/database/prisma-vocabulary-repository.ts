import type {
  NewSighting,
  NewWord,
  PlaceReference,
  SenseOfWord,
  SightingOfWord,
  VocabularyRepository,
  VocabularyScope,
  WordAudio,
} from "../../application/learning/vocabulary-repository.js";
import type {
  Sense,
  SenseDetails,
  Sighting,
  SightingEdit,
  SightingPlace,
  Word,
} from "../../domain/learning/vocabulary.js";
import { fromDateColumn, toDateColumn } from "./calendar-date-column.js";
import type { Prisma, PrismaClient } from "./generated/prisma/client.js";

const WITH_PLACE = {
  episode: { include: { series: { select: { id: true, name: true } } } },
  book: { select: { id: true, title: true } },
  video: { select: { id: true, title: true, channel: true } },
} as const;

const WITH_SIGHTINGS = {
  sightings: { include: WITH_PLACE, orderBy: { id: "asc" } },
} as const;

const WITH_SENSES = {
  senses: { include: WITH_SIGHTINGS, orderBy: { id: "asc" } },
} as const;

type WordRow = Prisma.LearningWordGetPayload<{ include: typeof WITH_SENSES }>;
type SenseRow = WordRow["senses"][number];
type SightingRow = SenseRow["sightings"][number];
type EpisodeRow = NonNullable<SightingRow["episode"]>;
type BookRow = NonNullable<SightingRow["book"]>;
type VideoRow = NonNullable<SightingRow["video"]>;

function episodePlace(episode: EpisodeRow): SightingPlace {
  return {
    kind: "episode",
    seriesId: episode.series.id,
    seriesName: episode.series.name,
    episodeId: episode.id,
    season: episode.season,
    number: episode.number,
    title: episode.title,
  };
}

function bookPlace(book: BookRow, page: number | null): SightingPlace {
  return { kind: "book", bookId: book.id, title: book.title, page };
}

function videoPlace(video: VideoRow): SightingPlace {
  return {
    kind: "video",
    videoId: video.id,
    title: video.title,
    channel: video.channel,
  };
}

function placeOf(row: SightingRow): SightingPlace | null {
  if (row.episode !== null) {
    return episodePlace(row.episode);
  }
  if (row.video !== null) {
    return videoPlace(row.video);
  }
  return row.book === null ? null : bookPlace(row.book, row.page);
}

function toSightings(rows: readonly SightingRow[]): readonly Sighting[] {
  return rows.flatMap((row) => {
    const place = placeOf(row);
    return place === null
      ? []
      : [
          {
            id: row.id,
            place,
            day: fromDateColumn(row.logDay),
            line: row.line,
            contextNote: row.contextNote,
          },
        ];
  });
}

function toSense(row: SenseRow): Sense {
  return {
    id: row.id,
    partOfSpeech: row.partOfSpeech,
    definition: row.definition,
    translation: row.translation,
    example: row.example,
    source: row.source,
    ownNote: row.ownNote,
    sightings: toSightings(row.sightings),
  };
}

function toWord(row: WordRow): Word {
  return {
    id: row.id,
    term: row.term,
    phonetic: row.phonetic,
    audioId: row.audioId,
    sourceUrl: row.sourceUrl,
    senses: row.senses.map(toSense),
  };
}

function senseColumns(sense: SenseDetails) {
  return {
    partOfSpeech: sense.partOfSpeech,
    definition: sense.definition,
    translation: sense.translation,
    example: sense.example,
    source: sense.source,
    ownNote: sense.ownNote,
  };
}

function sightingColumns(sighting: NewSighting) {
  const { place } = sighting;
  return {
    episodeId: place.kind === "episode" ? place.episodeId : null,
    bookId: place.kind === "book" ? place.bookId : null,
    videoId: place.kind === "video" ? place.videoId : null,
    page: place.kind === "book" ? place.page : null,
    logDay: toDateColumn(sighting.day),
    line: sighting.line,
    contextNote: sighting.contextNote,
  };
}

function sightingsWithin(
  scope: VocabularyScope,
): Prisma.LearningSightingWhereInput {
  return {
    ...(scope.seriesId === undefined
      ? {}
      : { episode: { seriesId: scope.seriesId } }),
    ...(scope.bookId === undefined ? {} : { bookId: scope.bookId }),
    ...(scope.videoId === undefined ? {} : { videoId: scope.videoId }),
    ...(scope.episodeIds === undefined
      ? {}
      : { episodeId: { in: [...scope.episodeIds] } }),
  };
}

export class PrismaVocabularyRepository implements VocabularyRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async list(scope?: VocabularyScope): Promise<readonly Word[]> {
    const rows = await this.prisma.learningWord.findMany({
      ...(scope === undefined
        ? {}
        : {
            where: {
              senses: { some: { sightings: { some: sightingsWithin(scope) } } },
            },
          }),
      orderBy: { id: "asc" },
      include: WITH_SENSES,
    });
    return rows.map(toWord);
  }

  async find(id: number): Promise<Word | null> {
    const row = await this.prisma.learningWord.findUnique({
      where: { id },
      include: WITH_SENSES,
    });
    return row === null ? null : toWord(row);
  }

  async findByNormalizedTerm(normalizedTerm: string): Promise<Word | null> {
    const row = await this.prisma.learningWord.findUnique({
      where: { normalizedTerm },
      include: WITH_SENSES,
    });
    return row === null ? null : toWord(row);
  }

  async findSense(senseId: number): Promise<SenseOfWord | null> {
    const row = await this.prisma.learningSense.findUnique({
      where: { id: senseId },
      include: WITH_SIGHTINGS,
    });
    return row === null ? null : { wordId: row.wordId, sense: toSense(row) };
  }

  async findSighting(sightingId: number): Promise<SightingOfWord | null> {
    const row = await this.prisma.learningSighting.findUnique({
      where: { id: sightingId },
      include: { ...WITH_PLACE, sense: { select: { wordId: true } } },
    });
    const [sighting] = row === null ? [] : toSightings([row]);
    return row === null || sighting === undefined
      ? null
      : { wordId: row.sense.wordId, sighting };
  }

  async resolvePlace(place: PlaceReference): Promise<SightingPlace | null> {
    if (place.kind === "episode") {
      const episode = await this.prisma.learningEpisode.findUnique({
        where: { id: place.episodeId },
        include: WITH_PLACE.episode.include,
      });
      return episode === null ? null : episodePlace(episode);
    }
    if (place.kind === "video") {
      const video = await this.prisma.learningVideo.findUnique({
        where: { id: place.videoId },
        select: WITH_PLACE.video.select,
      });
      return video === null ? null : videoPlace(video);
    }
    const book = await this.prisma.learningBook.findUnique({
      where: { id: place.bookId },
      select: WITH_PLACE.book.select,
    });
    return book === null ? null : bookPlace(book, place.page);
  }

  async add(word: NewWord): Promise<Word> {
    const row = await this.prisma.$transaction(async (transaction) => {
      const audio =
        word.audio === null
          ? null
          : await transaction.learningWordAudio.create({
              data: {
                mediaType: word.audio.mediaType,
                content: new Uint8Array(word.audio.content),
              },
            });
      return transaction.learningWord.create({
        data: {
          term: word.term,
          normalizedTerm: word.normalizedTerm,
          phonetic: word.phonetic,
          sourceUrl: word.sourceUrl,
          audioId: audio?.id ?? null,
          senses: {
            create: [
              {
                ...senseColumns(word.sense),
                sightings: { create: [sightingColumns(word.sighting)] },
              },
            ],
          },
        },
        include: WITH_SENSES,
      });
    });
    return toWord(row);
  }

  async addSense(
    wordId: number,
    sense: SenseDetails,
    sighting: NewSighting,
  ): Promise<boolean> {
    const word = await this.prisma.learningWord.findUnique({
      where: { id: wordId },
      select: { id: true },
    });
    if (word === null) {
      return false;
    }
    await this.prisma.learningSense.create({
      data: {
        wordId,
        ...senseColumns(sense),
        sightings: { create: [sightingColumns(sighting)] },
      },
    });
    return true;
  }

  async updateSense(senseId: number, sense: SenseDetails): Promise<boolean> {
    const updated = await this.prisma.learningSense.updateMany({
      where: { id: senseId },
      data: senseColumns(sense),
    });
    return updated.count > 0;
  }

  async addSighting(senseId: number, sighting: NewSighting): Promise<boolean> {
    const sense = await this.prisma.learningSense.findUnique({
      where: { id: senseId },
      select: { id: true },
    });
    if (sense === null) {
      return false;
    }
    await this.prisma.learningSighting.create({
      data: { senseId, ...sightingColumns(sighting) },
    });
    return true;
  }

  async updateSighting(
    sightingId: number,
    edit: SightingEdit,
  ): Promise<boolean> {
    const updated = await this.prisma.learningSighting.updateMany({
      where: { id: sightingId },
      data: {
        logDay: toDateColumn(edit.day),
        line: edit.line,
        contextNote: edit.contextNote,
        page: edit.page,
      },
    });
    return updated.count > 0;
  }

  async removeSighting(sightingId: number): Promise<boolean> {
    const removed = await this.prisma.learningSighting.deleteMany({
      where: { id: sightingId },
    });
    return removed.count > 0;
  }

  async removeSense(senseId: number): Promise<boolean> {
    const removed = await this.prisma.learningSense.deleteMany({
      where: { id: senseId },
    });
    return removed.count > 0;
  }

  async remove(wordId: number): Promise<boolean> {
    return this.prisma.$transaction(async (transaction) => {
      const word = await transaction.learningWord.findUnique({
        where: { id: wordId },
        select: { audioId: true },
      });
      if (word === null) {
        return false;
      }
      await transaction.learningWord.delete({ where: { id: wordId } });
      if (word.audioId !== null) {
        await transaction.learningWordAudio.delete({
          where: { id: word.audioId },
        });
      }
      return true;
    });
  }

  async removeAll(): Promise<void> {
    await this.prisma.$transaction(async (transaction) => {
      await transaction.learningWord.deleteMany();
      await transaction.learningWordAudio.deleteMany();
    });
  }

  async findAudio(audioId: number): Promise<WordAudio | null> {
    const row = await this.prisma.learningWordAudio.findUnique({
      where: { id: audioId },
    });
    return row === null
      ? null
      : { mediaType: row.mediaType, content: row.content };
  }
}

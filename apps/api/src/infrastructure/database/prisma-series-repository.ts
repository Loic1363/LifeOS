import type {
  CatalogSnapshot,
  NewSeries,
  SeriesDescription,
  SeriesRecord,
  SeriesRepository,
  ViewingOfSeries,
} from "../../application/learning/series-repository.js";
import type { CatalogEpisode } from "../../application/learning/catalogs.js";
import type { CoverImage } from "../../application/learning/cover-image.js";
import type { CalendarDate } from "../../domain/calendar/calendar-date.js";
import type { LearningStatus } from "../../domain/learning/learning-values.js";
import type {
  Viewing,
  ViewingDetails,
} from "../../domain/learning/viewings.js";
import { fromDateColumn, toDateColumn } from "./calendar-date-column.js";
import type { Prisma, PrismaClient } from "./generated/prisma/client.js";

const WITH_EPISODES_AND_VIEWINGS = {
  episodes: { include: { viewings: true } },
} as const;

type SeriesRow = Prisma.LearningSeriesGetPayload<{
  include: typeof WITH_EPISODES_AND_VIEWINGS;
}>;

type ViewingRow = SeriesRow["episodes"][number]["viewings"][number];

function optionalDate(value: Date | null): CalendarDate | null {
  return value === null ? null : fromDateColumn(value);
}

function optionalDateColumn(date: CalendarDate | null): Date | null {
  return date === null ? null : toDateColumn(date);
}

function toViewing(row: ViewingRow): Viewing {
  return {
    id: row.id,
    episodeId: row.episodeId,
    day: fromDateColumn(row.logDay),
    audioLanguage: row.audioLanguage,
    subtitles: row.subtitles,
  };
}

function toRecord(row: SeriesRow): SeriesRecord {
  return {
    id: row.id,
    tvmazeId: row.tvmazeId,
    name: row.name,
    premiered: optionalDate(row.premiered),
    ended: optionalDate(row.ended),
    network: row.network,
    tvmazeUrl: row.tvmazeUrl,
    status: row.status,
    coverId: row.coverId,
    refreshedAt: row.refreshedAt,
    episodes: row.episodes.map((episode) => ({
      id: episode.id,
      season: episode.season,
      number: episode.number,
      title: episode.title,
      airDate: optionalDate(episode.airDate),
    })),
    viewings: row.episodes.flatMap((episode) =>
      episode.viewings.map(toViewing),
    ),
  };
}

function descriptionColumns(description: SeriesDescription) {
  return {
    name: description.name,
    premiered: optionalDateColumn(description.premiered),
    ended: optionalDateColumn(description.ended),
    network: description.network,
    tvmazeUrl: description.tvmazeUrl,
  };
}

function episodeColumns(episode: CatalogEpisode) {
  return {
    season: episode.season,
    number: episode.number,
    title: episode.title,
    airDate: optionalDateColumn(episode.airDate),
  };
}

function viewingColumns(details: ViewingDetails) {
  return {
    episodeId: details.episodeId,
    logDay: toDateColumn(details.day),
    audioLanguage: details.audioLanguage,
    subtitles: details.subtitles,
  };
}

function coverColumns(cover: CoverImage) {
  return { mediaType: cover.mediaType, content: new Uint8Array(cover.content) };
}

export class PrismaSeriesRepository implements SeriesRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async list(): Promise<readonly SeriesRecord[]> {
    const rows = await this.prisma.learningSeries.findMany({
      orderBy: { id: "asc" },
      include: WITH_EPISODES_AND_VIEWINGS,
    });
    return rows.map(toRecord);
  }

  async find(id: number): Promise<SeriesRecord | null> {
    const row = await this.prisma.learningSeries.findUnique({
      where: { id },
      include: WITH_EPISODES_AND_VIEWINGS,
    });
    return row === null ? null : toRecord(row);
  }

  async findByTvmazeId(tvmazeId: number): Promise<SeriesRecord | null> {
    const row = await this.prisma.learningSeries.findUnique({
      where: { tvmazeId },
      include: WITH_EPISODES_AND_VIEWINGS,
    });
    return row === null ? null : toRecord(row);
  }

  async addedTvmazeIds(): Promise<readonly number[]> {
    const rows = await this.prisma.learningSeries.findMany({
      select: { tvmazeId: true },
    });
    return rows.map((row) => row.tvmazeId);
  }

  async add(series: NewSeries): Promise<SeriesRecord> {
    const row = await this.prisma.$transaction(async (transaction) => {
      const cover =
        series.cover === null
          ? null
          : await transaction.learningCover.create({
              data: coverColumns(series.cover),
            });
      return transaction.learningSeries.create({
        data: {
          tvmazeId: series.tvmazeId,
          ...descriptionColumns(series),
          status: series.status,
          coverId: cover?.id ?? null,
          refreshedAt: series.takenAt,
          episodes: {
            create: series.episodes.map((episode) => ({
              tvmazeId: episode.tvmazeId,
              ...episodeColumns(episode),
            })),
          },
        },
        include: WITH_EPISODES_AND_VIEWINGS,
      });
    });
    return toRecord(row);
  }

  async setStatus(id: number, status: LearningStatus): Promise<boolean> {
    const updated = await this.prisma.learningSeries.updateMany({
      where: { id },
      data: { status },
    });
    return updated.count > 0;
  }

  async refresh(id: number, snapshot: CatalogSnapshot): Promise<boolean> {
    return this.prisma.$transaction(async (transaction) => {
      const series = await transaction.learningSeries.findUnique({
        where: { id },
        select: { coverId: true },
      });
      if (series === null) {
        return false;
      }
      for (const episode of snapshot.episodes) {
        await transaction.learningEpisode.upsert({
          where: { tvmazeId: episode.tvmazeId },
          create: {
            seriesId: id,
            tvmazeId: episode.tvmazeId,
            ...episodeColumns(episode),
          },
          update: episodeColumns(episode),
        });
      }
      await transaction.learningEpisode.deleteMany({
        where: {
          seriesId: id,
          tvmazeId: {
            notIn: snapshot.episodes.map((episode) => episode.tvmazeId),
          },
          viewings: { none: {} },
          sightings: { none: {} },
        },
      });
      const cover =
        snapshot.cover === null
          ? null
          : await transaction.learningCover.create({
              data: coverColumns(snapshot.cover),
            });
      await transaction.learningSeries.update({
        where: { id },
        data: {
          ...descriptionColumns(snapshot),
          refreshedAt: snapshot.takenAt,
          ...(cover === null ? {} : { coverId: cover.id }),
        },
      });
      if (cover !== null && series.coverId !== null) {
        await transaction.learningCover.delete({
          where: { id: series.coverId },
        });
      }
      return true;
    });
  }

  async remove(id: number): Promise<boolean> {
    return this.prisma.$transaction(async (transaction) => {
      const series = await transaction.learningSeries.findUnique({
        where: { id },
        select: { coverId: true },
      });
      if (series === null) {
        return false;
      }
      await transaction.learningViewing.deleteMany({
        where: { episode: { seriesId: id } },
      });
      await transaction.learningSighting.deleteMany({
        where: { episode: { seriesId: id } },
      });
      await transaction.learningSeries.delete({ where: { id } });
      if (series.coverId !== null) {
        await transaction.learningCover.delete({
          where: { id: series.coverId },
        });
      }
      return true;
    });
  }

  async removeAll(): Promise<void> {
    await this.prisma.$transaction(async (transaction) => {
      await transaction.learningViewing.deleteMany();
      await transaction.learningSighting.deleteMany({
        where: { episodeId: { not: null } },
      });
      await transaction.learningCover.deleteMany({
        where: { series: { isNot: null } },
      });
      await transaction.learningSeries.deleteMany();
    });
  }

  async findViewing(viewingId: number): Promise<ViewingOfSeries | null> {
    const row = await this.prisma.learningViewing.findUnique({
      where: { id: viewingId },
      include: { episode: { select: { seriesId: true } } },
    });
    return row === null
      ? null
      : { seriesId: row.episode.seriesId, viewing: toViewing(row) };
  }

  async findViewingsBetween(
    from: CalendarDate,
    to: CalendarDate,
  ): Promise<readonly Viewing[]> {
    const rows = await this.prisma.learningViewing.findMany({
      where: { logDay: { gte: toDateColumn(from), lte: toDateColumn(to) } },
      orderBy: [{ logDay: "asc" }, { id: "asc" }],
    });
    return rows.map(toViewing);
  }

  async addViewing(details: ViewingDetails): Promise<Viewing> {
    return toViewing(
      await this.prisma.learningViewing.create({
        data: viewingColumns(details),
      }),
    );
  }

  async updateViewing(
    viewingId: number,
    details: ViewingDetails,
  ): Promise<Viewing | null> {
    const updated = await this.prisma.learningViewing.updateMany({
      where: { id: viewingId },
      data: viewingColumns(details),
    });
    if (updated.count === 0) {
      return null;
    }
    return (await this.findViewing(viewingId))?.viewing ?? null;
  }

  async removeViewing(viewingId: number): Promise<boolean> {
    const removed = await this.prisma.learningViewing.deleteMany({
      where: { id: viewingId },
    });
    return removed.count > 0;
  }
}

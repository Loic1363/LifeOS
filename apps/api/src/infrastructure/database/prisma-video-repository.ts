import type { VideoRepository } from "../../application/learning/video-repository.js";
import type { CalendarDate } from "../../domain/calendar/calendar-date.js";
import type {
  Video,
  VideoDetails,
  VideoEdit,
} from "../../domain/learning/video.js";
import { fromDateColumn, toDateColumn } from "./calendar-date-column.js";
import type { Prisma, PrismaClient } from "./generated/prisma/client.js";

type VideoRow = Prisma.LearningVideoGetPayload<object>;

const NEWEST_FIRST = [{ logDay: "desc" }, { id: "desc" }] as const;

function toVideo(row: VideoRow): Video {
  return {
    id: row.id,
    youtubeId: row.youtubeId,
    title: row.title,
    channel: row.channel,
    channelId: row.channelId,
    durationSeconds: row.durationSeconds,
    thumbnailUrl: row.thumbnailUrl,
    day: fromDateColumn(row.logDay),
  };
}

export class PrismaVideoRepository implements VideoRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async list(): Promise<readonly Video[]> {
    const rows = await this.prisma.learningVideo.findMany({
      orderBy: [...NEWEST_FIRST],
    });
    return rows.map(toVideo);
  }

  async find(id: number): Promise<Video | null> {
    const row = await this.prisma.learningVideo.findUnique({ where: { id } });
    return row === null ? null : toVideo(row);
  }

  async findByYoutubeId(youtubeId: string): Promise<readonly Video[]> {
    const rows = await this.prisma.learningVideo.findMany({
      where: { youtubeId },
      orderBy: [...NEWEST_FIRST],
    });
    return rows.map(toVideo);
  }

  async findBetween(
    from: CalendarDate,
    to: CalendarDate,
  ): Promise<readonly Video[]> {
    const rows = await this.prisma.learningVideo.findMany({
      where: { logDay: { gte: toDateColumn(from), lte: toDateColumn(to) } },
      orderBy: [{ logDay: "asc" }, { id: "asc" }],
    });
    return rows.map(toVideo);
  }

  async add(details: VideoDetails): Promise<Video> {
    return toVideo(
      await this.prisma.learningVideo.create({
        data: {
          youtubeId: details.youtubeId,
          title: details.title,
          channel: details.channel,
          channelId: details.channelId,
          durationSeconds: details.durationSeconds,
          thumbnailUrl: details.thumbnailUrl,
          logDay: toDateColumn(details.day),
        },
      }),
    );
  }

  async update(id: number, edit: VideoEdit): Promise<Video | null> {
    const updated = await this.prisma.learningVideo.updateMany({
      where: { id },
      data: {
        logDay: toDateColumn(edit.day),
        durationSeconds: edit.durationSeconds,
      },
    });
    return updated.count === 0 ? null : this.find(id);
  }

  async remove(id: number): Promise<boolean> {
    const removed = await this.prisma.learningVideo.deleteMany({
      where: { id },
    });
    return removed.count > 0;
  }

  async removeAll(): Promise<void> {
    await this.prisma.learningVideo.deleteMany();
  }
}

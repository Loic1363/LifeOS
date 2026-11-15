import type {
  BookDescription,
  BookRecord,
  BookRepository,
  BookState,
  NewBook,
} from "../../application/learning/book-repository.js";
import type { CoverImage } from "../../application/learning/cover-image.js";
import type { CalendarDate } from "../../domain/calendar/calendar-date.js";
import type { ReadingMark } from "../../domain/learning/reading-progress.js";
import { fromDateColumn, toDateColumn } from "./calendar-date-column.js";
import type { Prisma, PrismaClient } from "./generated/prisma/client.js";

const WITH_PROGRESS = {
  progress: { orderBy: { logDay: "asc" } },
} as const;

type BookRow = Prisma.LearningBookGetPayload<{ include: typeof WITH_PROGRESS }>;

function toRecord(row: BookRow): BookRecord {
  return {
    id: row.id,
    openLibraryWorkKey: row.openLibraryWorkKey,
    openLibraryEditionKey: row.openLibraryEditionKey,
    title: row.title,
    authors: row.authors,
    language: row.language,
    pageCount: row.pageCount,
    status: row.status,
    finishedOn: row.finishedOn === null ? null : fromDateColumn(row.finishedOn),
    coverId: row.coverId,
    marks: row.progress.map((mark) => ({
      day: fromDateColumn(mark.logDay),
      page: mark.page,
    })),
  };
}

function descriptionColumns(description: BookDescription) {
  return {
    title: description.title,
    authors: [...description.authors],
    language: description.language,
    pageCount: description.pageCount,
  };
}

function stateColumns(state: BookState) {
  return {
    status: state.status,
    finishedOn:
      state.finishedOn === null ? null : toDateColumn(state.finishedOn),
  };
}

export class PrismaBookRepository implements BookRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async list(): Promise<readonly BookRecord[]> {
    const rows = await this.prisma.learningBook.findMany({
      orderBy: { id: "asc" },
      include: WITH_PROGRESS,
    });
    return rows.map(toRecord);
  }

  async find(id: number): Promise<BookRecord | null> {
    const row = await this.prisma.learningBook.findUnique({
      where: { id },
      include: WITH_PROGRESS,
    });
    return row === null ? null : toRecord(row);
  }

  async addedWorkKeys(): Promise<readonly string[]> {
    const rows = await this.prisma.learningBook.findMany({
      where: { openLibraryWorkKey: { not: null } },
      select: { openLibraryWorkKey: true },
    });
    return rows.flatMap((row) =>
      row.openLibraryWorkKey === null ? [] : [row.openLibraryWorkKey],
    );
  }

  async add(book: NewBook): Promise<BookRecord> {
    const row = await this.prisma.$transaction(async (transaction) => {
      const cover =
        book.cover === null
          ? null
          : await transaction.learningCover.create({
              data: {
                mediaType: book.cover.mediaType,
                content: new Uint8Array(book.cover.content),
              },
            });
      return transaction.learningBook.create({
        data: {
          openLibraryWorkKey: book.openLibraryWorkKey,
          openLibraryEditionKey: book.openLibraryEditionKey,
          ...descriptionColumns(book),
          ...stateColumns(book),
          coverId: cover?.id ?? null,
        },
        include: WITH_PROGRESS,
      });
    });
    return toRecord(row);
  }

  async describe(id: number, description: BookDescription): Promise<boolean> {
    const updated = await this.prisma.learningBook.updateMany({
      where: { id },
      data: descriptionColumns(description),
    });
    return updated.count > 0;
  }

  async setState(id: number, state: BookState): Promise<boolean> {
    const updated = await this.prisma.learningBook.updateMany({
      where: { id },
      data: stateColumns(state),
    });
    return updated.count > 0;
  }

  async setCover(id: number, cover: CoverImage): Promise<boolean> {
    return this.prisma.$transaction(async (transaction) => {
      const book = await transaction.learningBook.findUnique({
        where: { id },
        select: { coverId: true },
      });
      if (book === null) {
        return false;
      }
      const stored = await transaction.learningCover.create({
        data: {
          mediaType: cover.mediaType,
          content: new Uint8Array(cover.content),
        },
      });
      await transaction.learningBook.update({
        where: { id },
        data: { coverId: stored.id },
      });
      if (book.coverId !== null) {
        await transaction.learningCover.delete({ where: { id: book.coverId } });
      }
      return true;
    });
  }

  async saveMark(id: number, mark: ReadingMark): Promise<void> {
    const logDay = toDateColumn(mark.day);
    await this.prisma.learningReadingProgress.upsert({
      where: { bookId_logDay: { bookId: id, logDay } },
      create: { bookId: id, logDay, page: mark.page },
      update: { page: mark.page },
    });
  }

  async removeMark(id: number, day: CalendarDate): Promise<boolean> {
    const removed = await this.prisma.learningReadingProgress.deleteMany({
      where: { bookId: id, logDay: toDateColumn(day) },
    });
    return removed.count > 0;
  }

  async remove(id: number): Promise<boolean> {
    return this.prisma.$transaction(async (transaction) => {
      const book = await transaction.learningBook.findUnique({
        where: { id },
        select: { coverId: true },
      });
      if (book === null) {
        return false;
      }
      await transaction.learningBook.delete({ where: { id } });
      if (book.coverId !== null) {
        await transaction.learningCover.delete({ where: { id: book.coverId } });
      }
      return true;
    });
  }

  async removeAll(): Promise<void> {
    await this.prisma.$transaction(async (transaction) => {
      await transaction.learningCover.deleteMany({
        where: { book: { isNot: null } },
      });
      await transaction.learningBook.deleteMany();
    });
  }
}

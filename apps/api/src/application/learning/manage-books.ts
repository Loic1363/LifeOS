import type { CalendarDate } from "../../domain/calendar/calendar-date.js";
import { bareResultsLast } from "../../domain/learning/book-search.js";
import { validateCoverFile } from "../../domain/learning/cover-file.js";
import type {
  LearningLanguage,
  LearningStatus,
} from "../../domain/learning/learning-values.js";
import {
  pageCountCovering,
  placeMark,
} from "../../domain/learning/reading-progress.js";
import type { Clock } from "../clock.js";
import { InvalidInputError } from "../invalid-input-error.js";
import type {
  BookDescription,
  BookRecord,
  BookRepository,
  BookState,
} from "./book-repository.js";
import {
  type BookCatalog,
  type CatalogBookResult,
  isCatalogUnavailableError,
} from "./catalogs.js";
import type { CoverImage } from "./cover-image.js";
import { logDayOf } from "./log-day.js";

export interface BookSearchResult extends CatalogBookResult {
  readonly added: boolean;
}

export interface CatalogBookRequest extends BookDescription {
  readonly source: "open_library";
  readonly workKey: string;
  readonly editionKey: string | null;
  readonly coverId: number | null;
}

export interface ManualBookRequest extends BookDescription {
  readonly source: "manual";
}

export type NewBookRequest = CatalogBookRequest | ManualBookRequest;

export interface BookChange extends BookDescription {
  readonly status: LearningStatus;
  readonly day?: string | undefined;
}

export const OTHER_COVERS_TRIED_MAX = 3;

const NOT_STARTED: BookState = { status: "want", finishedOn: null };

function describe(request: BookDescription): BookDescription {
  return {
    title: request.title,
    authors: request.authors,
    language: request.language,
    pageCount: request.pageCount,
  };
}

export class ManageBooks {
  constructor(
    private readonly books: BookRepository,
    private readonly catalog: BookCatalog,
    private readonly clock: Clock,
  ) {}

  async search(
    text: string,
    language: LearningLanguage,
  ): Promise<readonly BookSearchResult[]> {
    const results = await this.catalog.search(text, language);
    const added = new Set(await this.books.addedWorkKeys());
    return bareResultsLast(results).map((result) => ({
      ...result,
      added: added.has(result.workKey),
    }));
  }

  list(): Promise<readonly BookRecord[]> {
    return this.books.list();
  }

  find(id: number): Promise<BookRecord | null> {
    return this.books.find(id);
  }

  async add(request: NewBookRequest): Promise<BookRecord> {
    if (request.source === "manual") {
      return this.books.add({
        ...describe(request),
        ...NOT_STARTED,
        openLibraryWorkKey: null,
        openLibraryEditionKey: null,
        cover: null,
      });
    }
    return this.books.add({
      ...describe(request),
      ...NOT_STARTED,
      pageCount: (await this.pageCountOfEdition(request)) ?? request.pageCount,
      openLibraryWorkKey: request.workKey,
      openLibraryEditionKey: request.editionKey,
      cover: await this.coverOf(request),
    });
  }

  async update(id: number, change: BookChange): Promise<BookRecord | null> {
    const book = await this.books.find(id);
    if (book === null) {
      return null;
    }
    const pageCount = pageCountCovering(book.marks, change.pageCount);
    if (!pageCount.ok) {
      throw new InvalidInputError(pageCount.issues);
    }
    const finishedOn = this.finishDayOf(book, change);
    if (
      finishedOn !== null &&
      book.status !== "finished" &&
      change.pageCount !== null
    ) {
      const lastPage = placeMark(
        book.marks,
        { day: finishedOn, page: change.pageCount },
        change.pageCount,
      );
      if (!lastPage.ok) {
        throw new InvalidInputError(lastPage.issues);
      }
      await this.books.saveMark(id, {
        day: finishedOn,
        page: change.pageCount,
      });
    }
    await this.books.describe(id, describe(change));
    await this.books.setState(id, { status: change.status, finishedOn });
    return this.books.find(id);
  }

  async changeCover(id: number, file: Uint8Array): Promise<BookRecord | null> {
    const cover = validateCoverFile(file);
    if (!cover.ok) {
      throw new InvalidInputError(cover.issues);
    }
    return (await this.books.setCover(id, cover.value))
      ? this.books.find(id)
      : null;
  }

  remove(id: number): Promise<boolean> {
    return this.books.remove(id);
  }

  private finishDayOf(
    book: BookRecord,
    change: BookChange,
  ): CalendarDate | null {
    if (change.status !== "finished") {
      return null;
    }
    return book.status === "finished" && book.finishedOn !== null
      ? book.finishedOn
      : logDayOf(change.day, this.clock);
  }

  private async coverOf(
    request: CatalogBookRequest,
  ): Promise<CoverImage | null> {
    const chosen =
      request.coverId === null
        ? null
        : await this.catalog.cover(request.coverId);
    if (chosen !== null) {
      return chosen;
    }
    const others = (await this.coverIdsOfWork(request.workKey))
      .filter((coverId) => coverId !== request.coverId)
      .slice(0, OTHER_COVERS_TRIED_MAX);
    for (const coverId of others) {
      const cover = await this.catalog.cover(coverId);
      if (cover !== null) {
        return cover;
      }
    }
    return null;
  }

  private async coverIdsOfWork(workKey: string): Promise<readonly number[]> {
    try {
      return await this.catalog.editionCoverIds(workKey);
    } catch (error) {
      if (isCatalogUnavailableError(error)) {
        return [];
      }
      throw error;
    }
  }

  private async pageCountOfEdition(
    request: CatalogBookRequest,
  ): Promise<number | null> {
    if (request.editionKey === null) {
      return null;
    }
    try {
      return await this.catalog.editionPageCount(request.editionKey);
    } catch (error) {
      if (isCatalogUnavailableError(error)) {
        return null;
      }
      throw error;
    }
  }
}

import { statusOnceStarted } from "../../domain/learning/learning-values.js";
import {
  placeMark,
  reachesLastPage,
} from "../../domain/learning/reading-progress.js";
import type { Clock } from "../clock.js";
import { requirePastOrPresentDate } from "../day-log/day-date.js";
import { InvalidInputError } from "../invalid-input-error.js";
import type {
  BookRecord,
  BookRepository,
  BookState,
} from "./book-repository.js";

export class ManageReadingProgress {
  constructor(
    private readonly books: BookRepository,
    private readonly clock: Clock,
  ) {}

  async enter(
    bookId: number,
    dayText: string,
    page: number,
  ): Promise<BookRecord | null> {
    const book = await this.books.find(bookId);
    if (book === null) {
      return null;
    }
    const mark = { day: requirePastOrPresentDate(dayText, this.clock), page };
    const placed = placeMark(book.marks, mark, book.pageCount);
    if (!placed.ok) {
      throw new InvalidInputError(placed.issues);
    }
    await this.books.saveMark(bookId, mark);
    const state = this.stateAfter(book, mark.day, page);
    if (state.status !== book.status) {
      await this.books.setState(bookId, state);
    }
    return this.books.find(bookId);
  }

  async remove(bookId: number, dayText: string): Promise<BookRecord | null> {
    const day = requirePastOrPresentDate(dayText, this.clock);
    return (await this.books.removeMark(bookId, day))
      ? this.books.find(bookId)
      : null;
  }

  private stateAfter(
    book: BookRecord,
    day: BookState["finishedOn"],
    page: number,
  ): BookState {
    if (book.status !== "finished" && reachesLastPage(page, book.pageCount)) {
      return { status: "finished", finishedOn: day };
    }
    return {
      status: statusOnceStarted(book.status),
      finishedOn: book.finishedOn,
    };
  }
}

import type { CalendarDate } from "../../domain/calendar/calendar-date.js";
import type {
  LearningLanguage,
  LearningStatus,
} from "../../domain/learning/learning-values.js";
import type { ReadingMark } from "../../domain/learning/reading-progress.js";
import type { CoverImage } from "./cover-image.js";

export interface BookDescription {
  readonly title: string;
  readonly authors: readonly string[];
  readonly language: LearningLanguage;
  readonly pageCount: number | null;
}

export interface BookState {
  readonly status: LearningStatus;
  readonly finishedOn: CalendarDate | null;
}

export interface NewBook extends BookDescription, BookState {
  readonly openLibraryWorkKey: string | null;
  readonly openLibraryEditionKey: string | null;
  readonly cover: CoverImage | null;
}

export interface BookRecord extends BookDescription, BookState {
  readonly id: number;
  readonly openLibraryWorkKey: string | null;
  readonly openLibraryEditionKey: string | null;
  readonly coverId: number | null;
  readonly marks: readonly ReadingMark[];
}

export interface BookRepository {
  list(): Promise<readonly BookRecord[]>;
  find(id: number): Promise<BookRecord | null>;
  addedWorkKeys(): Promise<readonly string[]>;
  add(book: NewBook): Promise<BookRecord>;
  describe(id: number, description: BookDescription): Promise<boolean>;
  setState(id: number, state: BookState): Promise<boolean>;
  setCover(id: number, cover: CoverImage): Promise<boolean>;
  saveMark(id: number, mark: ReadingMark): Promise<void>;
  removeMark(id: number, day: CalendarDate): Promise<boolean>;
  remove(id: number): Promise<boolean>;
  removeAll(): Promise<void>;
}

export const BOOK_REPOSITORY = Symbol("BookRepository");

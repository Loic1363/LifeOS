import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Post,
  Put,
  Query,
} from "@nestjs/common";
import type {
  AddBookInput,
  BookDetail,
  BookListResponse,
  BookSearchQuery,
  BookSearchResponse,
  BookUpdateInput,
  BookVocabulary,
  ReadingProgressInput,
  ReadingProgressPath,
  RecordIdPath,
} from "@lifeos/contracts";
import type { BookRecord } from "../../application/learning/book-repository.js";
import { ManageBooks } from "../../application/learning/manage-books.js";
import { ManageReadingProgress } from "../../application/learning/manage-reading-progress.js";
import { ManageVocabulary } from "../../application/learning/manage-vocabulary.js";
import {
  addBookInputPipe,
  bookSearchQueryPipe,
  bookUpdateInputPipe,
  readingProgressInputPipe,
  readingProgressPathPipe,
  recordIdPathPipe,
} from "../validation/contract-pipes.js";
import { found, removed } from "./found.js";
import {
  toBookDetail,
  toBookListResponse,
  toBookSearchResponse,
} from "./learning-response.js";
import { toBookVocabulary } from "./place-vocabulary-response.js";

@Controller("learning")
export class BooksController {
  constructor(
    @Inject(ManageBooks) private readonly books: ManageBooks,
    @Inject(ManageReadingProgress)
    private readonly progress: ManageReadingProgress,
    @Inject(ManageVocabulary) private readonly vocabulary: ManageVocabulary,
  ) {}

  private async detail(book: BookRecord): Promise<BookDetail> {
    return toBookDetail(book, await this.vocabulary.metInBook(book.id));
  }

  @Get("books/search")
  async search(
    @Query(bookSearchQueryPipe) query: BookSearchQuery,
  ): Promise<BookSearchResponse> {
    return toBookSearchResponse(
      await this.books.search(query.q, query.language),
    );
  }

  @Get("books")
  async list(): Promise<BookListResponse> {
    return toBookListResponse(await this.books.list());
  }

  @Post("books")
  async add(@Body(addBookInputPipe) input: AddBookInput): Promise<BookDetail> {
    return this.detail(await this.books.add(input));
  }

  @Get("books/:id")
  async get(@Param(recordIdPathPipe) path: RecordIdPath): Promise<BookDetail> {
    return this.detail(found(await this.books.find(Number(path.id))));
  }

  @Get("books/:id/vocabulary")
  async vocabularyOf(
    @Param(recordIdPathPipe) path: RecordIdPath,
  ): Promise<BookVocabulary> {
    const book = found(await this.books.find(Number(path.id)));
    return toBookVocabulary(book, await this.vocabulary.metInBook(book.id));
  }

  @Put("books/:id")
  async update(
    @Param(recordIdPathPipe) path: RecordIdPath,
    @Body(bookUpdateInputPipe) input: BookUpdateInput,
  ): Promise<BookDetail> {
    return this.detail(found(await this.books.update(Number(path.id), input)));
  }

  @Delete("books/:id")
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param(recordIdPathPipe) path: RecordIdPath): Promise<void> {
    removed(await this.books.remove(Number(path.id)));
  }

  @Put("books/:id/cover")
  async changeCover(
    @Param(recordIdPathPipe) path: RecordIdPath,
    @Body() body: unknown,
  ): Promise<BookDetail> {
    return this.detail(
      found(
        await this.books.changeCover(
          Number(path.id),
          Buffer.isBuffer(body) ? new Uint8Array(body) : new Uint8Array(0),
        ),
      ),
    );
  }

  @Put("books/:id/progress/:date")
  async enterProgress(
    @Param(readingProgressPathPipe) path: ReadingProgressPath,
    @Body(readingProgressInputPipe) input: ReadingProgressInput,
  ): Promise<BookDetail> {
    return this.detail(
      found(await this.progress.enter(Number(path.id), path.date, input.page)),
    );
  }

  @Delete("books/:id/progress/:date")
  async removeProgress(
    @Param(readingProgressPathPipe) path: ReadingProgressPath,
  ): Promise<BookDetail> {
    return this.detail(
      found(await this.progress.remove(Number(path.id), path.date)),
    );
  }
}

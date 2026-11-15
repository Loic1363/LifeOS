import {
  bookDetailSchema,
  bookListResponseSchema,
  bookSearchResponseSchema,
  bookVocabularySchema,
  learningDayResponseSchema,
  seriesDetailSchema,
  seriesListResponseSchema,
  seriesSearchResponseSchema,
  seriesVocabularySchema,
  type AddBookInput,
  type BookDetail,
  type BookListResponse,
  type BookSearchResponse,
  type BookUpdateInput,
  type BookVocabulary,
  type CalendarDateText,
  type LearningDayResponse,
  type LearningLanguage,
  type LearningStatus,
  type NextViewingInput,
  type SeriesDetail,
  type SeriesListResponse,
  type SeriesSearchResponse,
  type SeriesVocabulary,
  type ViewingInput,
  type ViewingUpdateInput,
} from "@lifeos/contracts";
import {
  DELETE_REQUEST,
  jsonBody,
  requestJson,
  requestNothing,
} from "../http/request";

const SERIES = "/learning/series";
const BOOKS = "/learning/books";
const VIEWINGS = "/learning/viewings";

export function searchSeries(text: string): Promise<SeriesSearchResponse> {
  const query = new URLSearchParams({ q: text });
  return requestJson(
    seriesSearchResponseSchema,
    `${SERIES}/search?${query.toString()}`,
  );
}

export function fetchSeriesList(): Promise<SeriesListResponse> {
  return requestJson(seriesListResponseSchema, SERIES);
}

export function fetchSeries(id: number): Promise<SeriesDetail> {
  return requestJson(seriesDetailSchema, `${SERIES}/${String(id)}`);
}

export function fetchSeriesVocabulary(id: number): Promise<SeriesVocabulary> {
  return requestJson(
    seriesVocabularySchema,
    `${SERIES}/${String(id)}/vocabulary`,
  );
}

export function postSeries(tvmazeId: number): Promise<SeriesDetail> {
  return requestJson(
    seriesDetailSchema,
    SERIES,
    jsonBody("POST", { tvmazeId }),
  );
}

export function putSeriesStatus(
  id: number,
  status: LearningStatus,
): Promise<SeriesDetail> {
  return requestJson(
    seriesDetailSchema,
    `${SERIES}/${String(id)}`,
    jsonBody("PUT", { status }),
  );
}

export function postSeriesRefresh(id: number): Promise<SeriesDetail> {
  return requestJson(
    seriesDetailSchema,
    `${SERIES}/${String(id)}/refresh`,
    jsonBody("POST", {}),
  );
}

export function deleteSeries(id: number): Promise<void> {
  return requestNothing(`${SERIES}/${String(id)}`, DELETE_REQUEST);
}

export function postNextViewing(
  seriesId: number,
  input: NextViewingInput,
): Promise<SeriesDetail> {
  return requestJson(
    seriesDetailSchema,
    `${SERIES}/${String(seriesId)}/viewings/next`,
    jsonBody("POST", input),
  );
}

export function postViewing(
  seriesId: number,
  input: ViewingInput,
): Promise<SeriesDetail> {
  return requestJson(
    seriesDetailSchema,
    `${SERIES}/${String(seriesId)}/viewings`,
    jsonBody("POST", input),
  );
}

export function putViewing(
  viewingId: number,
  input: ViewingUpdateInput,
): Promise<SeriesDetail> {
  return requestJson(
    seriesDetailSchema,
    `${VIEWINGS}/${String(viewingId)}`,
    jsonBody("PUT", input),
  );
}

export function deleteViewing(viewingId: number): Promise<void> {
  return requestNothing(`${VIEWINGS}/${String(viewingId)}`, DELETE_REQUEST);
}

export function searchBooks(
  text: string,
  language: LearningLanguage,
): Promise<BookSearchResponse> {
  const query = new URLSearchParams({ q: text, language });
  return requestJson(
    bookSearchResponseSchema,
    `${BOOKS}/search?${query.toString()}`,
  );
}

export function fetchBookList(): Promise<BookListResponse> {
  return requestJson(bookListResponseSchema, BOOKS);
}

export function fetchBook(id: number): Promise<BookDetail> {
  return requestJson(bookDetailSchema, `${BOOKS}/${String(id)}`);
}

export function fetchBookVocabulary(id: number): Promise<BookVocabulary> {
  return requestJson(bookVocabularySchema, `${BOOKS}/${String(id)}/vocabulary`);
}

export function postBook(input: AddBookInput): Promise<BookDetail> {
  return requestJson(bookDetailSchema, BOOKS, jsonBody("POST", input));
}

export function putBook(
  id: number,
  input: BookUpdateInput,
): Promise<BookDetail> {
  return requestJson(
    bookDetailSchema,
    `${BOOKS}/${String(id)}`,
    jsonBody("PUT", input),
  );
}

export function putBookCover(id: number, image: Blob): Promise<BookDetail> {
  return requestJson(bookDetailSchema, `${BOOKS}/${String(id)}/cover`, {
    method: "PUT",
    headers: { "Content-Type": image.type },
    body: image,
  });
}

export function deleteBook(id: number): Promise<void> {
  return requestNothing(`${BOOKS}/${String(id)}`, DELETE_REQUEST);
}

export function putReadingProgress(
  bookId: number,
  day: CalendarDateText,
  page: number,
): Promise<BookDetail> {
  return requestJson(
    bookDetailSchema,
    `${BOOKS}/${String(bookId)}/progress/${day}`,
    jsonBody("PUT", { page }),
  );
}

export function deleteReadingProgress(
  bookId: number,
  day: CalendarDateText,
): Promise<BookDetail> {
  return requestJson(
    bookDetailSchema,
    `${BOOKS}/${String(bookId)}/progress/${day}`,
    DELETE_REQUEST,
  );
}

export function fetchLearningDay(
  date: CalendarDateText,
): Promise<LearningDayResponse> {
  return requestJson(learningDayResponseSchema, `/learning/days/${date}`);
}

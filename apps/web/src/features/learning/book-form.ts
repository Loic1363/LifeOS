import {
  BOOK_AUTHORS_MAX,
  BOOK_PAGE_COUNT_MAX,
  type BookDetail,
  type BookUpdateInput,
  type LearningLanguage,
} from "@lifeos/contracts";

export interface BookForm {
  readonly title: string;
  readonly authors: string;
  readonly language: LearningLanguage;
  readonly pageCount: string;
}

export const EMPTY_BOOK_FORM: BookForm = {
  title: "",
  authors: "",
  language: "french",
  pageCount: "",
};

const PAGE_TEXT = /^\d{0,5}$/;
const AUTHOR_SEPARATOR = ",";

export function isPageText(text: string): boolean {
  return PAGE_TEXT.test(text);
}

export function pageOf(text: string): number | null {
  const page = Number(text);
  return text !== "" &&
    Number.isInteger(page) &&
    page >= 1 &&
    page <= BOOK_PAGE_COUNT_MAX
    ? page
    : null;
}

export function authorsOf(text: string): readonly string[] {
  return text
    .split(AUTHOR_SEPARATOR)
    .map((author) => author.trim())
    .filter((author) => author !== "")
    .slice(0, BOOK_AUTHORS_MAX);
}

export function formOf(book: BookDetail): BookForm {
  return {
    title: book.title,
    authors: book.authors.join(`${AUTHOR_SEPARATOR} `),
    language: book.language,
    pageCount: book.pageCount === null ? "" : String(book.pageCount),
  };
}

export function bookFormError(form: BookForm): string | null {
  if (form.title.trim() === "") {
    return "A book needs a title.";
  }
  return form.pageCount !== "" && pageOf(form.pageCount) === null
    ? "The page count must be a number of pages."
    : null;
}

export function descriptionOf(form: BookForm) {
  return {
    title: form.title.trim(),
    authors: [...authorsOf(form.authors)],
    language: form.language,
    pageCount: pageOf(form.pageCount),
  };
}

export function changeOf(
  book: BookDetail,
  changes: Partial<BookUpdateInput>,
): BookUpdateInput {
  return {
    title: book.title,
    authors: book.authors,
    language: book.language,
    pageCount: book.pageCount,
    status: book.status,
    ...changes,
  };
}

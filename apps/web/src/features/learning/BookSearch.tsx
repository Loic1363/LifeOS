import type { BookSearchResult, LearningLanguage } from "@lifeos/contracts";
import { useState, type ReactElement } from "react";
import { useBookSearch, useLearningActions } from "../../data";
import { formatPageCount } from "../../style";
import {
  ChipGroup,
  LinkButton,
  SearchCombobox,
  type SearchOption,
} from "../../ui";
import { LANGUAGE_OPTIONS } from "./learning-labels";
import styles from "./learning.module.css";
import { ALREADY_IN_LIBRARY, searchStateOf } from "./SeriesSearch";
import { useDebouncedValue } from "./use-debounced-value";
import { useLearningAction } from "./use-learning-action";

export interface BookSearchProps {
  language: LearningLanguage;
  onLanguageChange: (language: LearningLanguage) => void;
  onAdded: (bookId: number) => void;
  onEnterByHand: () => void;
}

export const BOOK_SEARCH_FAILED = "The book catalog can't be reached.";
export const ENTER_BY_HAND = "Enter a book by hand";

function keyOf(result: BookSearchResult): string {
  return `${result.workKey}:${result.editionKey ?? ""}`;
}

function toOption(result: BookSearchResult): SearchOption {
  const detail = [
    result.authors.join(", "),
    result.firstPublishYear === null ? "" : String(result.firstPublishYear),
  ]
    .filter((part) => part !== "")
    .join(" · ");
  const note = result.added
    ? ALREADY_IN_LIBRARY
    : result.pageCount === null
      ? undefined
      : formatPageCount(result.pageCount);
  return {
    key: keyOf(result),
    title: result.title,
    detail,
    ...(note === undefined ? {} : { note }),
  };
}

export function BookSearch({
  language,
  onLanguageChange,
  onAdded,
  onEnterByHand,
}: BookSearchProps): ReactElement {
  const [text, setText] = useState("");
  const settled = useDebouncedValue(text);
  const search = useBookSearch(settled, language);
  const actions = useLearningActions();
  const adding = useLearningAction();
  const results = search.data?.results ?? [];

  const add = (key: string): void => {
    const result = results.find((candidate) => keyOf(candidate) === key);
    if (result === undefined || adding.pending) {
      return;
    }
    void adding.run(async () => {
      const added = await actions.addBook({
        source: "open_library",
        workKey: result.workKey,
        editionKey: result.editionKey,
        coverId: result.coverId,
        title: result.title,
        authors: result.authors,
        language: result.language ?? language,
        pageCount: result.pageCount,
      });
      setText("");
      onAdded(added.id);
    }, "The book couldn't be added.");
  };

  return (
    <div className={styles["search"]}>
      <div className={styles["searchRow"]}>
        <SearchCombobox
          label="Search a book to add"
          placeholder="Search a book to add"
          value={text}
          state={searchStateOf(text, settled, search)}
          options={results.map(toOption)}
          emptyMessage="No book found with these words."
          failureMessage={BOOK_SEARCH_FAILED}
          footer={
            <>
              <span>Not in the list?</span>
              <LinkButton onClick={onEnterByHand}>{ENTER_BY_HAND}</LinkButton>
            </>
          }
          onChange={(value) => {
            adding.reset();
            setText(value);
          }}
          onSelect={add}
          onRetry={() => {
            void search.refetch();
          }}
        />
        <ChipGroup
          label="Language of the edition"
          options={LANGUAGE_OPTIONS}
          value={language}
          onChange={onLanguageChange}
        />
        <LinkButton onClick={onEnterByHand}>{ENTER_BY_HAND}</LinkButton>
      </div>
      {adding.pending && (
        <p className={styles["searchNote"]} role="status">
          Adding the book with its cover…
        </p>
      )}
      {adding.error !== null && (
        <p className={styles["searchError"]} role="alert">
          {adding.error}
        </p>
      )}
    </div>
  );
}

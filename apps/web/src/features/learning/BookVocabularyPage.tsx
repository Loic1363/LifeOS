import type {
  BookVocabulary,
  BookVocabularyEntry,
  SightingPlace,
} from "@lifeos/contracts";
import { useState, type ReactElement } from "react";
import { useBookVocabulary } from "../../data";
import { areaLabels, SearchField } from "../../ui";
import { LoadFailure } from "../areas/LoadFailure";
import type { WordPlace } from "./add-word";
import { AddWordPanel } from "./AddWordPanel";
import {
  NO_PAGE,
  NO_WORD_NOTED_IN_BOOK,
  bookTotalsLine,
  listedEntries,
  sectionsOf,
} from "./book-vocabulary-view";
import styles from "./place-vocabulary.module.css";
import { useEntryLayout, type EntryLayout } from "./use-entry-layout";
import { VocabularyEntryRow } from "./VocabularyEntryRow";
import {
  NO_ENTRY_MATCHES,
  PAGE_SEARCH,
  isSearching,
  matchLine,
} from "./vocabulary-entry-view";
import { VocabularyPageHeader } from "./VocabularyPageHeader";
import vocabularyStyles from "./vocabulary.module.css";
import { WordPanel } from "./WordPanel";

export interface BookVocabularyPageProps {
  bookId: number;
  wordId: number | null;
  onBack: () => void;
  onOpenWord: (wordId: number | null) => void;
  onOpenPlace: (place: SightingPlace) => void;
}

export const ADD_WORD = "+ Word";
export const WORDS_BY_PAGE = "Words by page";
export const WORDS_WITHOUT_PAGE = "Words without a page";

interface EntriesProps {
  label: string;
  entries: readonly BookVocabularyEntry[];
  layout: EntryLayout;
  onOpenWord: (wordId: number) => void;
}

function Entries({
  label,
  entries,
  layout,
  onOpenWord,
}: EntriesProps): ReactElement {
  return (
    <ul
      className={styles["entries"]}
      data-paged="true"
      data-layout={layout}
      aria-label={label}
    >
      {entries.map((entry) => (
        <VocabularyEntryRow
          key={entry.sightingId}
          entry={entry}
          page={entry.page}
          onOpenWord={onOpenWord}
        />
      ))}
    </ul>
  );
}

interface ContentProps {
  vocabulary: BookVocabulary;
  bookId: number;
  onBack: () => void;
  onAddWord: (place: WordPlace) => void;
  onOpenWord: (wordId: number) => void;
}

function BookVocabularyContent({
  vocabulary,
  bookId,
  onBack,
  onAddWord,
  onOpenWord,
}: ContentProps): ReactElement {
  const layout = useEntryLayout();
  const [text, setText] = useState("");
  const entries = listedEntries(vocabulary, text);
  const { paged, unpaged } = sectionsOf(entries);
  const searching = isSearching(text);

  return (
    <>
      <VocabularyPageHeader
        name={vocabulary.title}
        coverSrc={vocabulary.coverUrl}
        totals={bookTotalsLine(vocabulary.totals)}
        backLabel={areaLabels.learning}
        onBack={onBack}
      >
        <SearchField
          label={PAGE_SEARCH}
          placeholder={PAGE_SEARCH}
          value={text}
          onChange={setText}
        />
        <button
          type="button"
          className={vocabularyStyles["textAction"]}
          aria-label={`Add a word met in ${vocabulary.title}`}
          onClick={() => {
            onAddWord({ kind: "book", bookId, title: vocabulary.title });
          }}
        >
          {ADD_WORD}
        </button>
      </VocabularyPageHeader>
      {searching && (
        <p className={styles["note"]} role="status">
          {entries.length === 0
            ? NO_ENTRY_MATCHES
            : matchLine(entries, vocabulary.totals.words)}
        </p>
      )}
      {!searching && entries.length === 0 && (
        <p className={styles["note"]}>{NO_WORD_NOTED_IN_BOOK}</p>
      )}
      {entries.length > 0 && (
        <div className={styles["bookWords"]}>
          {paged.length > 0 && (
            <Entries
              label={WORDS_BY_PAGE}
              entries={paged}
              layout={layout}
              onOpenWord={onOpenWord}
            />
          )}
          {unpaged.length > 0 && (
            <section className={styles["section"]} aria-label={NO_PAGE}>
              <h2 className={styles["sectionHeading"]}>{NO_PAGE}</h2>
              <Entries
                label={WORDS_WITHOUT_PAGE}
                entries={unpaged}
                layout={layout}
                onOpenWord={onOpenWord}
              />
            </section>
          )}
        </div>
      )}
    </>
  );
}

export function BookVocabularyPage({
  bookId,
  wordId,
  onBack,
  onOpenWord,
  onOpenPlace,
}: BookVocabularyPageProps): ReactElement {
  const vocabulary = useBookVocabulary(bookId);
  const [wordPlace, setWordPlace] = useState<WordPlace | null>(null);

  return (
    <div className={styles["page"]}>
      {vocabulary.data === undefined ? (
        <VocabularyPageHeader
          name="Book"
          coverSrc={null}
          totals={null}
          backLabel={areaLabels.learning}
          onBack={onBack}
        />
      ) : (
        <BookVocabularyContent
          key={bookId}
          vocabulary={vocabulary.data}
          bookId={bookId}
          onBack={onBack}
          onAddWord={setWordPlace}
          onOpenWord={onOpenWord}
        />
      )}
      <LoadFailure
        queries={[vocabulary]}
        message="Couldn't load the vocabulary of the book"
      />
      {wordPlace !== null && (
        <AddWordPanel
          place={wordPlace}
          onClose={() => {
            setWordPlace(null);
          }}
        />
      )}
      {wordPlace === null && wordId !== null && (
        <WordPanel
          key={wordId}
          wordId={wordId}
          onOpenPlace={onOpenPlace}
          onClose={() => {
            onOpenWord(null);
          }}
        />
      )}
    </div>
  );
}

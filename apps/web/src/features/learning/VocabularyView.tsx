import type { VocabularySort, WordSummary } from "@lifeos/contracts";
import { useState, type ReactElement } from "react";
import { toLocalDate, useVocabulary } from "../../data";
import {
  formatDayMonthYear,
  formatTimesMet,
  formatWordCount,
} from "../../style";
import { LinkButton, PillMenu, SearchField, useNarrowViewport } from "../../ui";
import { LoadFailure } from "../areas/LoadFailure";
import learningStyles from "./learning.module.css";
import { useDebouncedValue } from "./use-debounced-value";
import { OPEN_VOCABULARY } from "./vocabulary-entry-view";
import type { VocabularyTarget } from "./vocabulary-target";
import {
  EVERYWHERE,
  NO_FILTER,
  SORT_OPTIONS,
  episodeOptions,
  isFiltered,
  placeLabel,
  quoted,
  seasonOptions,
  vocabularyQueryOf,
  vocabularyTargetOf,
  whereOptions,
  type VocabularyFilterChoice,
} from "./vocabulary-view";
import styles from "./vocabulary.module.css";

export interface VocabularyViewProps {
  debounceMilliseconds?: number;
  onOpen: (wordId: number) => void;
  onOpenVocabulary: (target: VocabularyTarget) => void;
}

export const VOCABULARY_SEARCH = "Search a word or a meaning";
export const NO_WORD_YET =
  "No word yet. Add one with “+ Word” on an episode, in a book or on a video.";
export const NO_WORD_MATCHES = "No word matches.";

const MEANING_SEPARATOR = " · ";

function countLine(shown: number, total: number, filtered: boolean): string {
  return filtered
    ? `${String(shown)} of ${formatWordCount(total)}`
    : formatWordCount(total);
}

function WordRow({
  word,
  onOpen,
}: {
  word: WordSummary;
  onOpen: (wordId: number) => void;
}): ReactElement {
  const { latest } = word;
  return (
    <li className={styles["word"]}>
      <span className={styles["termCell"]}>
        <button
          type="button"
          className={styles["open"]}
          onClick={() => {
            onOpen(word.id);
          }}
        >
          {word.term}
        </button>
        {word.phonetic !== null && (
          <span className={styles["phonetic"]}>{word.phonetic}</span>
        )}
      </span>
      <span className={styles["meaningCell"]}>
        <span className={styles["meanings"]}>
          {word.meanings.join(MEANING_SEPARATOR)}
        </span>
        {latest?.line != null && (
          <span className={styles["quote"]}>{quoted(latest.line)}</span>
        )}
      </span>
      <span className={styles["placeCell"]}>
        {latest !== null && (
          <span>
            {placeLabel(latest.place)}
            {MEANING_SEPARATOR}
            {formatDayMonthYear(toLocalDate(latest.day))}
          </span>
        )}
        <span className={styles["met"]}>
          {formatTimesMet(word.sightingCount)}
        </span>
      </span>
    </li>
  );
}

export function VocabularyView({
  debounceMilliseconds,
  onOpen,
  onOpenVocabulary,
}: VocabularyViewProps): ReactElement {
  const narrow = useNarrowViewport();
  const [text, setText] = useState("");
  const [choice, setChoice] = useState<VocabularyFilterChoice>(NO_FILTER);
  const [sort, setSort] = useState<VocabularySort>("recent");
  const settledText = useDebouncedValue(text, debounceMilliseconds);
  const vocabulary = useVocabulary(
    vocabularyQueryOf(settledText, choice, sort),
  );
  const list = vocabulary.data;
  const filters = list?.filters ?? { series: [], books: [], videos: [] };
  const seasons = seasonOptions(filters, choice);
  const episodes = episodeOptions(filters, choice);
  const filtered = isFiltered(settledText, choice);
  const target = vocabularyTargetOf(choice);

  return (
    <div className={learningStyles["library"]}>
      <div className={styles["toolbar"]}>
        <SearchField
          label={VOCABULARY_SEARCH}
          placeholder={VOCABULARY_SEARCH}
          value={text}
          onChange={setText}
        />
        <div className={styles["filters"]}>
          <PillMenu
            label="Met in"
            value={choice.where}
            options={whereOptions(filters)}
            onChange={(where) => {
              setChoice({ ...NO_FILTER, where });
            }}
          />
          {seasons.length > 0 && (
            <PillMenu
              label="Season"
              value={choice.season}
              options={seasons}
              onChange={(season) => {
                setChoice({ ...choice, season, episode: EVERYWHERE });
              }}
            />
          )}
          {episodes.length > 0 && (
            <PillMenu
              label="Episode"
              value={choice.episode}
              options={episodes}
              onChange={(episode) => {
                setChoice({ ...choice, episode });
              }}
            />
          )}
          <PillMenu
            label="Sort"
            value={sort}
            options={SORT_OPTIONS}
            onChange={setSort}
          />
          {target !== null && (
            <LinkButton
              onClick={() => {
                onOpenVocabulary(target);
              }}
            >
              {OPEN_VOCABULARY}
            </LinkButton>
          )}
        </div>
        {list !== undefined && (
          <p className={styles["count"]}>
            {countLine(list.words.length, list.wordCount, filtered)}
          </p>
        )}
      </div>
      <LoadFailure
        queries={[vocabulary]}
        message="Couldn't load the vocabulary"
      />
      {list?.words.length === 0 && (
        <p className={learningStyles["note"]}>
          {list.wordCount === 0 ? NO_WORD_YET : NO_WORD_MATCHES}
        </p>
      )}
      {list !== undefined && list.words.length > 0 && (
        <ul
          className={styles["words"]}
          data-layout={narrow ? "narrow" : "wide"}
          aria-label="Vocabulary"
        >
          {list.words.map((word) => (
            <WordRow key={word.id} word={word} onOpen={onOpen} />
          ))}
        </ul>
      )}
    </div>
  );
}

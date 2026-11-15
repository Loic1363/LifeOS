import type {
  SeriesVocabulary,
  SeriesVocabularyEpisode,
  SeriesVocabularySeason,
  SightingPlace,
} from "@lifeos/contracts";
import { AltArrowDownIcon } from "@solar-icons/react/linear/alt-arrow-down";
import { AltArrowRightIcon } from "@solar-icons/react/linear/alt-arrow-right";
import { useEffect, useRef, useState, type ReactElement } from "react";
import { useSeriesVocabulary } from "../../data";
import { formatWordCount } from "../../style";
import { areaLabels, Icon, LinkButton, SearchField, Switch } from "../../ui";
import { LoadFailure } from "../areas/LoadFailure";
import type { WordPlace } from "./add-word";
import { AddWordPanel } from "./AddWordPanel";
import { seasonLabel } from "./learning-labels";
import { useEntryLayout, type EntryLayout } from "./use-entry-layout";
import styles from "./place-vocabulary.module.css";
import {
  COLLAPSE_ALL,
  EXPAND_ALL,
  NO_WORD_IN_SERIES,
  SHOW_EMPTY_EPISODES,
  allCollapsed,
  allExpanded,
  emptyEpisodesShown,
  entriesOf,
  episodeCode,
  episodeHeading,
  episodeOpened,
  episodeToggled,
  episodeWordPlace,
  initialState,
  listedSeasons,
  searched,
  seasonSummary,
  seasonToggled,
  seriesTotalsLine,
  type SeriesVocabularyState,
} from "./series-vocabulary-view";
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

export interface SeriesVocabularyPageProps {
  seriesId: number;
  episodeId: number | null;
  wordId: number | null;
  onBack: () => void;
  onOpenWord: (wordId: number | null) => void;
  onOpenPlace: (place: SightingPlace) => void;
}

interface EpisodeProps {
  season: SeriesVocabularySeason;
  episode: SeriesVocabularyEpisode;
  expanded: boolean;
  focused: boolean;
  layout: EntryLayout;
  onToggle: () => void;
  onAddWord: () => void;
  onOpenWord: (wordId: number) => void;
}

function Chevron({ open }: { open: boolean }): ReactElement {
  return (
    <span className={styles["chevron"]}>
      <Icon glyph={open ? AltArrowDownIcon : AltArrowRightIcon} size="sm" />
    </span>
  );
}

function Episode({
  season,
  episode,
  expanded,
  focused,
  layout,
  onToggle,
  onAddWord,
  onOpenWord,
}: EpisodeProps): ReactElement {
  const row = useRef<HTMLLIElement>(null);
  const code = episodeCode(season, episode);
  const hasWords = episode.entries.length > 0;

  useEffect(() => {
    if (focused) {
      row.current?.scrollIntoView({ block: "start" });
    }
  }, [focused]);

  return (
    <li ref={row} className={styles["episode"]} data-focused={focused}>
      <div className={styles["episodeHeader"]}>
        {hasWords ? (
          <button
            type="button"
            className={styles["toggle"]}
            aria-expanded={expanded}
            onClick={onToggle}
          >
            <Chevron open={expanded} />
            <span className={styles["heading"]}>{episodeHeading(episode)}</span>
          </button>
        ) : (
          <span className={styles["episodeName"]}>
            <span className={styles["chevron"]} />
            <span className={styles["heading"]}>{episodeHeading(episode)}</span>
          </span>
        )}
        <span className={styles["summary"]}>
          {formatWordCount(episode.wordCount)}
        </span>
        <button
          type="button"
          className={vocabularyStyles["textAction"]}
          aria-label={`Add a word met in ${code}`}
          onClick={onAddWord}
        >
          + Word
        </button>
      </div>
      {expanded && hasWords && (
        <ul
          className={styles["entries"]}
          data-layout={layout}
          aria-label={`Words met in ${code}`}
        >
          {episode.entries.map((entry) => (
            <VocabularyEntryRow
              key={entry.sightingId}
              entry={entry}
              onOpenWord={onOpenWord}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

interface ContentProps {
  vocabulary: SeriesVocabulary;
  episodeId: number | null;
  onBack: () => void;
  onAddWord: (place: WordPlace) => void;
  onOpenWord: (wordId: number) => void;
}

function SeriesVocabularyContent({
  vocabulary,
  episodeId,
  onBack,
  onAddWord,
  onOpenWord,
}: ContentProps): ReactElement {
  const layout = useEntryLayout();
  const [state, setState] = useState<SeriesVocabularyState>(() =>
    initialState(vocabulary, episodeId),
  );
  const { text, showsEmptyEpisodes, expansion } = state;
  const seasons = listedSeasons(vocabulary, text, showsEmptyEpisodes);
  const searching = isSearching(text);

  return (
    <>
      <VocabularyPageHeader
        name={vocabulary.name}
        coverSrc={vocabulary.coverUrl}
        totals={seriesTotalsLine(vocabulary.totals)}
        backLabel={areaLabels.learning}
        onBack={onBack}
      >
        <SearchField
          label={PAGE_SEARCH}
          placeholder={PAGE_SEARCH}
          value={text}
          onChange={(typed) => {
            setState(searched(state, vocabulary, typed));
          }}
        />
        <span className={styles["expansion"]}>
          <LinkButton
            onClick={() => {
              setState(allExpanded(state, vocabulary));
            }}
          >
            {EXPAND_ALL}
          </LinkButton>
          <LinkButton
            onClick={() => {
              setState(allCollapsed(state));
            }}
          >
            {COLLAPSE_ALL}
          </LinkButton>
        </span>
        <div className={styles["switchSlot"]}>
          <Switch
            label={SHOW_EMPTY_EPISODES}
            checked={showsEmptyEpisodes}
            onChange={(shows) => {
              setState(emptyEpisodesShown(state, shows));
            }}
          />
        </div>
      </VocabularyPageHeader>
      {searching && (
        <p className={styles["note"]} role="status">
          {seasons.length === 0
            ? NO_ENTRY_MATCHES
            : matchLine(entriesOf(seasons), vocabulary.totals.words)}
        </p>
      )}
      {!searching && seasons.length === 0 && (
        <p className={styles["note"]}>{NO_WORD_IN_SERIES}</p>
      )}
      {seasons.length > 0 && (
        <div className={styles["seasons"]}>
          {seasons.map((season) => {
            const open = expansion.seasons.includes(season.number);
            const name = seasonLabel(season.number);
            return (
              <section
                key={season.number}
                className={styles["season"]}
                aria-label={name}
              >
                <h2 className={styles["seasonHeader"]}>
                  <button
                    type="button"
                    className={styles["toggle"]}
                    aria-expanded={open}
                    onClick={() => {
                      setState(seasonToggled(state, season.number));
                    }}
                  >
                    <Chevron open={open} />
                    <span className={styles["heading"]}>{name}</span>
                  </button>
                  <span className={styles["summary"]}>
                    {seasonSummary(season)}
                  </span>
                </h2>
                {open && (
                  <ul className={styles["episodes"]}>
                    {season.episodes.map((episode) => (
                      <Episode
                        key={episode.id}
                        season={season}
                        episode={episode}
                        expanded={expansion.episodes.includes(episode.id)}
                        focused={episode.id === episodeId}
                        layout={layout}
                        onToggle={() => {
                          setState(episodeToggled(state, episode.id));
                        }}
                        onAddWord={() => {
                          setState(
                            episodeOpened(state, season.number, episode.id),
                          );
                          onAddWord(
                            episodeWordPlace(
                              vocabulary.name,
                              season.number,
                              episode,
                            ),
                          );
                        }}
                        onOpenWord={onOpenWord}
                      />
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}

export function SeriesVocabularyPage({
  seriesId,
  episodeId,
  wordId,
  onBack,
  onOpenWord,
  onOpenPlace,
}: SeriesVocabularyPageProps): ReactElement {
  const vocabulary = useSeriesVocabulary(seriesId);
  const [wordPlace, setWordPlace] = useState<WordPlace | null>(null);

  return (
    <div className={styles["page"]}>
      {vocabulary.data === undefined ? (
        <VocabularyPageHeader
          name="Series"
          coverSrc={null}
          totals={null}
          backLabel={areaLabels.learning}
          onBack={onBack}
        />
      ) : (
        <SeriesVocabularyContent
          key={seriesId}
          vocabulary={vocabulary.data}
          episodeId={episodeId}
          onBack={onBack}
          onAddWord={setWordPlace}
          onOpenWord={onOpenWord}
        />
      )}
      <LoadFailure
        queries={[vocabulary]}
        message="Couldn't load the vocabulary of the series"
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

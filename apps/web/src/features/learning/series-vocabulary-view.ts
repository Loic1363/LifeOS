import type {
  SeriesVocabulary,
  SeriesVocabularyEpisode,
  SeriesVocabularySeason,
  VocabularyEntry,
} from "@lifeos/contracts";
import {
  formatEpisodeCode,
  formatEpisodeCount,
  formatWordCount,
} from "../../style";
import type { WordPlace } from "./add-word";
import {
  distinctWords,
  entryMatches,
  isSearching,
  wordsAndSightings,
} from "./vocabulary-entry-view";

const SEPARATOR = " · ";

export const SHOW_EMPTY_EPISODES = "Show episodes without words";
export const EXPAND_ALL = "Expand all";
export const COLLAPSE_ALL = "Collapse all";
export const NO_WORD_IN_SERIES =
  "No word noted in this series yet. Show the episodes without words to add one.";

export interface Expansion {
  readonly seasons: readonly number[];
  readonly episodes: readonly number[];
}

export interface SeriesVocabularyState {
  readonly text: string;
  readonly showsEmptyEpisodes: boolean;
  readonly expansion: Expansion;
  readonly expansionBeforeSearch: Expansion;
}

export const COLLAPSED: Expansion = { seasons: [], episodes: [] };

function episodesWithWords(
  season: SeriesVocabularySeason,
): SeriesVocabularyEpisode[] {
  return season.episodes.filter((episode) => episode.entries.length > 0);
}

function seasonOfEpisode(
  vocabulary: SeriesVocabulary,
  episodeId: number,
): SeriesVocabularySeason | undefined {
  return vocabulary.seasons.find((season) =>
    season.episodes.some((episode) => episode.id === episodeId),
  );
}

function seasonsOpenAtFirst(
  vocabulary: SeriesVocabulary,
  episodeId: number | null,
): readonly number[] {
  const target =
    episodeId === null ? undefined : seasonOfEpisode(vocabulary, episodeId);
  if (target !== undefined) {
    return [target.number];
  }
  const withWords = vocabulary.seasons
    .filter((season) => season.wordCount > 0)
    .map((season) => season.number);
  const latest = vocabulary.latestViewingSeason;
  const lastWithWords = withWords.at(-1);
  if (latest === null) {
    return lastWithWords === undefined ? [] : [lastWithWords];
  }
  return withWords.includes(latest) || lastWithWords === undefined
    ? [latest]
    : [latest, lastWithWords];
}

export function defaultExpansion(
  vocabulary: SeriesVocabulary,
  episodeId: number | null,
): Expansion {
  const seasons = seasonsOpenAtFirst(vocabulary, episodeId);
  const expanded = vocabulary.seasons
    .filter((season) => seasons.includes(season.number))
    .flatMap(episodesWithWords)
    .map((episode) => episode.id);
  return {
    seasons,
    episodes:
      episodeId === null || expanded.includes(episodeId)
        ? expanded
        : [...expanded, episodeId],
  };
}

export function fullExpansion(
  seasons: readonly SeriesVocabularySeason[],
): Expansion {
  return {
    seasons: seasons.map((season) => season.number),
    episodes: seasons.flatMap(episodesWithWords).map((episode) => episode.id),
  };
}

function matchingEpisode(
  episode: SeriesVocabularyEpisode,
  text: string,
): SeriesVocabularyEpisode {
  const entries = episode.entries.filter((entry) => entryMatches(entry, text));
  return { ...episode, wordCount: distinctWords(entries), entries };
}

function matchingSeason(
  season: SeriesVocabularySeason,
  text: string,
): SeriesVocabularySeason {
  const episodes = season.episodes
    .map((episode) => matchingEpisode(episode, text))
    .filter((episode) => episode.entries.length > 0);
  return {
    ...season,
    wordCount: distinctWords(episodes.flatMap((episode) => episode.entries)),
    episodes,
  };
}

export function listedSeasons(
  vocabulary: SeriesVocabulary,
  text: string,
  showsEmptyEpisodes: boolean,
): readonly SeriesVocabularySeason[] {
  if (isSearching(text)) {
    return vocabulary.seasons
      .map((season) => matchingSeason(season, text))
      .filter((season) => season.episodes.length > 0);
  }
  if (showsEmptyEpisodes) {
    return vocabulary.seasons;
  }
  return vocabulary.seasons
    .map((season) => ({ ...season, episodes: episodesWithWords(season) }))
    .filter((season) => season.episodes.length > 0);
}

export function entriesOf(
  seasons: readonly SeriesVocabularySeason[],
): readonly VocabularyEntry[] {
  return seasons.flatMap((season) =>
    season.episodes.flatMap((episode) => episode.entries),
  );
}

export function initialState(
  vocabulary: SeriesVocabulary,
  episodeId: number | null,
): SeriesVocabularyState {
  const expansion = defaultExpansion(vocabulary, episodeId);
  return {
    text: "",
    showsEmptyEpisodes: false,
    expansion,
    expansionBeforeSearch: expansion,
  };
}

export function searched(
  state: SeriesVocabularyState,
  vocabulary: SeriesVocabulary,
  text: string,
): SeriesVocabularyState {
  if (!isSearching(text)) {
    return {
      ...state,
      text,
      expansion: isSearching(state.text)
        ? state.expansionBeforeSearch
        : state.expansion,
    };
  }
  return {
    ...state,
    text,
    expansion: fullExpansion(listedSeasons(vocabulary, text, false)),
    expansionBeforeSearch: isSearching(state.text)
      ? state.expansionBeforeSearch
      : state.expansion,
  };
}

function toggled(
  members: readonly number[],
  member: number,
): readonly number[] {
  return members.includes(member)
    ? members.filter((other) => other !== member)
    : [...members, member];
}

function withExpansion(
  state: SeriesVocabularyState,
  expansion: Expansion,
): SeriesVocabularyState {
  return { ...state, expansion };
}

export function seasonToggled(
  state: SeriesVocabularyState,
  season: number,
): SeriesVocabularyState {
  return withExpansion(state, {
    ...state.expansion,
    seasons: toggled(state.expansion.seasons, season),
  });
}

export function episodeToggled(
  state: SeriesVocabularyState,
  episodeId: number,
): SeriesVocabularyState {
  return withExpansion(state, {
    ...state.expansion,
    episodes: toggled(state.expansion.episodes, episodeId),
  });
}

export function episodeOpened(
  state: SeriesVocabularyState,
  season: number,
  episodeId: number,
): SeriesVocabularyState {
  const { seasons, episodes } = state.expansion;
  return withExpansion(state, {
    seasons: seasons.includes(season) ? seasons : [...seasons, season],
    episodes: episodes.includes(episodeId)
      ? episodes
      : [...episodes, episodeId],
  });
}

export function allExpanded(
  state: SeriesVocabularyState,
  vocabulary: SeriesVocabulary,
): SeriesVocabularyState {
  return withExpansion(state, fullExpansion(vocabulary.seasons));
}

export function allCollapsed(
  state: SeriesVocabularyState,
): SeriesVocabularyState {
  return withExpansion(state, { ...state.expansion, episodes: [] });
}

export function emptyEpisodesShown(
  state: SeriesVocabularyState,
  showsEmptyEpisodes: boolean,
): SeriesVocabularyState {
  return { ...state, showsEmptyEpisodes };
}

export function seriesTotalsLine(totals: SeriesVocabulary["totals"]): string {
  return [
    wordsAndSightings(totals.words, totals.sightings),
    formatEpisodeCount(totals.episodes),
  ].join(SEPARATOR);
}

export function seasonSummary(season: SeriesVocabularySeason): string {
  return [
    formatWordCount(season.wordCount),
    formatEpisodeCount(episodesWithWords(season).length),
  ].join(SEPARATOR);
}

export function episodeHeading(episode: SeriesVocabularyEpisode): string {
  const code = `E${String(episode.number)}`;
  return episode.title === "" ? code : `${code}${SEPARATOR}${episode.title}`;
}

export function episodeCode(
  season: SeriesVocabularySeason,
  episode: SeriesVocabularyEpisode,
): string {
  return formatEpisodeCode(season.number, episode.number);
}

export function episodeWordPlace(
  seriesName: string,
  seasonNumber: number,
  episode: Pick<SeriesVocabularyEpisode, "id" | "number" | "title">,
): WordPlace {
  return {
    kind: "episode",
    episodeId: episode.id,
    title: [
      seriesName,
      formatEpisodeCode(seasonNumber, episode.number),
      episode.title,
    ].join(SEPARATOR),
  };
}

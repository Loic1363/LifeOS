import type { SeriesSummary } from "@lifeos/contracts";
import type { ReactElement } from "react";
import { useLearningActions, useSeriesLibrary } from "../../data";
import { formatEpisodeCode, formatWordCount } from "../../style";
import {
  EmptySurface,
  LinkButton,
  MediaTile,
  useNarrowViewport,
  type MediaTileLayout,
} from "../../ui";
import { LoadFailure } from "../areas/LoadFailure";
import { SERIES_STATUS_LABELS } from "./learning-labels";
import { groupByStatus, seriesLines } from "./library-view";
import styles from "./learning.module.css";
import { SeriesSearch } from "./SeriesSearch";
import { useLearningAction } from "./use-learning-action";

export interface SeriesLibraryProps {
  onOpen: (seriesId: number) => void;
  onOpenVocabulary: (seriesId: number) => void;
}

export const NO_SERIES = "No series yet. Search above to add the first one.";

export function vocabularyLinkLabel(
  series: Pick<SeriesSummary, "name" | "wordCount">,
): string {
  return `${formatWordCount(series.wordCount)} met in ${series.name}`;
}

interface SeriesTileProps {
  series: SeriesSummary;
  layout: MediaTileLayout;
  onOpen: (seriesId: number) => void;
  onOpenVocabulary: (seriesId: number) => void;
  onMarkNext: (series: SeriesSummary) => void;
}

function SeriesTile({
  series,
  layout,
  onOpen,
  onOpenVocabulary,
  onMarkNext,
}: SeriesTileProps): ReactElement {
  const next = series.status === "in_progress" ? series.progress.next : null;
  const marksNext = next !== null && layout !== "row";
  const hasWords = series.wordCount > 0;
  return (
    <MediaTile
      title={series.name}
      coverSrc={series.coverUrl}
      lines={seriesLines(series)}
      layout={layout}
      openLabel={`Open ${series.name}`}
      onOpen={() => {
        onOpen(series.id);
      }}
      {...(marksNext || hasWords
        ? {
            action: (
              <>
                {marksNext && (
                  <LinkButton
                    onClick={() => {
                      onMarkNext(series);
                    }}
                  >
                    Mark {formatEpisodeCode(next.season, next.number)} watched
                  </LinkButton>
                )}
                {hasWords && (
                  <LinkButton
                    label={vocabularyLinkLabel(series)}
                    onClick={() => {
                      onOpenVocabulary(series.id);
                    }}
                  >
                    {formatWordCount(series.wordCount)}
                  </LinkButton>
                )}
              </>
            ),
          }
        : {})}
    />
  );
}

export function SeriesLibrary({
  onOpen,
  onOpenVocabulary,
}: SeriesLibraryProps): ReactElement {
  const library = useSeriesLibrary();
  const actions = useLearningActions();
  const marking = useLearningAction();
  const narrow = useNarrowViewport();
  const groups = groupByStatus(
    library.data?.series ?? [],
    SERIES_STATUS_LABELS,
  );

  const markNext = (series: SeriesSummary): void => {
    if (!marking.pending) {
      void marking.run(
        () => actions.markNextEpisode(series.id, {}),
        `The episode of ${series.name} couldn't be marked.`,
      );
    }
  };

  return (
    <div className={styles["library"]}>
      <SeriesSearch onAdded={onOpen} />
      <LoadFailure queries={[library]} message="Couldn't load the series" />
      {marking.error !== null && (
        <p className={styles["searchError"]} role="alert">
          {marking.error}
        </p>
      )}
      {library.data !== undefined && groups.length === 0 && (
        <EmptySurface message={NO_SERIES} />
      )}
      {groups.map((group) => {
        const layout: MediaTileLayout = narrow
          ? "row"
          : group.status === "in_progress"
            ? "feature"
            : "shelf";
        return (
          <section
            key={group.status}
            className={styles["group"]}
            aria-label={group.label}
          >
            <h2 className={styles["groupHeading"]}>
              {group.label}
              <span className={styles["groupCount"]}>{group.items.length}</span>
            </h2>
            <div className={styles["shelf"]} data-layout={layout}>
              {group.items.map((series) => (
                <SeriesTile
                  key={series.id}
                  series={series}
                  layout={layout}
                  onOpen={onOpen}
                  onOpenVocabulary={onOpenVocabulary}
                  onMarkNext={markNext}
                />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

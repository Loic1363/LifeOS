import type {
  CalendarDateText,
  SeriesDetail,
  SeriesEpisode,
  SeriesSeason,
  Viewing,
  ViewingLanguages as Languages,
} from "@lifeos/contracts";
import { CheckCircleIcon } from "@solar-icons/react/linear/check-circle";
import { CheckReadIcon } from "@solar-icons/react/linear/check-read";
import { Pen2Icon } from "@solar-icons/react/linear/pen-2";
import { TrashBinMinimalisticIcon } from "@solar-icons/react/linear/trash-bin-minimalistic";
import { useId, useState, type ReactElement } from "react";
import {
  toLocalDate,
  useDefaultDay,
  useLearningActions,
  useSeriesDetail,
  type LearningActions,
} from "../../data";
import {
  formatDayMonthYear,
  formatEpisodeCode,
  formatEpisodeCount,
  formatEpisodesWatched,
  formatViewingCount,
  formatWordCount,
  englishWording,
} from "../../style";
import {
  Button,
  Cover,
  DateField,
  Icon,
  IconButton,
  LinkButton,
  PanelSection,
  PillMenu,
  SelectField,
  SidePanel,
  StatusNote,
} from "../../ui";
import { LoadFailure } from "../areas/LoadFailure";
import type { WordPlace } from "./add-word";
import { AddWordPanel } from "./AddWordPanel";
import {
  SERIES_STATUS_LABELS,
  seasonLabel,
  statusOptions,
  viewingLanguagesText,
} from "./learning-labels";
import {
  seriesCaption,
  seriesLines,
  seriesRemovalQuestion,
} from "./library-view";
import styles from "./learning.module.css";
import { PanelFooter } from "./PanelFooter";
import { episodeWordPlace } from "./series-vocabulary-view";
import { useLearningAction, type LearningAction } from "./use-learning-action";
import { ViewingLanguages } from "./ViewingLanguages";
import { OPEN_VOCABULARY } from "./vocabulary-entry-view";
import vocabularyStyles from "./vocabulary.module.css";

export interface SeriesPanelProps {
  seriesId: number;
  onOpenVocabulary: (episodeId: number | null) => void;
  onClose: () => void;
}

export const MARK_NEXT_EPISODE = "Mark next episode watched";
export const MARK_WATCHED = "Mark watched";
export const MARK_WATCHED_AGAIN = "Mark watched again";
export const HISTORY_PREVIEW_LENGTH = 10;

const STATUS_OPTIONS = statusOptions(SERIES_STATUS_LABELS);

interface ContentProps {
  series: SeriesDetail;
  today: CalendarDateText | undefined;
  actions: LearningActions;
  action: LearningAction;
  onAddWord: (place: WordPlace) => void;
  onOpenVocabulary: (episodeId: number | null) => void;
}

const SEPARATOR = " · ";

function watchedIn(season: SeriesSeason): number {
  return season.episodes.filter((episode) => episode.viewingCount > 0).length;
}

function watchedMark(viewingCount: number): string {
  return viewingCount === 1
    ? "Watched"
    : `Watched ${String(viewingCount)} times`;
}

function firstEpisodeWithWords(season: SeriesSeason): number | null {
  return (
    season.episodes.find((episode) => episode.words.length > 0)?.id ?? null
  );
}

interface SeasonsProps extends ContentProps {
  languages: Languages;
}

interface EpisodeRowProps extends SeasonsProps {
  season: SeriesSeason;
  episode: SeriesEpisode;
}

function EpisodeRow({
  series,
  actions,
  action,
  languages,
  season,
  episode,
  onAddWord,
  onOpenVocabulary,
}: EpisodeRowProps): ReactElement {
  const titleId = useId();
  const code = formatEpisodeCode(season.number, episode.number);
  const watched = episode.viewingCount > 0;
  return (
    <li className={styles["episode"]} data-watched={watched}>
      <span className={styles["episodeCode"]}>E{episode.number}</span>
      <span id={titleId} className={styles["episodeTitle"]}>
        {episode.title}
      </span>
      {watched && (
        <span className={styles["episodeMark"]}>
          <Icon glyph={CheckReadIcon} size="sm" />
          {watchedMark(episode.viewingCount)}
        </span>
      )}
      <span className={vocabularyStyles["rowActions"]}>
        {episode.words.length > 0 && (
          <button
            type="button"
            className={vocabularyStyles["textAction"]}
            aria-label={`${formatWordCount(episode.words.length)} met in ${code}`}
            onClick={() => {
              onOpenVocabulary(episode.id);
            }}
          >
            {formatWordCount(episode.words.length)}
          </button>
        )}
        <button
          type="button"
          className={vocabularyStyles["textAction"]}
          aria-label={`Add a word met in ${code}`}
          onClick={() => {
            onAddWord(episodeWordPlace(series.name, season.number, episode));
          }}
        >
          + Word
        </button>
      </span>
      <IconButton
        icon={<Icon glyph={CheckCircleIcon} />}
        label={watched ? MARK_WATCHED_AGAIN : MARK_WATCHED}
        describedBy={titleId}
        disabled={action.pending}
        onClick={() => {
          void action.run(
            () =>
              actions.markEpisode(series.id, {
                episodeId: episode.id,
                ...languages,
              }),
            `${code} couldn't be marked.`,
          );
        }}
      />
    </li>
  );
}

function Seasons(props: SeasonsProps): ReactElement {
  const { series, onOpenVocabulary } = props;
  const current =
    series.progress.next?.season ?? series.progress.latest?.season ?? 1;
  return (
    <div className={styles["seasons"]}>
      {series.seasons.map((season) => (
        <details
          key={season.number}
          className={styles["season"]}
          open={season.number === current}
        >
          <summary className={styles["seasonSummary"]}>
            <span className={styles["seasonName"]}>
              {seasonLabel(season.number)}
            </span>
            <span className={styles["seasonCount"]}>
              {formatEpisodesWatched(watchedIn(season), season.episodes.length)}
              {season.wordCount > 0 && (
                <>
                  {SEPARATOR}
                  <button
                    type="button"
                    className={vocabularyStyles["textAction"]}
                    aria-label={`${formatWordCount(season.wordCount)} met in ${seasonLabel(season.number)}`}
                    onClick={() => {
                      onOpenVocabulary(firstEpisodeWithWords(season));
                    }}
                  >
                    {formatWordCount(season.wordCount)}
                  </button>
                </>
              )}
            </span>
          </summary>
          <ul className={styles["episodes"]}>
            {season.episodes.map((episode) => (
              <EpisodeRow
                key={episode.id}
                {...props}
                season={season}
                episode={episode}
              />
            ))}
          </ul>
        </details>
      ))}
    </div>
  );
}

interface ViewingEditorProps extends ContentProps {
  viewing: Viewing;
  onDone: () => void;
}

function ViewingEditor({
  series,
  today,
  actions,
  action,
  viewing,
  onDone,
}: ViewingEditorProps): ReactElement {
  const [day, setDay] = useState<CalendarDateText>(viewing.day);
  const [episodeId, setEpisodeId] = useState(viewing.episodeId);
  const [languages, setLanguages] = useState<Languages>({
    audioLanguage: viewing.audioLanguage,
    subtitles: viewing.subtitles,
  });

  const save = (): void => {
    void action
      .run(
        () =>
          actions.updateViewing(viewing.id, { episodeId, day, ...languages }),
        "The viewing couldn't be saved.",
      )
      .then((saved) => {
        if (saved) {
          onDone();
        }
      });
  };

  return (
    <li className={styles["historyEditor"]}>
      <div className={styles["editorRow"]}>
        <DateField
          label="Day of the viewing"
          value={day}
          {...(today === undefined ? {} : { max: today })}
          onChange={setDay}
        />
        <SelectField
          label="Episode watched"
          value={String(episodeId)}
          groups={series.seasons.map((season) => ({
            label: seasonLabel(season.number),
            options: season.episodes.map((episode) => ({
              value: String(episode.id),
              label: `${formatEpisodeCode(season.number, episode.number)} · ${episode.title}`,
            })),
          }))}
          onChange={(value) => {
            setEpisodeId(Number(value));
          }}
        />
      </div>
      <ViewingLanguages
        subject="this viewing"
        value={languages}
        onChange={setLanguages}
      />
      <div className={styles["editorActions"]}>
        <Button variant="primary" disabled={action.pending} onClick={save}>
          Save viewing
        </Button>
        <Button onClick={onDone}>Cancel</Button>
      </div>
    </li>
  );
}

function History(props: ContentProps): ReactElement {
  const { series, actions, action } = props;
  const [editing, setEditing] = useState<number | null>(null);
  const [showsAll, setShowsAll] = useState(false);
  const shown = showsAll
    ? series.viewings
    : series.viewings.slice(0, HISTORY_PREVIEW_LENGTH);

  if (series.viewings.length === 0) {
    return <p className={styles["note"]}>No viewing yet.</p>;
  }
  return (
    <>
      <ul className={styles["history"]}>
        {shown.map((viewing) => {
          const code = formatEpisodeCode(viewing.season, viewing.number);
          const day = formatDayMonthYear(toLocalDate(viewing.day));
          return editing === viewing.id ? (
            <ViewingEditor
              key={viewing.id}
              {...props}
              viewing={viewing}
              onDone={() => {
                setEditing(null);
              }}
            />
          ) : (
            <li key={viewing.id} className={styles["historyRow"]}>
              <span className={styles["historyDay"]}>{day}</span>
              <span className={styles["historyWhat"]}>
                <span className={styles["historyTitle"]}>
                  {code} · {viewing.title}
                </span>
                <span className={styles["historyDetail"]}>
                  {viewingLanguagesText(
                    viewing.audioLanguage,
                    viewing.subtitles,
                    englishWording,
                  )}
                </span>
              </span>
              <IconButton
                icon={<Icon glyph={Pen2Icon} />}
                label={`Edit the viewing of ${code} on ${day}`}
                onClick={() => {
                  action.reset();
                  setEditing(viewing.id);
                }}
              />
              <IconButton
                icon={<Icon glyph={TrashBinMinimalisticIcon} />}
                label={`Delete the viewing of ${code} on ${day}`}
                disabled={action.pending}
                onClick={() => {
                  void action.run(
                    () => actions.removeViewing(viewing.id),
                    "The viewing couldn't be deleted.",
                  );
                }}
              />
            </li>
          );
        })}
      </ul>
      {!showsAll && series.viewings.length > HISTORY_PREVIEW_LENGTH && (
        <LinkButton
          onClick={() => {
            setShowsAll(true);
          }}
        >
          Show all {formatViewingCount(series.viewings.length)}
        </LinkButton>
      )}
    </>
  );
}

function SeriesContent(props: ContentProps): ReactElement {
  const { series, actions, action, onOpenVocabulary } = props;
  const [languages, setLanguages] = useState(series.viewingDefaults);
  const { next } = series.progress;

  return (
    <div className={styles["cards"]}>
      <div className={styles["identity"]}>
        <Cover title={series.name} src={series.coverUrl} size="md" />
        <div className={styles["identityText"]}>
          <p className={styles["caption"]}>{seriesCaption(series)}</p>
          {seriesLines(series).map((line) => (
            <p key={line} className={styles["identityLine"]}>
              {line}
            </p>
          ))}
          <div className={styles["identityStatus"]}>
            <PillMenu
              label="Status"
              value={series.status}
              options={STATUS_OPTIONS}
              onChange={(status) => {
                void action.run(
                  () => actions.setSeriesStatus(series.id, status),
                  "The status couldn't be changed.",
                );
              }}
            />
          </div>
        </div>
      </div>
      <PanelSection
        marker="learning"
        title="Next episode"
        summary={
          next === null
            ? "None"
            : `${formatEpisodeCode(next.season, next.number)} · ${next.title}`
        }
      >
        {next === null ? (
          <p className={styles["note"]}>
            The latest viewing is the last episode. Mark any episode below to
            start again.
          </p>
        ) : (
          <>
            <ViewingLanguages
              subject="the next episode"
              value={languages}
              onChange={setLanguages}
            />
            <div>
              <Button
                variant="primary"
                disabled={action.pending}
                onClick={() => {
                  void action.run(
                    () => actions.markNextEpisode(series.id, languages),
                    "The episode couldn't be marked.",
                  );
                }}
              >
                {MARK_NEXT_EPISODE}
              </Button>
            </div>
          </>
        )}
      </PanelSection>
      <PanelSection
        marker="learning"
        title="Seasons"
        summary={formatEpisodeCount(series.progress.episodeCount)}
      >
        <div>
          <LinkButton
            onClick={() => {
              onOpenVocabulary(null);
            }}
          >
            {OPEN_VOCABULARY}
          </LinkButton>
        </div>
        <Seasons {...props} languages={languages} />
      </PanelSection>
      <PanelSection
        marker="learning"
        title="Viewing history"
        summary={formatViewingCount(series.progress.viewingCount)}
      >
        <History {...props} />
      </PanelSection>
      <p className={styles["credit"]}>
        <span>
          Episodes refreshed on{" "}
          {formatDayMonthYear(new Date(series.refreshedAt))}
          {series.tvmazeUrl !== null && (
            <>
              , from{" "}
              <a
                className={styles["creditLink"]}
                href={series.tvmazeUrl}
                target="_blank"
                rel="noreferrer"
              >
                TVmaze
              </a>
            </>
          )}
        </span>
        <LinkButton
          onClick={() => {
            void action.run(
              () => actions.refreshSeries(series.id),
              "The episodes couldn't be refreshed.",
            );
          }}
        >
          Refresh episodes
        </LinkButton>
      </p>
    </div>
  );
}

export function SeriesPanel({
  seriesId,
  onOpenVocabulary,
  onClose,
}: SeriesPanelProps): ReactElement {
  const detail = useSeriesDetail(seriesId);
  const today = useDefaultDay().data?.date;
  const actions = useLearningActions();
  const action = useLearningAction();
  const [confirming, setConfirming] = useState(false);
  const [wordPlace, setWordPlace] = useState<WordPlace | null>(null);
  const series = detail.data;
  const name = series?.name ?? "Series";

  const remove = (): void => {
    void action
      .run(
        () => actions.removeSeries(seriesId),
        "The series couldn't be removed.",
      )
      .then((removed) => {
        if (removed) {
          onClose();
        } else {
          setConfirming(false);
        }
      });
  };

  if (wordPlace !== null) {
    return (
      <AddWordPanel
        place={wordPlace}
        onClose={() => {
          setWordPlace(null);
        }}
      />
    );
  }

  return (
    <SidePanel
      open
      label={name}
      closeLabel="Close the series panel"
      onClose={onClose}
      header={
        <>
          <h2 className={styles["panelTitle"]}>{name}</h2>
          <span className={styles["panelStatus"]}>
            {action.error !== null && (
              <StatusNote tone="error" text={action.error} indicator="dot" />
            )}
            {action.error === null && action.pending && (
              <StatusNote tone="progress" text="Saving" indicator="dot" />
            )}
          </span>
        </>
      }
      footer={
        <PanelFooter
          removeLabel="Remove series"
          question={seriesRemovalQuestion(
            name,
            series?.progress.viewingCount ?? 0,
            series?.sightingCount ?? 0,
          )}
          confirming={confirming}
          busy={action.pending}
          onAskRemoval={() => {
            setConfirming(true);
          }}
          onCancelRemoval={() => {
            setConfirming(false);
          }}
          onRemove={remove}
          onDone={onClose}
        />
      }
    >
      <LoadFailure queries={[detail]} message="Couldn't load the series" />
      {series !== undefined && (
        <SeriesContent
          series={series}
          today={today}
          actions={actions}
          action={action}
          onAddWord={setWordPlace}
          onOpenVocabulary={onOpenVocabulary}
        />
      )}
    </SidePanel>
  );
}

import type {
  BookBeingRead,
  CalendarDateText,
  DayViewing,
  LearningDayResponse,
  ViewingLanguages as Languages,
  WatchedSeries,
} from "@lifeos/contracts";
import { AddIcon } from "@solar-icons/react/linear/add";
import { TrashBinMinimalisticIcon } from "@solar-icons/react/linear/trash-bin-minimalistic";
import { useEffect, useRef, useState, type ReactElement } from "react";
import {
  useLearningActions,
  useLearningDay,
  type LearningActions,
} from "../../data";
import { formatEpisodeCode, formatWordCount } from "../../style";
import { Icon, IconButton, PanelSection, TextField } from "../../ui";
import { AUTOSAVE_DELAY_MILLISECONDS } from "../autosave/autosave";
import type { WordPlace } from "./add-word";
import { isPageText, pageOf } from "./book-form";
import { viewingLanguagesText } from "./learning-labels";
import { learningDaySummary, nextEpisodeLabel } from "./library-view";
import styles from "./learning.module.css";
import { useLearningAction, type LearningAction } from "./use-learning-action";
import { ViewingLanguages } from "./ViewingLanguages";
import vocabularyStyles from "./vocabulary.module.css";

export interface LearningEntrySectionProps {
  date: CalendarDateText;
  delayMilliseconds?: number;
  onAddWord?: (place: WordPlace) => void;
}

export const NOTHING_IN_PROGRESS =
  "Nothing is being watched or read. Add a series or a book on the Learning page.";

interface RowProps {
  date: CalendarDateText;
  actions: LearningActions;
  action: LearningAction;
}

function WatchRow({
  series,
  date,
  actions,
  action,
}: RowProps & { series: WatchedSeries }): ReactElement {
  const [languages, setLanguages] = useState<Languages>(series.defaults);
  const { next } = series;
  return (
    <div className={styles["entryRow"]}>
      <span className={styles["entryName"]}>
        <span className={styles["entryTitle"]}>{series.name}</span>
        <span className={styles["entryDetail"]}>
          {next === null ? "No next episode" : nextEpisodeLabel(next)}
        </span>
      </span>
      {next !== null && (
        <span className={styles["entryControls"]}>
          <ViewingLanguages
            subject={series.name}
            value={languages}
            onChange={setLanguages}
          />
          <IconButton
            icon={<Icon glyph={AddIcon} />}
            label={`Add ${formatEpisodeCode(next.season, next.number)} of ${series.name}`}
            disabled={action.pending}
            onClick={() => {
              void action.run(
                () =>
                  actions.markNextEpisode(series.seriesId, {
                    day: date,
                    ...languages,
                  }),
                `The episode of ${series.name} couldn't be added.`,
              );
            }}
          />
        </span>
      )}
    </div>
  );
}

function pageBeforeText(book: BookBeingRead): string {
  const from =
    book.pageBefore === null
      ? "Not started"
      : `Page ${String(book.pageBefore)} before`;
  return book.pageCount === null
    ? from
    : `${from} · ${String(book.pageCount)} pages`;
}

function BookRow({
  book,
  date,
  actions,
  action,
  delayMilliseconds,
}: RowProps & {
  book: BookBeingRead;
  delayMilliseconds: number;
}): ReactElement {
  const saved = book.pageOnDay === null ? "" : String(book.pageOnDay);
  const [text, setText] = useState(saved);
  const sent = useRef(saved);
  const { run } = action;

  const save = (value: string): void => {
    if (value === sent.current) {
      return;
    }
    const page = pageOf(value);
    if (value !== "" && page === null) {
      return;
    }
    sent.current = value;
    void run(
      () =>
        page === null
          ? actions.removePage(book.bookId, date)
          : actions.enterPage(book.bookId, date, page),
      `The page of ${book.title} couldn't be saved.`,
    ).then((done) => {
      if (!done) {
        sent.current = saved;
      }
    });
  };
  const saveLatest = useRef(save);

  useEffect(() => {
    saveLatest.current = save;
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      saveLatest.current(text);
    }, delayMilliseconds);
    return () => {
      clearTimeout(timer);
    };
  }, [text, delayMilliseconds]);

  return (
    <div
      className={styles["entryRow"]}
      onBlur={() => {
        save(text);
      }}
    >
      <span className={styles["entryName"]}>
        <span className={styles["entryTitle"]}>{book.title}</span>
        <span className={styles["entryDetail"]}>{pageBeforeText(book)}</span>
      </span>
      <TextField
        label={`Current page of ${book.title}`}
        labelHidden
        value={text}
        width="md"
        inputMode="numeric"
        placeholder="Page"
        onChange={(value) => {
          if (isPageText(value)) {
            setText(value);
          }
        }}
      />
    </div>
  );
}

function LoggedViewing({
  viewing,
  actions,
  action,
  onAddWord,
}: Omit<RowProps, "date"> & {
  viewing: DayViewing;
  onAddWord: ((place: WordPlace) => void) | undefined;
}): ReactElement {
  const code = formatEpisodeCode(viewing.season, viewing.number);
  return (
    <li className={styles["loggedRow"]}>
      <span>
        {viewing.seriesName} · {code} ·{" "}
        {viewingLanguagesText(viewing.audioLanguage, viewing.subtitles)}
        {viewing.wordCount > 0 && ` · ${formatWordCount(viewing.wordCount)}`}
      </span>
      {onAddWord !== undefined && (
        <button
          type="button"
          className={vocabularyStyles["textAction"]}
          aria-label={`Add a word met in ${code} of ${viewing.seriesName}`}
          onClick={() => {
            onAddWord({
              kind: "episode",
              episodeId: viewing.episodeId,
              title: [viewing.seriesName, code, viewing.title].join(" · "),
            });
          }}
        >
          + Word
        </button>
      )}
      <IconButton
        icon={<Icon glyph={TrashBinMinimalisticIcon} />}
        label={`Remove ${code} of ${viewing.seriesName}`}
        disabled={action.pending}
        onClick={() => {
          void action.run(
            () => actions.removeViewing(viewing.id),
            "The viewing couldn't be removed.",
          );
        }}
      />
    </li>
  );
}

function DayRows({
  day,
  delayMilliseconds,
  onAddWord,
  ...rowProps
}: RowProps & {
  day: LearningDayResponse;
  delayMilliseconds: number;
  onAddWord: ((place: WordPlace) => void) | undefined;
}): ReactElement {
  const { actions, action } = rowProps;
  return (
    <>
      {day.watching.length + day.books.length === 0 ? (
        <p className={styles["note"]}>{NOTHING_IN_PROGRESS}</p>
      ) : (
        <div className={styles["entryRows"]}>
          {day.watching.map((series) => (
            <WatchRow
              key={`${String(series.seriesId)}-${String(series.next?.episodeId ?? 0)}`}
              series={series}
              {...rowProps}
            />
          ))}
          {day.books.map((book) => (
            <BookRow
              key={book.bookId}
              book={book}
              delayMilliseconds={delayMilliseconds}
              {...rowProps}
            />
          ))}
        </div>
      )}
      {day.viewings.length > 0 && (
        <ul className={styles["loggedList"]} aria-label="Episodes of this day">
          {day.viewings.map((viewing) => (
            <LoggedViewing
              key={viewing.id}
              viewing={viewing}
              actions={actions}
              action={action}
              onAddWord={onAddWord}
            />
          ))}
        </ul>
      )}
    </>
  );
}

export function LearningEntrySection({
  date,
  delayMilliseconds = AUTOSAVE_DELAY_MILLISECONDS,
  onAddWord,
}: LearningEntrySectionProps): ReactElement {
  const day = useLearningDay(date);
  const actions = useLearningActions();
  const action = useLearningAction();
  const data = day.data?.date === date ? day.data : undefined;
  const rowProps = { date, actions, action };
  const failure =
    action.error ??
    (day.isError ? "Couldn't load the learning of this day" : null);

  return (
    <PanelSection
      marker="learning"
      title="Learning"
      summary={data === undefined ? "" : learningDaySummary(data.totals)}
      anchor="learning"
      {...(failure === null ? {} : { error: failure })}
    >
      {data !== undefined && (
        <DayRows
          day={data}
          delayMilliseconds={delayMilliseconds}
          onAddWord={onAddWord}
          {...rowProps}
        />
      )}
    </PanelSection>
  );
}

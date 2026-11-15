import type {
  BookDetail,
  CalendarDateText,
  ReadingEntry,
} from "@lifeos/contracts";
import { Pen2Icon } from "@solar-icons/react/linear/pen-2";
import { TrashBinMinimalisticIcon } from "@solar-icons/react/linear/trash-bin-minimalistic";
import { useRef, useState, type ReactElement } from "react";
import {
  toLocalDate,
  useBookDetail,
  useBookVocabulary,
  useDefaultDay,
  useLearningActions,
  type LearningActions,
} from "../../data";
import {
  formatDayMonthYear,
  formatPageCount,
  formatPageReference,
  formatWordCount,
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
  SidePanel,
  StatusNote,
  TextField,
} from "../../ui";
import { LoadFailure } from "../areas/LoadFailure";
import type { WordPlace } from "./add-word";
import { AddWordPanel } from "./AddWordPanel";
import {
  bookFormError,
  changeOf,
  descriptionOf,
  formOf,
  isPageText,
  pageOf,
} from "./book-form";
import { latestWords } from "./book-vocabulary-view";
import { BookFields } from "./BookFields";
import {
  BOOK_STATUS_LABELS,
  LANGUAGE_LABELS,
  statusOptions,
} from "./learning-labels";
import { bookProgressLine, bookRemovalQuestion } from "./library-view";
import styles from "./learning.module.css";
import { PanelFooter } from "./PanelFooter";
import {
  COVER_FILE_TYPES,
  CoverImageError,
  shrinkCover,
  type ImageShrinker,
} from "./shrink-cover";
import { meaningOf, OPEN_VOCABULARY } from "./vocabulary-entry-view";
import vocabularyStyles from "./vocabulary.module.css";
import { useLearningAction, type LearningAction } from "./use-learning-action";

export interface BookPanelProps {
  bookId: number;
  shrinkImage?: ImageShrinker;
  onOpenWord: (wordId: number) => void;
  onOpenVocabulary: () => void;
  onClose: () => void;
}

export const CHANGE_COVER = "Change cover";
export const COVER_FILE_FIELD = "Cover image file";
export const NO_WORD_IN_BOOK = "No word noted in this book yet.";
export const LATEST_WORDS = "Latest words";

const STATUS_OPTIONS = statusOptions(BOOK_STATUS_LABELS);

interface ContentProps {
  book: BookDetail;
  today: CalendarDateText | undefined;
  actions: LearningActions;
  action: LearningAction;
  shrinkImage: ImageShrinker;
  onAddWord: (place: WordPlace) => void;
  onOpenWord: (wordId: number) => void;
  onOpenVocabulary: () => void;
}

function CoverChange({
  book,
  actions,
  action,
  shrinkImage,
}: ContentProps): ReactElement {
  const input = useRef<HTMLInputElement>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const upload = (file: File): void => {
    setProblem(null);
    void action.run(async () => {
      try {
        await actions.changeBookCover(book.id, await shrinkImage(file));
      } catch (failure) {
        if (failure instanceof CoverImageError) {
          setProblem(failure.message);
          return;
        }
        throw failure;
      }
    }, "The cover couldn't be changed.");
  };

  return (
    <div className={vocabularyStyles["coverActions"]}>
      <LinkButton
        onClick={() => {
          input.current?.click();
        }}
      >
        {CHANGE_COVER}
      </LinkButton>
      <input
        ref={input}
        className={vocabularyStyles["hiddenInput"]}
        type="file"
        accept={COVER_FILE_TYPES}
        aria-label={COVER_FILE_FIELD}
        tabIndex={-1}
        onChange={(event) => {
          const [file] = event.target.files ?? [];
          event.target.value = "";
          if (file !== undefined) {
            upload(file);
          }
        }}
      />
      {problem !== null && (
        <span className={vocabularyStyles["problem"]} role="alert">
          {problem}
        </span>
      )}
    </div>
  );
}

function Words({
  book,
  onAddWord,
  onOpenWord,
  onOpenVocabulary,
}: ContentProps): ReactElement {
  const vocabulary = useBookVocabulary(book.id);
  const latest =
    vocabulary.data === undefined ? [] : latestWords(vocabulary.data);
  return (
    <>
      <LoadFailure
        queries={[vocabulary]}
        message="Couldn't load the words of the book"
      />
      {book.words.length === 0 && (
        <p className={styles["note"]}>{NO_WORD_IN_BOOK}</p>
      )}
      {latest.length > 0 && (
        <ul className={vocabularyStyles["bookWords"]} aria-label={LATEST_WORDS}>
          {latest.map((entry) => (
            <li key={entry.word.id} className={vocabularyStyles["bookWord"]}>
              <span className={vocabularyStyles["pageMark"]}>
                {entry.page === null ? "" : formatPageReference(entry.page)}
              </span>
              <span className={vocabularyStyles["episodeWord"]}>
                <button
                  type="button"
                  className={vocabularyStyles["wordLink"]}
                  onClick={() => {
                    onOpenWord(entry.word.id);
                  }}
                >
                  {entry.word.term}
                </button>
                <span className={vocabularyStyles["wordMeaning"]}>
                  {meaningOf(entry)}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
      <div className={vocabularyStyles["actions"]}>
        <Button
          onClick={() => {
            onAddWord({ kind: "book", bookId: book.id, title: book.title });
          }}
        >
          + Word
        </Button>
        <LinkButton onClick={onOpenVocabulary}>{OPEN_VOCABULARY}</LinkButton>
      </div>
    </>
  );
}

function dayText(day: CalendarDateText): string {
  return formatDayMonthYear(toLocalDate(day));
}

function datesLine(book: BookDetail): string | null {
  if (book.finishedOn !== null) {
    return book.startedOn === null
      ? `Finished ${dayText(book.finishedOn)}`
      : `${dayText(book.startedOn)} to ${dayText(book.finishedOn)}`;
  }
  return book.startedOn === null ? null : `Started ${dayText(book.startedOn)}`;
}

function PageEntry({
  book,
  today,
  actions,
  action,
}: ContentProps): ReactElement {
  const [chosenDay, setChosenDay] = useState<CalendarDateText | null>(null);
  const [page, setPage] = useState("");
  const day = chosenDay ?? today;

  const save = (): void => {
    const entered = pageOf(page);
    if (entered === null || day === undefined) {
      return;
    }
    void action
      .run(
        () => actions.enterPage(book.id, day, entered),
        "The page couldn't be saved.",
      )
      .then((saved) => {
        if (saved) {
          setPage("");
        }
      });
  };

  return (
    <div className={styles["pageEntry"]}>
      {day !== undefined && (
        <DateField
          label="Day of the reading"
          value={day}
          {...(today === undefined ? {} : { max: today })}
          onChange={setChosenDay}
        />
      )}
      <TextField
        label="Current page"
        labelHidden
        value={page}
        width="md"
        inputMode="numeric"
        placeholder={
          book.currentPage === null ? "Page" : String(book.currentPage)
        }
        {...(book.pageCount === null
          ? {}
          : { suffix: `of ${String(book.pageCount)}` })}
        onChange={(text) => {
          if (isPageText(text)) {
            action.reset();
            setPage(text);
          }
        }}
      />
      <Button
        variant="primary"
        disabled={action.pending || pageOf(page) === null}
        onClick={save}
      >
        Save page
      </Button>
    </div>
  );
}

interface EntryEditorProps extends ContentProps {
  entry: ReadingEntry;
  onDone: () => void;
}

function EntryEditor({
  book,
  actions,
  action,
  entry,
  onDone,
}: EntryEditorProps): ReactElement {
  const [page, setPage] = useState(String(entry.page));
  const day = dayText(entry.day);
  return (
    <li className={styles["historyEditor"]}>
      <div className={styles["editorRow"]}>
        <span className={styles["historyDay"]}>{day}</span>
        <TextField
          label={`Page reached on ${day}`}
          labelHidden
          value={page}
          width="md"
          inputMode="numeric"
          autoFocus
          onChange={(text) => {
            if (isPageText(text)) {
              setPage(text);
            }
          }}
        />
        <Button
          variant="primary"
          disabled={action.pending || pageOf(page) === null}
          onClick={() => {
            const entered = pageOf(page);
            if (entered === null) {
              return;
            }
            void action
              .run(
                () => actions.enterPage(book.id, entry.day, entered),
                "The page couldn't be saved.",
              )
              .then((saved) => {
                if (saved) {
                  onDone();
                }
              });
          }}
        >
          Save
        </Button>
        <Button onClick={onDone}>Cancel</Button>
      </div>
    </li>
  );
}

function History(props: ContentProps): ReactElement {
  const { book, actions, action } = props;
  const [editing, setEditing] = useState<CalendarDateText | null>(null);

  if (book.progress.length === 0) {
    return <p className={styles["note"]}>No page entered yet.</p>;
  }
  return (
    <ul className={styles["history"]}>
      {book.progress.map((entry) => {
        const day = dayText(entry.day);
        return editing === entry.day ? (
          <EntryEditor
            key={entry.day}
            {...props}
            entry={entry}
            onDone={() => {
              setEditing(null);
            }}
          />
        ) : (
          <li key={entry.day} className={styles["historyRow"]}>
            <span className={styles["historyDay"]}>{day}</span>
            <span className={styles["historyWhat"]}>
              <span className={styles["historyTitle"]}>Page {entry.page}</span>
              <span className={styles["historyDetail"]}>
                {formatPageCount(entry.pagesRead)} read
              </span>
            </span>
            <IconButton
              icon={<Icon glyph={Pen2Icon} />}
              label={`Edit the page of ${day}`}
              onClick={() => {
                action.reset();
                setEditing(entry.day);
              }}
            />
            <IconButton
              icon={<Icon glyph={TrashBinMinimalisticIcon} />}
              label={`Delete the page of ${day}`}
              disabled={action.pending}
              onClick={() => {
                void action.run(
                  () => actions.removePage(book.id, entry.day),
                  "The page couldn't be deleted.",
                );
              }}
            />
          </li>
        );
      })}
    </ul>
  );
}

function Details({ book, actions, action }: ContentProps): ReactElement {
  const [form, setForm] = useState(() => formOf(book));
  const [problem, setProblem] = useState<string | null>(null);

  const save = (): void => {
    const refused = bookFormError(form);
    setProblem(refused);
    if (refused === null) {
      void action.run(
        () => actions.updateBook(book.id, changeOf(book, descriptionOf(form))),
        "The details couldn't be saved.",
      );
    }
  };

  return (
    <>
      <BookFields
        form={form}
        onChange={(changed) => {
          setProblem(null);
          setForm(changed);
        }}
      />
      {problem !== null && (
        <p className={styles["searchError"]} role="alert">
          {problem}
        </p>
      )}
      <div>
        <Button disabled={action.pending} onClick={save}>
          Save details
        </Button>
      </div>
    </>
  );
}

function BookContent(props: ContentProps): ReactElement {
  const { book, today, actions, action } = props;
  const dates = datesLine(book);

  const setStatus = (status: BookDetail["status"]): void => {
    void action.run(
      () =>
        actions.updateBook(
          book.id,
          changeOf(book, {
            status,
            ...(status === "finished" && today !== undefined
              ? { day: today }
              : {}),
          }),
        ),
      "The status couldn't be changed.",
    );
  };

  return (
    <div className={styles["cards"]}>
      <div className={styles["identity"]}>
        <Cover title={book.title} src={book.coverUrl} size="md" />
        <div className={styles["identityText"]}>
          <p className={styles["caption"]}>
            {[book.authors.join(", "), LANGUAGE_LABELS[book.language]]
              .filter((part) => part !== "")
              .join(" · ")}
          </p>
          <p className={styles["identityLine"]}>{bookProgressLine(book)}</p>
          {dates !== null && <p className={styles["identityLine"]}>{dates}</p>}
          <CoverChange {...props} />
          <div className={styles["identityStatus"]}>
            <PillMenu
              label="Status"
              value={book.status}
              options={STATUS_OPTIONS}
              onChange={setStatus}
            />
            {book.status !== "finished" && (
              <LinkButton
                onClick={() => {
                  setStatus("finished");
                }}
              >
                Mark finished
              </LinkButton>
            )}
          </div>
        </div>
      </div>
      <PanelSection
        marker="learning"
        title="Current page"
        summary={bookProgressLine(book)}
      >
        <PageEntry {...props} />
      </PanelSection>
      <PanelSection
        marker="learning"
        title="Progress history"
        summary={
          book.progress.length === 1
            ? "1 entry"
            : `${String(book.progress.length)} entries`
        }
      >
        <History {...props} />
      </PanelSection>
      <PanelSection
        marker="learning"
        title="Words"
        summary={formatWordCount(book.words.length)}
      >
        <Words {...props} />
      </PanelSection>
      <PanelSection marker="neutral" title="Details">
        <Details key={`${book.title}-${String(book.pageCount)}`} {...props} />
      </PanelSection>
      {book.openLibraryUrl !== null && (
        <p className={styles["credit"]}>
          <span>
            Book data from{" "}
            <a
              className={styles["creditLink"]}
              href={book.openLibraryUrl}
              target="_blank"
              rel="noreferrer"
            >
              Open Library
            </a>
          </span>
        </p>
      )}
    </div>
  );
}

export function BookPanel({
  bookId,
  shrinkImage = shrinkCover,
  onOpenWord,
  onOpenVocabulary,
  onClose,
}: BookPanelProps): ReactElement {
  const detail = useBookDetail(bookId);
  const today = useDefaultDay().data?.date;
  const actions = useLearningActions();
  const action = useLearningAction();
  const [confirming, setConfirming] = useState(false);
  const [wordPlace, setWordPlace] = useState<WordPlace | null>(null);
  const book = detail.data;
  const title = book?.title ?? "Book";

  const remove = (): void => {
    void action
      .run(() => actions.removeBook(bookId), "The book couldn't be removed.")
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
      label={title}
      closeLabel="Close the book panel"
      onClose={onClose}
      header={
        <>
          <h2 className={styles["panelTitle"]}>{title}</h2>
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
          removeLabel="Remove book"
          question={bookRemovalQuestion(
            title,
            book?.progress.length ?? 0,
            book?.sightingCount ?? 0,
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
      <LoadFailure queries={[detail]} message="Couldn't load the book" />
      {book !== undefined && (
        <BookContent
          book={book}
          today={today}
          actions={actions}
          action={action}
          shrinkImage={shrinkImage}
          onAddWord={setWordPlace}
          onOpenWord={onOpenWord}
          onOpenVocabulary={onOpenVocabulary}
        />
      )}
    </SidePanel>
  );
}

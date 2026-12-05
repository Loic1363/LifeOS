import type { CalendarDateText, VideoPreview } from "@lifeos/contracts";
import { useState, type ReactElement } from "react";
import {
  isLinkToPreview,
  useDefaultDay,
  useVideoActions,
  useVideoPreview,
} from "../../data";
import { formatVideoLength } from "../../style";
import { AlertBanner, Button, TextField, VideoThumbnail } from "../../ui";
import learningStyles from "./learning.module.css";
import { useDebouncedValue } from "./use-debounced-value";
import { useLearningAction } from "./use-learning-action";
import {
  VIDEO_LENGTH_HINT,
  VIDEO_LENGTH_INVALID,
  isVideoLengthText,
  parseVideoLength,
} from "./video-length";
import {
  LINK_REFUSALS,
  LOOKING_UP,
  PREVIEW_FAILED,
  UNKNOWN_VIDEO,
  VIDEO_LINK_FIELD,
  alreadyWatchedNote,
  draftOfPreview,
  fieldsAsked,
  gapNote,
  videoInputOf,
} from "./video-view";
import styles from "./videos.module.css";
import { WatchedOnField } from "./WatchedOnField";

export interface VideoAddProps {
  debounceMilliseconds?: number;
}

interface PreviewCardProps {
  preview: VideoPreview;
  today: CalendarDateText | undefined;
  onDone: () => void;
}

function PreviewCard({
  preview,
  today,
  onDone,
}: PreviewCardProps): ReactElement {
  const actions = useVideoActions();
  const adding = useLearningAction();
  const [draft, setDraft] = useState(() => draftOfPreview(preview));
  const [chosenDay, setChosenDay] = useState<CalendarDateText | null>(null);
  const asked = fieldsAsked(preview);
  const day = chosenDay ?? today;
  const input = videoInputOf(preview, draft, day);
  const note = gapNote(preview);
  const watched = alreadyWatchedNote(preview);
  const durationRefused =
    asked.duration &&
    draft.duration.trim() !== "" &&
    parseVideoLength(draft.duration) === null;

  const add = (): void => {
    if (input === null || adding.pending) {
      return;
    }
    void adding
      .run(() => actions.addVideo(input), "The video couldn't be added.")
      .then((added) => {
        if (added) {
          onDone();
        }
      });
  };

  return (
    <section className={styles["preview"]} aria-label="Video to add">
      <VideoThumbnail
        title={draft.title === "" ? "the video" : draft.title}
        src={preview.thumbnailUrl}
        size="lg"
      />
      <div className={styles["previewText"]}>
        {asked.title ? (
          <TextField
            label="Title"
            value={draft.title}
            onChange={(title) => {
              setDraft({ ...draft, title });
            }}
          />
        ) : (
          <h3 className={styles["previewTitle"]}>{preview.title}</h3>
        )}
        {asked.channel ? (
          <TextField
            label="Channel"
            value={draft.channel}
            onChange={(channel) => {
              setDraft({ ...draft, channel });
            }}
          />
        ) : (
          <p className={styles["previewChannel"]}>{preview.channel}</p>
        )}
        {preview.durationSeconds !== null && (
          <p className={styles["previewDuration"]}>
            {formatVideoLength(preview.durationSeconds)}
          </p>
        )}
        {note !== null && (
          <p className={styles["previewNote"]} role="status">
            {note}
          </p>
        )}
        {watched !== null && (
          <p className={styles["previewWatched"]}>{watched}</p>
        )}
        <div className={styles["previewFields"]}>
          {asked.duration && (
            <TextField
              label="Duration"
              value={draft.duration}
              width="md"
              inputMode="numeric"
              {...(durationRefused
                ? { error: VIDEO_LENGTH_INVALID }
                : { hint: VIDEO_LENGTH_HINT })}
              onChange={(duration) => {
                if (isVideoLengthText(duration)) {
                  setDraft({ ...draft, duration });
                }
              }}
            />
          )}
          {day !== undefined && (
            <WatchedOnField
              value={day}
              latest={today}
              onChange={setChosenDay}
            />
          )}
        </div>
        {adding.error !== null && (
          <p className={learningStyles["searchError"]} role="alert">
            {adding.error}
          </p>
        )}
        <div className={styles["previewActions"]}>
          <Button
            variant="primary"
            disabled={input === null || adding.pending}
            onClick={add}
          >
            Add
          </Button>
          <Button onClick={onDone}>Cancel</Button>
        </div>
      </div>
    </section>
  );
}

export function VideoAdd({
  debounceMilliseconds,
}: VideoAddProps): ReactElement {
  const [link, setLink] = useState("");
  const settled = useDebouncedValue(link, debounceMilliseconds);
  const lookup = useVideoPreview(settled);
  const today = useDefaultDay().data?.date;
  const typed = link.trim();
  const waiting =
    isLinkToPreview(typed) && (typed !== settled.trim() || lookup.isFetching);
  const answer =
    typed === "" || typed !== settled.trim() ? undefined : lookup.data;

  return (
    <div className={styles["add"]}>
      <TextField
        label={VIDEO_LINK_FIELD}
        labelHidden
        placeholder={VIDEO_LINK_FIELD}
        value={link}
        onChange={setLink}
      />
      {waiting && (
        <p className={learningStyles["searchNote"]} role="status">
          {LOOKING_UP}
        </p>
      )}
      {!waiting && typed !== "" && lookup.isError && (
        <AlertBanner
          message={PREVIEW_FAILED}
          action={{
            label: "Retry",
            onClick: () => {
              void lookup.refetch();
            },
          }}
        />
      )}
      {!waiting && answer?.outcome === "refused" && (
        <p className={learningStyles["searchError"]} role="alert">
          {LINK_REFUSALS[answer.reason]}
        </p>
      )}
      {!waiting && answer?.outcome === "unknown_video" && (
        <p className={learningStyles["searchError"]} role="alert">
          {UNKNOWN_VIDEO}
        </p>
      )}
      {!waiting && answer?.outcome === "preview" && (
        <PreviewCard
          key={`${answer.youtubeId}-${answer.source}`}
          preview={answer}
          today={today}
          onDone={() => {
            setLink("");
          }}
        />
      )}
    </div>
  );
}

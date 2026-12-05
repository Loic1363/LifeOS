import type { CalendarDateText, VideoDetail } from "@lifeos/contracts";
import { ArrowRightUpIcon } from "@solar-icons/react/linear/arrow-right-up";
import { useState, type ReactElement } from "react";
import {
  useDefaultDay,
  useVideoActions,
  useVideoDetail,
  type VideoActions,
} from "../../data";
import { formatVideoLength, formatWordCount } from "../../style";
import {
  Button,
  Icon,
  PanelSection,
  SidePanel,
  StatusNote,
  TextField,
  VideoThumbnail,
} from "../../ui";
import { LoadFailure } from "../areas/LoadFailure";
import type { WordPlace } from "./add-word";
import { AddWordPanel } from "./AddWordPanel";
import learningStyles from "./learning.module.css";
import { PanelFooter } from "./PanelFooter";
import { type LearningAction, useLearningAction } from "./use-learning-action";
import {
  VIDEO_LENGTH_HINT,
  VIDEO_LENGTH_INVALID,
  isVideoLengthText,
  parseVideoLength,
} from "./video-length";
import {
  NO_WORD_IN_VIDEO,
  OPEN_ON_YOUTUBE,
  videoRemovalQuestion,
  viewingLine,
} from "./video-view";
import styles from "./videos.module.css";
import vocabularyStyles from "./vocabulary.module.css";
import { WatchedOnField } from "./WatchedOnField";

export interface VideoPanelProps {
  videoId: number;
  onOpenWord: (wordId: number) => void;
  onClose: () => void;
}

interface ContentProps {
  video: VideoDetail;
  today: CalendarDateText | undefined;
  actions: VideoActions;
  action: LearningAction;
  onAddWord: (place: WordPlace) => void;
  onOpenWord: (wordId: number) => void;
}

function Viewing({
  video,
  today,
  actions,
  action,
}: ContentProps): ReactElement {
  const [day, setDay] = useState(video.day);
  const [duration, setDuration] = useState(() =>
    formatVideoLength(video.durationSeconds),
  );
  const durationSeconds = parseVideoLength(duration);
  const unchanged =
    day === video.day && durationSeconds === video.durationSeconds;

  const save = (): void => {
    if (durationSeconds === null) {
      return;
    }
    void action.run(
      () => actions.updateVideo(video.id, { day, durationSeconds }),
      "The video couldn't be saved.",
    );
  };

  return (
    <>
      <div className={styles["previewFields"]}>
        <WatchedOnField
          value={day}
          latest={today}
          onChange={(chosen) => {
            action.reset();
            setDay(chosen);
          }}
        />
        <TextField
          label="Duration"
          value={duration}
          width="md"
          inputMode="numeric"
          {...(durationSeconds === null
            ? { error: VIDEO_LENGTH_INVALID }
            : { hint: VIDEO_LENGTH_HINT })}
          onChange={(text) => {
            if (isVideoLengthText(text)) {
              action.reset();
              setDuration(text);
            }
          }}
        />
      </div>
      <div>
        <Button
          disabled={action.pending || unchanged || durationSeconds === null}
          onClick={save}
        >
          Save
        </Button>
      </div>
    </>
  );
}

function Words({ video, onAddWord, onOpenWord }: ContentProps): ReactElement {
  return (
    <>
      {video.words.length === 0 && (
        <p className={learningStyles["note"]}>{NO_WORD_IN_VIDEO}</p>
      )}
      {video.words.length > 0 && (
        <ul
          className={vocabularyStyles["bookWords"]}
          aria-label="Words of the video"
        >
          {video.words.map((word) => (
            <li key={word.wordId} className={vocabularyStyles["episodeWord"]}>
              <button
                type="button"
                className={vocabularyStyles["wordLink"]}
                onClick={() => {
                  onOpenWord(word.wordId);
                }}
              >
                {word.term}
              </button>
              <span className={vocabularyStyles["wordMeaning"]}>
                {word.meaning ?? ""}
              </span>
            </li>
          ))}
        </ul>
      )}
      <div className={vocabularyStyles["actions"]}>
        <Button
          onClick={() => {
            onAddWord({
              kind: "video",
              videoId: video.id,
              title: video.title,
            });
          }}
        >
          + Word
        </Button>
      </div>
    </>
  );
}

function VideoContent(props: ContentProps): ReactElement {
  const { video } = props;
  return (
    <div className={learningStyles["cards"]}>
      <div className={styles["identity"]}>
        <VideoThumbnail
          title={video.title}
          src={video.thumbnailUrl}
          size="lg"
        />
        <div className={styles["identityText"]}>
          <p className={learningStyles["caption"]}>{video.channel}</p>
          <p className={learningStyles["identityLine"]}>{viewingLine(video)}</p>
          <a
            className={styles["outsideLink"]}
            href={video.watchUrl}
            target="_blank"
            rel="noreferrer"
          >
            {OPEN_ON_YOUTUBE}
            <Icon glyph={ArrowRightUpIcon} size="sm" />
          </a>
        </div>
      </div>
      <PanelSection
        marker="learning"
        title="Viewing"
        summary={viewingLine(video)}
      >
        <Viewing
          key={`${video.day}-${String(video.durationSeconds)}`}
          {...props}
        />
      </PanelSection>
      <PanelSection
        marker="learning"
        title="Words"
        summary={formatWordCount(video.words.length)}
      >
        <Words {...props} />
      </PanelSection>
    </div>
  );
}

export function VideoPanel({
  videoId,
  onOpenWord,
  onClose,
}: VideoPanelProps): ReactElement {
  const detail = useVideoDetail(videoId);
  const today = useDefaultDay().data?.date;
  const actions = useVideoActions();
  const action = useLearningAction();
  const [confirming, setConfirming] = useState(false);
  const [wordPlace, setWordPlace] = useState<WordPlace | null>(null);
  const video = detail.data;
  const title = video?.title ?? "Video";

  const remove = (): void => {
    void action
      .run(() => actions.removeVideo(videoId), "The video couldn't be removed.")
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
      closeLabel="Close the video panel"
      onClose={onClose}
      header={
        <>
          <h2 className={learningStyles["panelTitle"]}>{title}</h2>
          <span className={learningStyles["panelStatus"]}>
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
          removeLabel="Remove video"
          question={videoRemovalQuestion(title, video?.sightingCount ?? 0)}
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
      <LoadFailure queries={[detail]} message="Couldn't load the video" />
      {video !== undefined && (
        <VideoContent
          video={video}
          today={today}
          actions={actions}
          action={action}
          onAddWord={setWordPlace}
          onOpenWord={onOpenWord}
        />
      )}
    </SidePanel>
  );
}

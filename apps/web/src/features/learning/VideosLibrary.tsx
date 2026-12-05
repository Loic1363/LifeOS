import type { Video } from "@lifeos/contracts";
import { AltArrowRightIcon } from "@solar-icons/react/linear/alt-arrow-right";
import { useState, type ReactElement } from "react";
import { useVideoLibrary } from "../../data";
import {
  EmptySurface,
  Icon,
  SegmentedControl,
  VideoThumbnail,
  useNarrowViewport,
} from "../../ui";
import { LoadFailure } from "../areas/LoadFailure";
import learningStyles from "./learning.module.css";
import { VideoAdd } from "./VideoAdd";
import {
  GROUPING_OPTIONS,
  NO_VIDEO,
  type VideoGrouping,
  videoCaption,
  videoCaptionLines,
  videosByChannel,
} from "./video-view";
import styles from "./videos.module.css";

export interface VideosLibraryProps {
  debounceMilliseconds?: number;
  onOpen: (videoId: number) => void;
}

interface VideoRowsProps {
  label: string;
  videos: readonly Video[];
  narrow: boolean;
  withChannel?: boolean;
  onOpen: (videoId: number) => void;
}

function VideoRows({
  label,
  videos,
  narrow,
  withChannel = true,
  onOpen,
}: VideoRowsProps): ReactElement {
  return (
    <ul className={styles["videos"]} aria-label={label}>
      {videos.map((video) => (
        <li key={video.id} className={styles["video"]}>
          <VideoThumbnail
            title={video.title}
            src={video.thumbnailUrl}
            size={narrow ? "sm" : "md"}
          />
          <span className={styles["videoText"]}>
            <button
              type="button"
              className={styles["open"]}
              onClick={() => {
                onOpen(video.id);
              }}
            >
              {video.title}
            </button>
            {narrow ? (
              videoCaptionLines(video, withChannel).map((line) => (
                <span key={line} className={styles["videoCaption"]}>
                  {line}
                </span>
              ))
            ) : (
              <span className={styles["videoCaption"]}>
                {videoCaption(video, withChannel)}
              </span>
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function VideosLibrary({
  debounceMilliseconds,
  onOpen,
}: VideosLibraryProps): ReactElement {
  const library = useVideoLibrary();
  const narrow = useNarrowViewport();
  const [grouping, setGrouping] = useState<VideoGrouping>("date");
  const videos = library.data?.videos ?? [];
  const channels = library.data?.channels ?? [];

  return (
    <div className={learningStyles["library"]}>
      <VideoAdd
        {...(debounceMilliseconds === undefined
          ? {}
          : { debounceMilliseconds })}
      />
      <LoadFailure queries={[library]} message="Couldn't load the videos" />
      {library.data !== undefined && videos.length === 0 && (
        <EmptySurface message={NO_VIDEO} />
      )}
      {videos.length > 0 && (
        <section className={learningStyles["group"]} aria-label="Videos">
          <div className={styles["listHeader"]}>
            <h2 className={learningStyles["groupHeading"]}>
              Videos
              <span className={learningStyles["groupCount"]}>
                {videos.length}
              </span>
            </h2>
            <SegmentedControl
              label="Grouping"
              options={GROUPING_OPTIONS}
              value={grouping}
              onChange={setGrouping}
            />
          </div>
          {grouping === "date" && (
            <VideoRows
              label="Videos, most recent first"
              videos={videos}
              narrow={narrow}
              onOpen={onOpen}
            />
          )}
          {grouping === "channel" && (
            <div className={styles["channels"]}>
              {videosByChannel(videos, channels).map((group) => (
                <details key={group.channel.key} className={styles["channel"]}>
                  <summary className={styles["channelSummary"]}>
                    <span className={styles["channelName"]}>
                      <span className={styles["channelMark"]}>
                        <Icon glyph={AltArrowRightIcon} size="sm" />
                      </span>
                      {group.channel.name}
                    </span>
                    <span className={styles["channelFigures"]}>
                      {group.heading}
                    </span>
                  </summary>
                  <VideoRows
                    label={`Videos of ${group.channel.name}`}
                    videos={group.videos}
                    narrow={narrow}
                    withChannel={false}
                    onOpen={onOpen}
                  />
                </details>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

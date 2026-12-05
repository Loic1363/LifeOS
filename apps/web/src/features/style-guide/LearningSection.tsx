import { useState, type ReactElement } from "react";
import {
  Cover,
  VideoThumbnail,
  LinkButton,
  MediaTile,
  SearchCombobox,
  SelectField,
  type SearchOption,
  type SearchState,
} from "../../ui";
import { GuideGroup, GuideSection } from "./guide-layout";
import styles from "./style-guide.module.css";

const SEARCH_SAMPLES: readonly SearchOption[] = [
  { key: "office-us", title: "The Office", detail: "2005–2013 · NBC" },
  {
    key: "office-uk",
    title: "The Office",
    detail: "2001–2003 · BBC Two",
    note: "In your library",
    disabled: true,
  },
];

const EPISODE_GROUPS = [
  {
    label: "Season 1",
    options: [
      { value: "1-1", label: "S1 E1 · Pilot" },
      { value: "1-2", label: "S1 E2 · Diversity Day" },
    ],
  },
  {
    label: "Season 2",
    options: [{ value: "2-1", label: "S2 E1 · The Dundies" }],
  },
];

const noAction = (): void => undefined;

function searchStateOf(text: string): SearchState {
  if (text.trim().length < 2) {
    return "idle";
  }
  return text.toLowerCase().includes("fail") ? "failed" : "found";
}

export function LearningSection(): ReactElement {
  const [text, setText] = useState("");
  const [episode, setEpisode] = useState("1-1");
  return (
    <GuideSection
      title="Learning"
      description="Covers keep one aspect ratio everywhere. Without an image, a neutral placeholder carries the title."
    >
      <GuideGroup label="Cover, in its three sizes">
        <div className={styles["row"]}>
          <Cover title="Sample cover large" src={null} size="lg" />
          <Cover title="Sample cover medium" src={null} size="md" />
          <Cover title="Sample cover small" src={null} size="sm" />
        </div>
      </GuideGroup>
      <GuideGroup label="Video thumbnail, in its three sizes">
        <div className={styles["row"]}>
          <VideoThumbnail title="Sample video large" src={null} size="lg" />
          <VideoThumbnail title="Sample video medium" src={null} size="md" />
          <VideoThumbnail title="Sample video small" src={null} size="sm" />
        </div>
      </GuideGroup>
      <GuideGroup label="Media tile: shelf, feature and row">
        <div className={styles["row"]}>
          <MediaTile
            title="Sample series on a shelf"
            coverSrc={null}
            lines={["0 of 48 episodes"]}
            openLabel="Open the sample series on a shelf"
            onOpen={noAction}
          />
          <MediaTile
            title="Sample series being watched"
            coverSrc={null}
            lines={["S3 · E12 of 26", "112 of 201 episodes"]}
            layout="feature"
            openLabel="Open the sample series being watched"
            onOpen={noAction}
            action={
              <LinkButton onClick={noAction}>Mark S3 E13 watched</LinkButton>
            }
          />
          <MediaTile
            title="Sample book in a list"
            coverSrc={null}
            lines={["An author", "142 of 320 pages · 44 %"]}
            layout="row"
            openLabel="Open the sample book in a list"
            onOpen={noAction}
          />
        </div>
      </GuideGroup>
      <GuideGroup label="Search with results, and episode select">
        <div className={styles["row"]}>
          <SearchCombobox
            label="Sample search"
            placeholder='Type two letters, or "fail"'
            value={text}
            state={searchStateOf(text)}
            options={SEARCH_SAMPLES}
            emptyMessage="Nothing found."
            failureMessage="The catalog can't be reached."
            footer={<span>Not in the list?</span>}
            onChange={setText}
            onSelect={noAction}
            onRetry={noAction}
          />
          <SelectField
            label="Sample episode"
            value={episode}
            groups={EPISODE_GROUPS}
            onChange={setEpisode}
          />
        </div>
      </GuideGroup>
    </GuideSection>
  );
}

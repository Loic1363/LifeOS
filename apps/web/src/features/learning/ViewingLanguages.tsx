import type { ViewingLanguages as Languages } from "@lifeos/contracts";
import type { ReactElement } from "react";
import { ChipGroup } from "../../ui";
import { AUDIO_OPTIONS, SUBTITLE_OPTIONS } from "./learning-labels";
import styles from "./learning.module.css";

export interface ViewingLanguagesProps {
  subject: string;
  value: Languages;
  onChange: (value: Languages) => void;
}

export function ViewingLanguages({
  subject,
  value,
  onChange,
}: ViewingLanguagesProps): ReactElement {
  return (
    <div className={styles["languages"]}>
      <span className={styles["languageChoice"]}>
        <span className={styles["choiceLabel"]} aria-hidden="true">
          Audio
        </span>
        <ChipGroup
          label={`Audio of ${subject}`}
          options={AUDIO_OPTIONS}
          value={value.audioLanguage}
          onChange={(audioLanguage) => {
            onChange({ ...value, audioLanguage });
          }}
        />
      </span>
      <span className={styles["languageChoice"]}>
        <span className={styles["choiceLabel"]} aria-hidden="true">
          Subtitles
        </span>
        <ChipGroup
          label={`Subtitles of ${subject}`}
          options={SUBTITLE_OPTIONS}
          value={value.subtitles}
          onChange={(subtitles) => {
            onChange({ ...value, subtitles });
          }}
        />
      </span>
    </div>
  );
}

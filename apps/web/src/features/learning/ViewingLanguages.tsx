import type { ViewingLanguages as Languages } from "@lifeos/contracts";
import type { ReactElement } from "react";
import { ChipGroup, useWording } from "../../ui";
import { audioOptions, subtitleOptions } from "./learning-labels";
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
  const wording = useWording();
  const words = wording.messages.entry.learning;
  return (
    <div className={styles["languages"]}>
      <span className={styles["languageChoice"]}>
        <span className={styles["choiceLabel"]} aria-hidden="true">
          {words.audio}
        </span>
        <ChipGroup
          label={words.audioOf(subject)}
          options={audioOptions(wording)}
          value={value.audioLanguage}
          onChange={(audioLanguage) => {
            onChange({ ...value, audioLanguage });
          }}
        />
      </span>
      <span className={styles["languageChoice"]}>
        <span className={styles["choiceLabel"]} aria-hidden="true">
          {words.subtitles}
        </span>
        <ChipGroup
          label={words.subtitlesOf(subject)}
          options={subtitleOptions(wording)}
          value={value.subtitles}
          onChange={(subtitles) => {
            onChange({ ...value, subtitles });
          }}
        />
      </span>
    </div>
  );
}

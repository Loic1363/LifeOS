import type { VocabularyEntry } from "@lifeos/contracts";
import { PlayIcon } from "@solar-icons/react/linear/play";
import type { ReactElement } from "react";
import { formatPageReference } from "../../style";
import { Icon, IconButton } from "../../ui";
import styles from "./place-vocabulary.module.css";
import { playPronunciation } from "./pronunciation";
import {
  meaningOf,
  ownNoteBesideMeaning,
  partOfSpeechText,
  playLabel,
} from "./vocabulary-entry-view";
import { quoted } from "./vocabulary-view";

export interface VocabularyEntryRowProps {
  entry: VocabularyEntry;
  page?: number | null;
  onOpenWord: (wordId: number) => void;
}

export function VocabularyEntryRow({
  entry,
  page,
  onOpenWord,
}: VocabularyEntryRowProps): ReactElement {
  const { word } = entry;
  const { audioUrl } = word;
  const meaning = meaningOf(entry);
  const ownNote = ownNoteBesideMeaning(entry);
  return (
    <li className={styles["entry"]}>
      {page !== undefined && (
        <span className={styles["pageMark"]}>
          {page === null ? "" : formatPageReference(page)}
        </span>
      )}
      <div className={styles["termCell"]}>
        <button
          type="button"
          className={styles["term"]}
          onClick={() => {
            onOpenWord(word.id);
          }}
        >
          {word.term}
        </button>
        {word.phonetic !== null && (
          <span className={styles["phonetic"]}>{word.phonetic}</span>
        )}
        {audioUrl !== null && (
          <IconButton
            icon={<Icon glyph={PlayIcon} />}
            label={playLabel(word.term)}
            onClick={() => {
              playPronunciation(audioUrl);
            }}
          />
        )}
      </div>
      <div className={styles["meaningCell"]}>
        <p className={styles["meaning"]}>
          {meaning}
          <span className={styles["partOfSpeech"]}>
            {partOfSpeechText(entry)}
          </span>
        </p>
        {ownNote !== null && <p className={styles["ownNote"]}>{ownNote}</p>}
      </div>
      <div className={styles["contextCell"]}>
        {entry.line !== null && (
          <p className={styles["quote"]}>{quoted(entry.line)}</p>
        )}
        {entry.contextNote !== null && (
          <p className={styles["contextNote"]}>{entry.contextNote}</p>
        )}
      </div>
    </li>
  );
}

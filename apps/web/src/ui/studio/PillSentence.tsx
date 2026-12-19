import { CheckCircleIcon } from "@solar-icons/react/linear/check-circle";
import { FlameIcon } from "@solar-icons/react/linear/flame";
import { MoonSleepIcon } from "@solar-icons/react/linear/moon-sleep";
import type { ReactElement } from "react";
import type {
  PillSign,
  Sentence,
  SentencePart,
  SentencePill,
} from "../../language";
import { Icon, type IconGlyph } from "../Icon/Icon";
import styles from "./PillSentence.module.css";

export interface PillSentenceProps {
  sentence: Sentence;
}

const SIGNS: Readonly<Record<PillSign, IconGlyph>> = {
  streak: FlameIcon,
  done: CheckCircleIcon,
  night: MoonSleepIcon,
};

const CLOSING = /^[^\s\p{L}\p{N}]+/u;

function Pill({ part }: { part: SentencePill }): ReactElement {
  return (
    <span className={styles["pill"]} data-tone={part.tone}>
      {part.sign !== undefined && <Icon glyph={SIGNS[part.sign]} />}
      {part.pill}
    </span>
  );
}

function closingOf(part: SentencePart | undefined): string {
  return typeof part === "string" ? (CLOSING.exec(part)?.[0] ?? "") : "";
}

export function PillSentence({ sentence }: PillSentenceProps): ReactElement {
  return (
    <p className={styles["sentence"]} data-part="sentence">
      {sentence.map((part, index) => {
        if (typeof part !== "string") {
          return (
            <span key={index} className={styles["kept"]}>
              <Pill part={part} />
              {closingOf(sentence[index + 1])}
            </span>
          );
        }
        return typeof sentence[index - 1] === "object"
          ? part.replace(CLOSING, "")
          : part;
      })}
    </p>
  );
}

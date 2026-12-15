import type { ReactElement } from "react";
import type { SentenceView } from "./insights-view";
import styles from "./insights.module.css";

export interface InsightSentencesProps {
  sentences: readonly SentenceView[];
}

export function InsightSentences({
  sentences,
}: InsightSentencesProps): ReactElement {
  return (
    <div className={styles["sentences"]}>
      {sentences.map(({ title, text, said }) => (
        <section key={title} className={styles["sentence"]} aria-label={title}>
          <h2 className={styles["sentenceTitle"]}>{title}</h2>
          <p className={styles["sentenceText"]} data-said={said}>
            {text}
          </p>
        </section>
      ))}
    </div>
  );
}

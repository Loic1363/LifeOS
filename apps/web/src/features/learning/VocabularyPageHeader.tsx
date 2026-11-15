import { AltArrowLeftIcon } from "@solar-icons/react/linear/alt-arrow-left";
import type { ReactElement, ReactNode } from "react";
import { Cover, Icon } from "../../ui";
import styles from "./place-vocabulary.module.css";

export interface VocabularyPageHeaderProps {
  name: string;
  coverSrc: string | null;
  totals: string | null;
  backLabel: string;
  onBack: () => void;
  children?: ReactNode;
}

export const VOCABULARY_SUBJECT = "Vocabulary";

export function VocabularyPageHeader({
  name,
  coverSrc,
  totals,
  backLabel,
  onBack,
  children,
}: VocabularyPageHeaderProps): ReactElement {
  return (
    <header className={styles["header"]}>
      <button type="button" className={styles["back"]} onClick={onBack}>
        <Icon glyph={AltArrowLeftIcon} size="sm" />
        {backLabel}
      </button>
      <div className={styles["headerRow"]}>
        <div className={styles["identity"]}>
          <Cover title={name} src={coverSrc} size="sm" />
          <div className={styles["identityText"]}>
            <h1 className={styles["title"]}>
              {name}{" "}
              <span className={styles["subject"]}>· {VOCABULARY_SUBJECT}</span>
            </h1>
            {totals !== null && <p className={styles["totals"]}>{totals}</p>}
          </div>
        </div>
        {children !== undefined && (
          <div className={styles["toolbar"]}>{children}</div>
        )}
      </div>
    </header>
  );
}

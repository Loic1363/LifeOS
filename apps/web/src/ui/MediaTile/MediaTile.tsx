import type { ReactElement, ReactNode } from "react";
import { Cover } from "../Cover/Cover";
import styles from "./MediaTile.module.css";

export type MediaTileLayout = "shelf" | "feature" | "row";

export interface MediaTileProps {
  title: string;
  coverSrc: string | null;
  lines: readonly string[];
  layout?: MediaTileLayout;
  openLabel: string;
  onOpen: () => void;
  action?: ReactNode;
}

const COVER_SIZE = { shelf: "lg", feature: "md", row: "sm" } as const;

export function MediaTile({
  title,
  coverSrc,
  lines,
  layout = "shelf",
  openLabel,
  onOpen,
  action,
}: MediaTileProps): ReactElement {
  return (
    <article className={styles["tile"]} data-layout={layout}>
      <Cover title={title} src={coverSrc} size={COVER_SIZE[layout]} />
      <div className={styles["text"]}>
        <h3 className={styles["title"]}>
          <button
            type="button"
            className={styles["open"]}
            aria-label={openLabel}
            onClick={onOpen}
          >
            {title}
          </button>
        </h3>
        {lines.map((line) => (
          <p key={line} className={styles["line"]}>
            {line}
          </p>
        ))}
        {action !== undefined && (
          <div className={styles["action"]}>{action}</div>
        )}
      </div>
    </article>
  );
}

import type { ReactElement } from "react";
import type { AreaName } from "../../style";
import { AreaMarker } from "../AreaMarker/AreaMarker";
import styles from "./EntryCard.module.css";

export interface EntryCardLink {
  label: string;
  href: string;
}

export interface EntryCardProps {
  area?: AreaName;
  title: string;
  secondary?: string;
  lines?: readonly string[];
  empty?: string;
  link?: EntryCardLink;
  openLabel?: string;
  onOpen?: () => void;
}

const NEUTRAL_AREA = "neutral";

export function EntryCard({
  area,
  title,
  secondary,
  lines = [],
  empty,
  link,
  openLabel,
  onOpen,
}: EntryCardProps): ReactElement {
  const isEmpty = empty !== undefined;
  const details = isEmpty ? [] : [...(secondary ? [secondary] : []), ...lines];
  return (
    <article
      className={styles["card"]}
      data-area={area ?? NEUTRAL_AREA}
      data-state={isEmpty ? "empty" : "filled"}
    >
      <span className={styles["marker"]}>
        <AreaMarker area={area ?? NEUTRAL_AREA} />
      </span>
      <h3 className={styles["title"]}>
        {onOpen === undefined ? (
          title
        ) : (
          <button
            type="button"
            className={styles["open"]}
            aria-label={openLabel}
            onClick={onOpen}
          >
            {title}
          </button>
        )}
      </h3>
      {isEmpty && <p className={styles["empty"]}>{empty}</p>}
      {details.map((line) => (
        <p key={line} className={styles["secondary"]}>
          {line}
        </p>
      ))}
      {link !== undefined && (
        <a className={styles["link"]} href={link.href}>
          {link.label}
        </a>
      )}
    </article>
  );
}

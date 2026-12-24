import { useState, type ReactElement, type Ref } from "react";
import { LIST_LINES, LIST_STROKE, LIST_VIEW } from "./list-lines";
import styles from "./ListToggle.module.css";

export interface ListToggleProps {
  expanded: boolean;
  closedLabel: string;
  openLabel: string;
  ref?: Ref<HTMLButtonElement> | undefined;
  onToggle: () => void;
}

function ListLines(): ReactElement {
  return (
    <svg
      className={styles["glyph"]}
      viewBox={`0 0 ${String(LIST_VIEW)} ${String(LIST_VIEW)}`}
      strokeWidth={LIST_STROKE}
      aria-hidden="true"
      data-part="list-lines"
    >
      {LIST_LINES.map(({ name, y, from, to }) => (
        <line
          key={name}
          className={styles["line"]}
          data-line={name}
          x1={from}
          x2={to}
          y1={y}
          y2={y}
        />
      ))}
    </svg>
  );
}

export function ListToggle({
  expanded,
  closedLabel,
  openLabel,
  ref,
  onToggle,
}: ListToggleProps): ReactElement {
  const [initial] = useState(expanded);
  const [swapped, setSwapped] = useState(false);
  if (!swapped && expanded !== initial) {
    setSwapped(true);
  }
  const label = expanded ? openLabel : closedLabel;
  return (
    <button
      ref={ref}
      type="button"
      className={styles["button"]}
      data-part="list-toggle"
      aria-label={label}
      aria-expanded={expanded}
      title={label}
      onClick={onToggle}
    >
      <ListLines />
      <span className={styles["labels"]} data-swapped={swapped}>
        <span
          className={styles["label"]}
          data-shown={!expanded}
          aria-hidden="true"
        >
          {closedLabel}
        </span>
        <span
          className={styles["label"]}
          data-shown={expanded}
          aria-hidden="true"
        >
          {openLabel}
        </span>
      </span>
    </button>
  );
}

import {
  useRef,
  type CSSProperties,
  type KeyboardEvent,
  type ReactElement,
} from "react";
import styles from "./StudioSegments.module.css";

export interface Segment<Key extends string> {
  readonly key: Key;
  readonly label: string;
  readonly name: string;
}

export interface StudioSegmentsProps<Key extends string> {
  label: string;
  segments: readonly Segment<Key>[];
  chosen: Key;
  onChoose: (key: Key) => void;
}

const STEPS: Readonly<Record<string, number>> = {
  ArrowLeft: -1,
  ArrowUp: -1,
  ArrowRight: 1,
  ArrowDown: 1,
};

const CHOOSING_KEYS = new Set(["Enter", " "]);

export function nextSegmentIndex(
  key: string,
  index: number,
  count: number,
): number | null {
  if (key === "Home") {
    return 0;
  }
  if (key === "End") {
    return count - 1;
  }
  const step = STEPS[key];
  return step === undefined ? null : (index + step + count) % count;
}

export function StudioSegments<Key extends string>({
  label,
  segments,
  chosen,
  onChoose,
}: StudioSegmentsProps<Key>): ReactElement {
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const chosenIndex = Math.max(
    0,
    segments.findIndex(({ key }) => key === chosen),
  );
  const moveFrom = (index: number, event: KeyboardEvent) => {
    const segment = segments[index];
    if (CHOOSING_KEYS.has(event.key) && segment !== undefined) {
      event.preventDefault();
      onChoose(segment.key);
      return;
    }
    const next = nextSegmentIndex(event.key, index, segments.length);
    if (next === null) {
      return;
    }
    event.preventDefault();
    buttons.current[next]?.focus();
  };
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={styles["segments"]}
      data-part="segments"
      style={
        {
          "--count": String(segments.length),
          "--index": String(chosenIndex),
        } as CSSProperties
      }
    >
      <span className={styles["pill"]} aria-hidden="true" />
      {segments.map((segment, index) => (
        <button
          key={segment.key}
          ref={(button) => {
            buttons.current[index] = button;
          }}
          type="button"
          role="radio"
          className={styles["segment"]}
          aria-checked={segment.key === chosen}
          aria-label={segment.name}
          title={segment.name}
          tabIndex={index === chosenIndex ? 0 : -1}
          onClick={() => {
            onChoose(segment.key);
          }}
          onKeyDown={(event) => {
            moveFrom(index, event);
          }}
        >
          {segment.label}
        </button>
      ))}
    </div>
  );
}

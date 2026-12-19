import type { ReactElement } from "react";
import { studioDays, studioSizesPx } from "../../style";
import { useNarrowViewport } from "../AppShell/use-narrow-viewport";
import { useElementWidth } from "../GroupedList/use-element-width";
import styles from "./DayStrip.module.css";

export type DayMark =
  | { readonly kind: "dots"; readonly count: number }
  | { readonly kind: "dash" }
  | { readonly kind: "text"; readonly text: string }
  | { readonly kind: "none" };

export interface StripDay {
  readonly key: string;
  readonly weekday: string;
  readonly number: string;
  readonly mark: DayMark;
  readonly reading: string;
}

export interface DayStripProps {
  label: string;
  days: readonly StripDay[];
  chosen: string;
  onChoose: (key: string) => void;
}

const MOST_DOTS = 5;

function Mark({ mark }: { mark: DayMark }): ReactElement | null {
  switch (mark.kind) {
    case "dots":
      return (
        <>
          {Array.from(
            { length: Math.min(mark.count, MOST_DOTS) },
            (_, index) => (
              <span key={index} className={styles["dot"]} data-part="dot" />
            ),
          )}
        </>
      );
    case "dash":
      return <span className={styles["dash"]} data-part="dash" />;
    case "text":
      return <>{mark.text}</>;
    case "none":
      return null;
  }
}

export function shownDays(
  days: readonly StripDay[],
  chosen: string,
  count: number,
): readonly StripDay[] {
  const index = days.findIndex((day) => day.key === chosen);
  const recent = Math.max(0, days.length - count);
  const start = index === -1 ? recent : Math.min(recent, index);
  return days.slice(start, start + count);
}

export function DayStrip({
  label,
  days,
  chosen,
  onChoose,
}: DayStripProps): ReactElement {
  const [strip, width] = useElementWidth();
  const onPhone = useNarrowViewport();
  const tight = onPhone || (width > 0 && width < studioSizesPx.fullStrip);
  const shown = shownDays(
    days,
    chosen,
    tight ? studioDays.short : studioDays.full,
  );
  return (
    <div
      ref={strip}
      className={styles["strip"]}
      role="group"
      aria-label={label}
    >
      {shown.map((day) => (
        <button
          key={day.key}
          type="button"
          className={styles["day"]}
          aria-label={day.reading}
          aria-pressed={day.key === chosen}
          onClick={() => {
            onChoose(day.key);
          }}
        >
          <span>{day.weekday}</span>
          <span className={styles["number"]}>{day.number}</span>
          <span className={styles["mark"]}>
            <Mark mark={day.mark} />
          </span>
        </button>
      ))}
    </div>
  );
}

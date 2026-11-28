import type {
  AlcoholFreeStretchResponse,
  CalendarDateText,
} from "@lifeos/contracts";
import type { ReactElement } from "react";
import {
  AreaMarker,
  LinkButton,
  StretchTimer,
  type StretchTimerSize,
} from "../../ui";
import {
  ALCOHOL_FREE_LABEL,
  LONGEST_STRETCH_LABEL,
  alcoholFreeView,
} from "./alcohol-free";
import { NO_VALUE } from "./day-kpis";
import styles from "./today.module.css";
import { useTickingClock } from "./use-ticking-clock";

export interface AlcoholFreeTimerProps {
  stretch: AlcoholFreeStretchResponse | undefined;
  now: () => Date;
  size?: StretchTimerSize;
  onEditLastDrink?: (day: CalendarDateText) => void;
}

export const EDIT_LAST_DRINK = "Edit last drink";

export function AlcoholFreeTimer({
  stretch,
  now,
  size = "regular",
  onEditLastDrink,
}: AlcoholFreeTimerProps): ReactElement {
  const view = alcoholFreeView(stretch, useTickingClock(now));
  const lastDrinkDay =
    stretch?.state === "counting"
      ? (stretch.lastDrinkDay ?? undefined)
      : undefined;
  return (
    <div className={styles["timerBlock"]} data-size={size}>
      <h3 className={styles["timerLabel"]}>
        <AreaMarker area="drinks" />
        {ALCOHOL_FREE_LABEL}
      </h3>
      {view.state === "counting" ? (
        <>
          <StretchTimer label={view.reading} slots={view.slots} size={size} />
          {view.origin !== null && (
            <p className={styles["timerOrigin"]}>{view.origin}</p>
          )}
          <p className={styles["longest"]}>
            <span>
              {LONGEST_STRETCH_LABEL}{" "}
              <span className={styles["longestDuration"]}>
                {view.longest.duration}
              </span>
            </span>
            <span>{view.longest.dates}</span>
          </p>
          {onEditLastDrink !== undefined && lastDrinkDay !== undefined && (
            <p className={styles["timerAction"]}>
              <LinkButton
                onClick={() => {
                  onEditLastDrink(lastDrinkDay);
                }}
              >
                {EDIT_LAST_DRINK}
              </LinkButton>
            </p>
          )}
        </>
      ) : (
        <p className={styles["timerEmpty"]}>
          {view.state === "loading" ? NO_VALUE : view.message}
        </p>
      )}
    </div>
  );
}

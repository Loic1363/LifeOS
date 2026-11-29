import type { CalendarDateText, PlanDayResponse } from "@lifeos/contracts";
import type { ReactElement } from "react";
import { toLocalDate, usePlanDay } from "../../data";
import { formatDate } from "../../style";
import { LinkButton, PlanTile } from "../../ui";
import { OccurrenceActions } from "../plans/OccurrenceActions";
import {
  stateLabelOf,
  tileDetailOf,
  tileValueOf,
  toneOf,
} from "../plans/occurrence-view";
import styles from "../plans/plans.module.css";
import { useDayRowArrangement } from "./use-day-row-arrangement";

export interface TodayPlansProps {
  day: CalendarDateText | undefined;
  onOpenPlans?: (() => void) | undefined;
  onStartRoutine?: ((routineId: number) => void) | undefined;
}

export const TODAY_PLANS_TITLE = "Today's plans";
export const DAY_PLANS_TITLE = "Plans of the day";
export const NOTHING_PLANNED_TODAY = "Nothing planned today";
export const NOTHING_PLANNED_THAT_DAY = "Nothing was planned that day";

const SEPARATOR = " · ";

export function nothingPlannedLine(plans: PlanDayResponse): string {
  if (plans.date !== plans.today) {
    return NOTHING_PLANNED_THAT_DAY;
  }
  const { next } = plans;
  return next === null
    ? NOTHING_PLANNED_TODAY
    : `${NOTHING_PLANNED_TODAY}${SEPARATOR}next: ${next.title} on ${formatDate(toLocalDate(next.plannedOn))}`;
}

export function TodayPlans({
  day,
  onOpenPlans,
  onStartRoutine,
}: TodayPlansProps): ReactElement | null {
  const plans = usePlanDay(day);
  const arrangement = useDayRowArrangement();
  const { data } = plans;
  if (data === undefined || data.date !== day || !data.hasPlans) {
    return null;
  }
  const onToday = data.date === data.today;
  return (
    <section
      className={styles["todaySection"]}
      aria-labelledby="today-plans-label"
      data-surface="plain"
    >
      <div className={styles["todayHead"]}>
        <h2 id="today-plans-label" className={styles["todayTitle"]}>
          {onToday ? TODAY_PLANS_TITLE : DAY_PLANS_TITLE}
        </h2>
        {onOpenPlans !== undefined && (
          <span className={styles["todayLink"]}>
            <LinkButton onClick={onOpenPlans}>All plans</LinkButton>
          </span>
        )}
      </div>
      {data.items.length === 0 ? (
        <p className={styles["todayNothing"]}>{nothingPlannedLine(data)}</p>
      ) : (
        <ul
          className={styles["todayTiles"]}
          data-arrangement={arrangement}
          aria-label="Plans"
        >
          {data.items.map((item) => (
            <li
              key={`${String(item.planId)}@${item.dueOn}`}
              className={styles["todayTile"]}
            >
              <PlanTile
                tone={toneOf(item)}
                title={item.title}
                value={tileValueOf(item, data.today)}
                {...(tileDetailOf(item) === undefined
                  ? {}
                  : { detail: tileDetailOf(item) ?? "" })}
                state={item.state}
                stateLabel={stateLabelOf(item)}
                flagged={item.overdueSince !== null || item.state === "missed"}
                actions={
                  <OccurrenceActions
                    occurrence={item}
                    today={data.today}
                    onStartRoutine={onStartRoutine}
                  />
                }
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

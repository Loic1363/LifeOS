import type { CalendarDateText, PlanPeriod } from "@lifeos/contracts";
import { AddIcon } from "@solar-icons/react/linear/add";
import type { ReactElement } from "react";
import { toLocalDate } from "../../data";
import { formatLongDate } from "../../style";
import { AreaMarker, Button, Icon, ProgressTrack, StateMark } from "../../ui";
import {
  OccurrenceActions,
  type ActionsLayout,
} from "../plans/OccurrenceActions";
import { periodProgress, periodWords } from "../plans/plan-view";
import {
  periodTone,
  type DayDetail,
  type DayItem,
  type EntryGroup,
} from "./calendar-day-model";
import styles from "./day-details.module.css";

export interface DayDetailsProps {
  detail: DayDetail;
  today: CalendarDateText;
  layout?: ActionsLayout;
  onNewEvent: () => void;
  onNewRoutine: () => void;
  onOpenEvent: (eventId: number) => void;
}

export const NOTHING_THAT_DAY = "Nothing on this day.";
export const NEW_EVENT = "New event";
export const NEW_ROUTINE = "New routine";
export const WEIGHT = "Weight";
export const ANY_DAY = "On any day";

export const GROUP_TITLES: Readonly<Record<EntryGroup, string>> = {
  routine: "Routines",
  event: "Events",
  outing: "Outings",
  activity: "Workouts and runs",
};

function dayTitle(day: CalendarDateText): string {
  return formatLongDate(toLocalDate(day));
}

function ItemRow({
  item,
  day,
  today,
  layout,
  onOpenEvent,
}: {
  item: DayItem;
  day: CalendarDateText;
  today: CalendarDateText;
  layout: ActionsLayout;
  onOpenEvent: (eventId: number) => void;
}): ReactElement {
  const { occurrence } = item;
  const { eventId } = occurrence;
  return (
    <li
      className={styles["row"]}
      data-state={item.state}
      aria-label={item.label}
    >
      <span className={styles["rowMark"]}>
        <AreaMarker area={item.tone} />
        {item.state !== undefined && <StateMark state={item.state} size="sm" />}
      </span>
      <span className={styles["rowText"]}>
        {eventId === null ? (
          <span className={styles["rowTitle"]}>{item.title}</span>
        ) : (
          <button
            type="button"
            className={styles["rowLink"]}
            aria-label={`Edit ${item.title}`}
            onClick={() => {
              onOpenEvent(eventId);
            }}
          >
            {item.title}
          </button>
        )}
        <span className={styles["rowDetail"]}>{item.detail}</span>
      </span>
      {occurrence.plan !== null && (
        <span className={styles["rowActions"]}>
          <OccurrenceActions
            occurrence={occurrence.plan}
            today={today}
            onDay={day}
            layout={layout}
          />
        </span>
      )}
    </li>
  );
}

function PeriodRow({
  period,
  day,
  today,
  layout,
}: {
  period: PlanPeriod;
  day: CalendarDateText;
  today: CalendarDateText;
  layout: ActionsLayout;
}): ReactElement {
  const progress = periodProgress(period);
  return (
    <li
      className={styles["row"]}
      data-standing={period.standing}
      aria-label={`${period.title}, ${progress}`}
    >
      <span className={styles["rowMark"]}>
        <AreaMarker area={periodTone(period)} />
      </span>
      <span className={styles["rowText"]}>
        <span className={styles["rowTitle"]}>{period.title}</span>
        <span className={styles["rowDetail"]}>
          {periodWords(period, today)}: {progress}
        </span>
        <ProgressTrack
          fraction={
            period.target === 0
              ? null
              : Math.min(1, period.amount / period.target)
          }
          valueText={progress}
          label={`Progress of ${period.title}`}
        />
      </span>
      {period.toActOn !== null && (
        <span className={styles["rowActions"]}>
          <OccurrenceActions
            occurrence={period.toActOn}
            today={today}
            onDay={day}
            layout={layout}
          />
        </span>
      )}
    </li>
  );
}

export function DayDetails({
  detail,
  today,
  layout = "full",
  onNewEvent,
  onNewRoutine,
  onOpenEvent,
}: DayDetailsProps): ReactElement {
  const { day, groups, periods, weight } = detail;
  const empty = groups.length === 0 && periods.length === 0 && weight === null;
  return (
    <div className={styles["details"]}>
      <div className={styles["create"]}>
        <Button icon={<Icon glyph={AddIcon} />} onClick={onNewEvent}>
          {NEW_EVENT}
        </Button>
        <Button icon={<Icon glyph={AddIcon} />} onClick={onNewRoutine}>
          {NEW_ROUTINE}
        </Button>
      </div>
      {empty && <p className={styles["empty"]}>{NOTHING_THAT_DAY}</p>}
      {groups.map(({ group, items }) => (
        <section
          key={group}
          className={styles["group"]}
          aria-label={`${GROUP_TITLES[group]} on ${dayTitle(day)}`}
        >
          <h3 className={styles["groupTitle"]}>{GROUP_TITLES[group]}</h3>
          <ul className={styles["rows"]}>
            {items.map((item) => (
              <ItemRow
                key={item.key}
                item={item}
                day={day}
                today={today}
                layout={layout}
                onOpenEvent={onOpenEvent}
              />
            ))}
          </ul>
        </section>
      ))}
      {periods.length > 0 && (
        <section className={styles["group"]} aria-label={ANY_DAY}>
          <h3 className={styles["groupTitle"]}>{ANY_DAY}</h3>
          <ul className={styles["rows"]}>
            {periods.map((period) => (
              <PeriodRow
                key={`${String(period.planId)}@${period.to}`}
                period={period}
                day={day}
                today={today}
                layout={layout}
              />
            ))}
          </ul>
        </section>
      )}
      {weight !== null && (
        <section className={styles["group"]} aria-label={WEIGHT}>
          <h3 className={styles["groupTitle"]}>{WEIGHT}</h3>
          <p className={styles["weight"]}>{weight}</p>
        </section>
      )}
    </div>
  );
}

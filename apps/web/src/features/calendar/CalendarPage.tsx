import type { CalendarDateText } from "@lifeos/contracts";
import { AddIcon } from "@solar-icons/react/linear/add";
import { AltArrowLeftIcon } from "@solar-icons/react/linear/alt-arrow-left";
import { AltArrowRightIcon } from "@solar-icons/react/linear/alt-arrow-right";
import { CalendarIcon } from "@solar-icons/react/linear/calendar";
import { useState, type ReactElement } from "react";
import {
  brusselsMoment,
  toLocalDate,
  useCalendarActions,
  useCalendars,
  useOccurrences,
  useWeights,
} from "../../data";
import { formatLongDate } from "../../style";
import {
  AlertBanner,
  Button,
  Icon,
  MonthGrid,
  PillButton,
  PillGroup,
  PillLabel,
  PillMenu,
  SidePanel,
  StatusChip,
  Switch,
  WeekList,
  useNarrowViewport,
} from "../../ui";
import { useNow } from "../garmin/use-now";
import { PlanPanel } from "../plans/PlanPanel";
import {
  dayDetail,
  monthModel,
  weekModel,
  type CalendarFacts,
} from "./calendar-day-model";
import { ROUTINES, directoryOf } from "./calendar-directory";
import styles from "./calendar-page.module.css";
import { useCalendarPanel } from "./CalendarPanelProvider";
import {
  VIEW_OPTIONS,
  rangeLabel,
  shiftedDate,
  viewRange,
  type CalendarView,
} from "./calendar-view";
import { DayDetails } from "./DayDetails";
import detailStyles from "./day-details.module.css";
import { newEventDraft } from "./event-draft";
import { EventPanel, type EventPanelTarget } from "./EventPanel";
import { useRoutinesFilter } from "./routines-filter";

export interface CalendarPageProps {
  view: CalendarView;
  date: CalendarDateText | null;
  openDay: CalendarDateText | null;
  onNavigate: (
    view: CalendarView,
    date: CalendarDateText,
    openDay: CalendarDateText | null,
  ) => void;
}

export const ROUTINES_HIDDEN_NOTE = "Routines hidden";
export const PERIODS_HEADING = "On any day";
export const NOTHING_PLANNED = "Nothing";

const NOW_REFRESH_MILLISECONDS = 60_000;
const DAYS_PER_WEEK = 7;

function weekdayOf(day: CalendarDateText): number {
  const weekday = toLocalDate(day).getDay();
  return weekday === 0 ? DAYS_PER_WEEK : weekday;
}

export function CalendarPage({
  view,
  date,
  openDay,
  onNavigate,
}: CalendarPageProps): ReactElement {
  const narrow = useNarrowViewport();
  const now = brusselsMoment(useNow(NOW_REFRESH_MILLISECONDS));
  const shownDate = date ?? now.date;
  const range = viewRange(view, shownDate);
  const span = { from: range.from, to: range.to };
  const calendars = useCalendars();
  const occurrences = useOccurrences(span);
  const weights = useWeights(
    range.from > now.date
      ? undefined
      : { from: range.from, to: range.to < now.date ? range.to : now.date },
  );
  const actions = useCalendarActions();
  const calendarPanel = useCalendarPanel();
  const [routinesShown, showRoutines] = useRoutinesFilter();
  const [eventPanel, setEventPanel] = useState<EventPanelTarget | null>(null);
  const [routineWeekday, setRoutineWeekday] = useState<number | null>(null);

  const ownCalendars = calendars.data?.calendars ?? [];
  const loadFailed = calendars.isError || occurrences.isError;
  const facts: CalendarFacts = {
    occurrences: occurrences.data?.occurrences ?? [],
    periods: occurrences.data?.periods ?? [],
    weights: weights.data?.weights ?? [],
    directory: directoryOf(calendars.data),
    today: now.date,
    routinesShown,
  };
  const listsTheDayInPlace = narrow && view === "month";
  const dayInRange = (day: CalendarDateText): boolean =>
    range.days.includes(day);
  const selectedDay = listsTheDayInPlace
    ? (openDay ?? (dayInRange(now.date) ? now.date : shownDate))
    : openDay;
  const opening = {
    selectedDay,
    onOpenDay: (day: CalendarDateText): void => {
      onNavigate(view, shownDate, day);
    },
  };

  const newEvent = (day: CalendarDateText): void => {
    if (calendars.data === undefined) {
      return;
    }
    const calendar =
      ownCalendars.find((candidate) => candidate.isDefault) ?? ownCalendars[0];
    if (calendar === undefined) {
      calendarPanel.openNew();
      return;
    }
    setEventPanel({
      kind: "new",
      draft: newEventDraft({ date: day, minute: null }, calendar.id),
    });
  };

  const retryLoading = (): void => {
    void calendars.refetch();
    void occurrences.refetch();
  };

  const dayToCreateOn =
    selectedDay ?? (dayInRange(now.date) ? now.date : shownDate);
  const details =
    selectedDay === null ? null : (
      <DayDetails
        detail={dayDetail(facts, selectedDay)}
        today={now.date}
        layout={narrow ? "compact" : "full"}
        onNewEvent={() => {
          newEvent(selectedDay);
        }}
        onNewRoutine={() => {
          setRoutineWeekday(weekdayOf(selectedDay));
        }}
        onOpenEvent={(eventId) => {
          setEventPanel({ kind: "edit", eventId });
        }}
      />
    );
  const formOpen = eventPanel !== null || routineWeekday !== null;
  const month = monthModel(shownDate, range.days, facts, opening);
  const week = weekModel(range.days, facts, opening);

  return (
    <div className={styles["page"]}>
      <div className={styles["toolbar"]}>
        <h1 className={styles["heading"]}>Calendar</h1>
        <PillMenu
          label="View"
          value={view}
          options={VIEW_OPTIONS}
          icon={<Icon glyph={CalendarIcon} />}
          onChange={(chosen) => {
            onNavigate(chosen, shownDate, null);
          }}
        />
        <div className={styles["period"]}>
          <PillGroup label="Period">
            <PillButton
              label="Previous"
              icon={<Icon glyph={AltArrowLeftIcon} />}
              onClick={() => {
                onNavigate(view, shiftedDate(view, shownDate, -1), null);
              }}
            />
            <PillLabel text={rangeLabel(view, shownDate)} />
            <PillButton
              label="Next"
              icon={<Icon glyph={AltArrowRightIcon} />}
              onClick={() => {
                onNavigate(view, shiftedDate(view, shownDate, 1), null);
              }}
            />
            <PillButton
              label="Go to today"
              text="Today"
              onClick={() => {
                onNavigate(view, now.date, null);
              }}
            />
          </PillGroup>
        </div>
        <div className={styles["filter"]}>
          <Switch
            label={ROUTINES}
            checked={routinesShown}
            onChange={showRoutines}
          />
          {!routinesShown && (
            <StatusChip tone="warning">{ROUTINES_HIDDEN_NOTE}</StatusChip>
          )}
        </div>
        <div className={styles["actions"]}>
          {!narrow && (
            <Button
              icon={<Icon glyph={AddIcon} />}
              onClick={() => {
                setRoutineWeekday(weekdayOf(dayToCreateOn));
              }}
            >
              New routine
            </Button>
          )}
          <Button
            variant="primary"
            icon={<Icon glyph={AddIcon} />}
            disabled={calendars.data === undefined}
            onClick={() => {
              newEvent(dayToCreateOn);
            }}
          >
            New event
          </Button>
        </div>
      </div>

      {loadFailed && (
        <div className={styles["banner"]}>
          <AlertBanner
            message="Couldn't load the calendar"
            action={{ label: "Retry", onClick: retryLoading }}
          />
        </div>
      )}

      {view === "month" ? (
        <MonthGrid
          weekdays={month.weekdays}
          weeks={month.weeks}
          periodsHeading={PERIODS_HEADING}
          compact={narrow}
        />
      ) : (
        <WeekList
          days={week.days}
          periods={week.periods}
          periodsHeading={PERIODS_HEADING}
          emptyDay={NOTHING_PLANNED}
          compact={narrow}
        />
      )}

      {listsTheDayInPlace && selectedDay !== null && (
        <section
          className={detailStyles["inline"]}
          aria-label={formatLongDate(toLocalDate(selectedDay))}
        >
          <h2 className={detailStyles["inlineTitle"]}>
            {formatLongDate(toLocalDate(selectedDay))}
          </h2>
          {details}
        </section>
      )}

      {!listsTheDayInPlace && selectedDay !== null && !formOpen && (
        <SidePanel
          open
          label={formatLongDate(toLocalDate(selectedDay))}
          closeLabel="Close the day"
          onClose={() => {
            onNavigate(view, shownDate, null);
          }}
          header={
            <h2 className={detailStyles["panelTitle"]}>
              {formatLongDate(toLocalDate(selectedDay))}
            </h2>
          }
        >
          {details}
        </SidePanel>
      )}

      {eventPanel !== null && (
        <EventPanel
          key={eventPanel.kind === "edit" ? eventPanel.eventId : "new"}
          target={eventPanel}
          calendars={ownCalendars}
          actions={actions}
          onClose={() => {
            setEventPanel(null);
          }}
        />
      )}

      {routineWeekday !== null && (
        <PlanPanel
          plan={null}
          today={now.date}
          weekday={routineWeekday}
          onClose={() => {
            setRoutineWeekday(null);
          }}
        />
      )}
    </div>
  );
}

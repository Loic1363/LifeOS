import type { CalendarDateText, Occurrence } from "@lifeos/contracts";
import { AddIcon } from "@solar-icons/react/linear/add";
import { AltArrowLeftIcon } from "@solar-icons/react/linear/alt-arrow-left";
import { AltArrowRightIcon } from "@solar-icons/react/linear/alt-arrow-right";
import { CalendarIcon } from "@solar-icons/react/linear/calendar";
import { useState, type ReactElement } from "react";
import {
  brusselsMoment,
  useCalendarActions,
  useCalendars,
  useOccurrences,
} from "../../data";
import {
  AlertBanner,
  Button,
  EventDetailCard,
  Icon,
  MonthGrid,
  PillButton,
  PillGroup,
  PillLabel,
  PillMenu,
  TimeGrid,
  useNarrowViewport,
  type AnchorBox,
} from "../../ui";
import { useNow } from "../garmin/use-now";
import { directoryOf } from "./calendar-directory";
import { monthGridModel, timeGridModel } from "./calendar-grid-model";
import styles from "./calendar-page.module.css";
import { useCalendarPanel } from "./CalendarPanelProvider";
import {
  rangeLabel,
  shiftedDate,
  viewOptions,
  viewRange,
  type CalendarView,
} from "./calendar-view";
import {
  DEFAULT_START_MINUTE,
  LAST_START_MINUTE,
  newEventDraft,
  type EventStart,
} from "./event-draft";
import { MINUTES_PER_HOUR } from "./event-layout";
import { EventPanel, type EventPanelTarget } from "./EventPanel";
import { OccurrenceActions } from "../plans/OccurrenceActions";
import { occurrenceDetail } from "./occurrence-detail";

export interface CalendarPageProps {
  view: CalendarView;
  date: CalendarDateText | null;
  onNavigate: (view: CalendarView, date: CalendarDateText) => void;
}

interface OpenDetail {
  readonly occurrence: Occurrence;
  readonly anchor: AnchorBox;
}

const NOW_REFRESH_MILLISECONDS = 60_000;

function anchorBoxOf(element: HTMLElement): AnchorBox {
  const { top, left, right } = element.getBoundingClientRect();
  return { top, left, right };
}

export function CalendarPage({
  view,
  date,
  onNavigate,
}: CalendarPageProps): ReactElement {
  const narrow = useNarrowViewport();
  const now = brusselsMoment(useNow(NOW_REFRESH_MILLISECONDS));
  const shownDate = date ?? now.date;
  const range = viewRange(view, shownDate);
  const calendars = useCalendars();
  const occurrences = useOccurrences({ from: range.from, to: range.to });
  const actions = useCalendarActions();
  const calendarPanel = useCalendarPanel();
  const [panel, setPanel] = useState<EventPanelTarget | null>(null);
  const [detail, setDetail] = useState<OpenDetail | null>(null);

  const ownCalendars = calendars.data?.calendars ?? [];
  const directory = directoryOf(calendars.data);
  const listed = occurrences.data?.occurrences ?? [];
  const loadFailed = calendars.isError || occurrences.isError;

  const create = (start: EventStart): void => {
    if (calendars.data === undefined) {
      return;
    }
    setDetail(null);
    const calendar =
      ownCalendars.find((candidate) => candidate.isDefault) ?? ownCalendars[0];
    if (calendar === undefined) {
      calendarPanel.openNew();
      return;
    }
    setPanel({ kind: "new", draft: newEventDraft(start, calendar.id) });
  };

  const createFromToolbar = (): void => {
    const onShownToday = range.days.includes(now.date);
    const nextHour = Math.min(
      LAST_START_MINUTE,
      (Math.floor(now.minute / MINUTES_PER_HOUR) + 1) * MINUTES_PER_HOUR,
    );
    create(
      onShownToday
        ? { date: now.date, minute: nextHour }
        : {
            date: view === "month" ? shownDate : range.from,
            minute: DEFAULT_START_MINUTE,
          },
    );
  };

  const open = (occurrence: Occurrence, anchor: HTMLElement): void => {
    if (occurrence.eventId === null) {
      setDetail({ occurrence, anchor: anchorBoxOf(anchor) });
      return;
    }
    setDetail(null);
    setPanel({ kind: "edit", eventId: occurrence.eventId });
  };

  const openDay = (day: CalendarDateText): void => {
    onNavigate("day", day);
  };

  const retryLoading = (): void => {
    void calendars.refetch();
    void occurrences.refetch();
  };

  const shownDetail =
    detail === null ? null : occurrenceDetail(detail.occurrence, directory);

  return (
    <div className={styles["page"]}>
      <div className={styles["toolbar"]}>
        <h1 className={styles["heading"]}>Calendar</h1>
        <PillMenu
          label="View"
          value={view}
          options={viewOptions(narrow)}
          icon={<Icon glyph={CalendarIcon} />}
          onChange={(chosen) => {
            onNavigate(chosen, shownDate);
          }}
        />
        <div className={styles["period"]}>
          <PillGroup label="Period">
            <PillButton
              label="Previous"
              icon={<Icon glyph={AltArrowLeftIcon} />}
              onClick={() => {
                onNavigate(view, shiftedDate(view, shownDate, -1));
              }}
            />
            <PillLabel text={rangeLabel(view, shownDate)} />
            <PillButton
              label="Next"
              icon={<Icon glyph={AltArrowRightIcon} />}
              onClick={() => {
                onNavigate(view, shiftedDate(view, shownDate, 1));
              }}
            />
            <PillButton
              label="Go to today"
              text="Today"
              onClick={() => {
                onNavigate(view, now.date);
              }}
            />
          </PillGroup>
        </div>
        <div className={styles["actions"]}>
          <Button
            variant="primary"
            icon={<Icon glyph={AddIcon} />}
            disabled={calendars.data === undefined}
            onClick={createFromToolbar}
          >
            New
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
          {...monthGridModel({
            date: shownDate,
            days: range.days,
            occurrences: listed,
            directory,
            today: now.date,
            onOpen: open,
            onOpenDay: openDay,
            onCreate: (day) => {
              create({ date: day, minute: null });
            },
            foldPlans: !narrow,
          })}
          compact={narrow}
        />
      ) : (
        <TimeGrid
          key={view}
          {...timeGridModel({
            days: range.days,
            occurrences: listed,
            directory,
            now,
            onOpen: open,
            onOpenDay: openDay,
          })}
          compact={narrow}
          onCreate={(day, minute) => {
            create({ date: day, minute });
          }}
        />
      )}

      {detail !== null && shownDetail !== null && (
        <EventDetailCard
          anchor={detail.anchor}
          {...shownDetail}
          {...(detail.occurrence.plan === null
            ? {}
            : {
                actions: (
                  <OccurrenceActions
                    occurrence={detail.occurrence.plan}
                    today={now.date}
                    onActed={() => {
                      setDetail(null);
                    }}
                  />
                ),
              })}
          onClose={() => {
            setDetail(null);
          }}
        />
      )}

      {panel !== null && (
        <EventPanel
          key={panel.kind === "edit" ? panel.eventId : "new"}
          target={panel}
          calendars={ownCalendars}
          actions={actions}
          onClose={() => {
            setPanel(null);
          }}
        />
      )}
    </div>
  );
}

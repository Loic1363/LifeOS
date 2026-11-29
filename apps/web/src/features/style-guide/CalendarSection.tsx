import { AddIcon } from "@solar-icons/react/linear/add";
import { CalendarIcon } from "@solar-icons/react/linear/calendar";
import { Pen2Icon } from "@solar-icons/react/linear/pen-2";
import { useState, type ReactElement } from "react";
import {
  ColorSwatches,
  Icon,
  MonthGrid,
  PillMenu,
  SidebarCalendarItem,
  SidebarSection,
  Switch,
  TimeField,
  TimeGrid,
  type CalendarTone,
  type MonthCell,
  type MonthWeek,
  type TimeGridBar,
  type TimeGridBlock,
  type TimeGridDay,
} from "../../ui";
import { GuideGroup, GuideSection, TokenCaption } from "./guide-layout";
import { useGuideTokens } from "./guide-tokens";
import styles from "./style-guide.module.css";

const ignore = (): void => undefined;

const SAMPLE_SOURCES = [
  { key: "holidays", label: "Belgian holidays", tone: "neutral" },
  { key: "runs", label: "Runs", tone: "activity" },
  { key: "outings", label: "Outings", tone: "social" },
] as const;

const SAMPLE_SOURCES_SHOWN: Readonly<
  Record<(typeof SAMPLE_SOURCES)[number]["key"], boolean>
> = { holidays: true, runs: true, outings: false };

const VIEWS = [
  { value: "day", label: "Day" },
  { value: "workWeek", label: "Work week" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
] as const;

type SampleView = (typeof VIEWS)[number]["value"];

const COLORS: readonly { value: CalendarTone; label: string }[] = [
  { value: "body", label: "Orange" },
  { value: "sleep", label: "Violet" },
  { value: "activity", label: "Green" },
  { value: "heart", label: "Purple" },
  { value: "drinks", label: "Blue" },
  { value: "social", label: "Pink" },
  { value: "neutral", label: "Grey" },
];

function block(
  key: string,
  tone: CalendarTone,
  title: string,
  time: string,
  startHours: number,
  lengthHours: number,
  placement: Partial<TimeGridBlock> = {},
): TimeGridBlock {
  return {
    key,
    tone,
    title,
    time,
    label: `${title}, ${time}`,
    startHours,
    lengthHours,
    lane: 0,
    lanes: 1,
    density: lengthHours >= 1.5 ? "tall" : "regular",
    onOpen: ignore,
    ...placement,
  };
}

const SAMPLE_DAYS: readonly TimeGridDay[] = [
  {
    key: "2026-11-11",
    heading: "Wed 11",
    label: "Wed 11 Nov",
    today: false,
    blocks: [
      block("yoga", "sleep", "Yoga", "07:00–08:00", 7, 1),
      block("run", "activity", "Run", "08:30–09:14", 8.5, 0.73, {
        density: "line",
      }),
      block("plan-done", "gym", "Home routine", "10:00–11:00", 10, 1, {
        mark: "done",
        markLabel: "Done",
      }),
      block("plan-declined", "home", "Vacuum", "11:30–12:30", 11.5, 1, {
        mark: "declined",
        markLabel: "Declined",
      }),
    ],
    busyHours: new Set([7, 8, 9, 10, 11, 12]),
  },
  {
    key: "2026-11-12",
    heading: "Thu 12",
    label: "Thu 12 Nov",
    today: true,
    blocks: [
      block("visit", "drinks", "Site visit", "09:00–11:00", 9, 2, {
        lanes: 2,
      }),
      block("call", "drinks", "Supplier call", "10:00–10:30", 10, 0.5, {
        lane: 1,
        lanes: 2,
        density: "line",
      }),
      block("dinner", "social", "Dinner with Anne", "11:30–12:30", 11.5, 1),
    ],
    busyHours: new Set([9, 10, 11, 12]),
    nowHours: 8.7,
  },
];

const SAMPLE_BARS: readonly TimeGridBar[] = [
  {
    key: "plan-missed",
    tone: "home",
    mark: "missed",
    markLabel: "Missed",
    title: "Change the sheets",
    label: "Change the sheets, all day, missed",
    column: 0,
    span: 1,
    lane: 1,
    continuesBefore: false,
    continuesAfter: false,
    onOpen: ignore,
  },
  {
    key: "plan-postponed",
    tone: "home",
    mark: "postponed",
    markLabel: "Postponed",
    title: "Clean",
    label: "Clean, all day, postponed",
    column: 1,
    span: 1,
    lane: 1,
    continuesBefore: false,
    continuesAfter: false,
    onOpen: ignore,
  },
  {
    key: "holiday",
    tone: "neutral",
    title: "Armistice Day",
    label: "Armistice Day, all day",
    column: 0,
    span: 1,
    lane: 0,
    continuesBefore: false,
    continuesAfter: false,
    onOpen: ignore,
  },
  {
    key: "trip",
    tone: "sleep",
    title: "Weekend in the Ardennes",
    label: "Weekend in the Ardennes, all day",
    column: 1,
    span: 1,
    lane: 0,
    continuesBefore: false,
    continuesAfter: true,
    onOpen: ignore,
  },
];

function monthCell(day: number, lines: MonthCell["lines"] = []): MonthCell {
  return {
    key: `2026-11-${String(day)}`,
    dayNumber: String(day),
    label: `${String(day)} Nov`,
    outside: false,
    today: day === 12,
    lines,
    onOpenDay: ignore,
    onCreate: ignore,
  };
}

const SAMPLE_WEEK: MonthWeek = {
  key: "2026-11-09",
  cells: [
    monthCell(9, [
      {
        key: "meeting",
        tone: "drinks",
        title: "Team meeting",
        time: "10:00",
        label: "Team meeting, 10:00",
        onOpen: ignore,
      },
    ]),
    monthCell(10),
    monthCell(11),
    monthCell(
      12,
      ["Site visit", "Supplier call", "Budget review", "Gym"].map(
        (title, index) => ({
          key: title,
          tone: index === 3 ? ("sleep" as const) : ("drinks" as const),
          title,
          time: `${String(13 + index)}:00`,
          label: `${title}, ${String(13 + index)}:00`,
          onOpen: ignore,
        }),
      ),
    ),
    monthCell(13),
    monthCell(14),
    { ...monthCell(15), outside: true },
  ],
  bars: [
    {
      key: "conference",
      tone: "drinks",
      title: "Conference",
      label: "Conference, all day",
      column: 0,
      span: 2,
      lane: 0,
      continuesBefore: true,
      continuesAfter: false,
      onOpen: ignore,
    },
    {
      key: "holiday",
      tone: "neutral",
      title: "Armistice Day",
      label: "Armistice Day, all day",
      column: 2,
      span: 1,
      lane: 0,
      continuesBefore: false,
      continuesAfter: false,
      onOpen: ignore,
    },
    {
      key: "weekend",
      tone: "sleep",
      title: "Weekend in the Ardennes",
      label: "Weekend in the Ardennes, all day",
      column: 4,
      span: 3,
      lane: 0,
      continuesBefore: false,
      continuesAfter: false,
      onOpen: ignore,
    },
  ],
};

export function CalendarSection(): ReactElement {
  const tokensStartingWith = useGuideTokens();
  const [view, setView] = useState<SampleView>("week");
  const [color, setColor] = useState<CalendarTone>("sleep");
  const [visible, setVisible] = useState(true);
  const [shown, setShown] = useState(SAMPLE_SOURCES_SHOWN);
  const [start, setStart] = useState("14:00");
  return (
    <GuideSection
      title="Calendar"
      description="The week grid of the primary reference: 80 px hours on 24 hours, hatched free hours, tinted cards with a coloured edge and a square, all-day bars, a line for the current time. Calendars use the six area colour sets and a neutral one."
    >
      <GuideGroup label="View menu · colour swatches · calendars of the sidebar, with the add action beside the heading and a pen on each row">
        <div className={styles["row"]}>
          <PillMenu
            label="View"
            value={view}
            options={VIEWS}
            icon={<Icon glyph={CalendarIcon} />}
            onChange={setView}
          />
          <ColorSwatches
            label="Sample colour"
            options={COLORS}
            value={color}
            onChange={setColor}
          />
        </div>
        <div className={styles["calendarRows"]}>
          <SidebarSection
            label="Sample calendars"
            action={{
              label: "Add sample calendar",
              icon: <Icon glyph={AddIcon} />,
              onClick: ignore,
            }}
          >
            <SidebarCalendarItem
              color={color}
              label="My calendar"
              visible={visible}
              href="#calendar"
              action={{
                label: "Edit My calendar",
                icon: <Icon glyph={Pen2Icon} size="sm" />,
                onClick: ignore,
              }}
              onToggle={() => {
                setVisible((current) => !current);
              }}
            />
            <SidebarCalendarItem
              color="drinks"
              label="Work"
              visible={false}
              href="#calendar"
              action={{
                label: "Edit Work",
                icon: <Icon glyph={Pen2Icon} size="sm" />,
                onClick: ignore,
              }}
              onToggle={ignore}
            />
          </SidebarSection>
        </div>
      </GuideGroup>
      <GuideGroup label="Switch · what a calendar shows, each with the colour square of its source">
        <div className={styles["switchSample"]}>
          {SAMPLE_SOURCES.map((source) => (
            <Switch
              key={source.key}
              label={source.label}
              marker={source.tone}
              checked={shown[source.key]}
              onChange={(included) => {
                setShown((current) => ({ ...current, [source.key]: included }));
              }}
            />
          ))}
        </div>
      </GuideGroup>
      <GuideGroup label="TimeField as a form field · label above, 24-hour time typed as HH:MM, a refused entry returns to the last time · with the error of its form">
        <div className={styles["timeFieldSample"]}>
          <TimeField
            label="Sample start time"
            layout="field"
            value={start}
            onCommit={setStart}
          />
          <TimeField
            label="Sample end time"
            layout="field"
            value="13:00"
            error="Must be after the start"
            onCommit={ignore}
          />
        </div>
      </GuideGroup>
      <GuideGroup label="Time grid · overlap, all-day bars, current time, plans with the mark of their state: done, declined, missed, postponed">
        <div className={styles["calendarSample"]}>
          <TimeGrid
            days={SAMPLE_DAYS}
            bars={SAMPLE_BARS}
            barLanes={2}
            nowLabel="08:42"
            onCreate={ignore}
          />
        </div>
      </GuideGroup>
      <GuideGroup label="Month grid · one bar across the days of an all-day event, cut at the week edge, timed lines under the bars and the count of what does not fit">
        <div className={styles["monthSample"]}>
          <MonthGrid
            weekdays={["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]}
            weeks={[SAMPLE_WEEK]}
          />
        </div>
      </GuideGroup>
      <GuideGroup label="Calendar tokens">
        <ul className={styles["tokenGrid"]}>
          {tokensStartingWith("--calendar-").map((token) => (
            <li key={token.name} className={styles["token"]}>
              <TokenCaption token={token} />
            </li>
          ))}
        </ul>
      </GuideGroup>
    </GuideSection>
  );
}

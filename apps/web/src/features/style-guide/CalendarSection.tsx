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
  WeekList,
  type CalendarDay,
  type CalendarTone,
  type DayEntry,
  type MonthWeek,
  type PeriodEntry,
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
  { value: "month", label: "Month" },
  { value: "week", label: "Week" },
] as const;

type SampleView = (typeof VIEWS)[number]["value"];

const COLORS: readonly { value: CalendarTone; label: string }[] = [
  { value: "body", label: "Orange" },
  { value: "sleep", label: "Violet" },
  { value: "activity", label: "Green" },
  { value: "heart", label: "Purple" },
  { value: "drinks", label: "Blue" },
  { value: "social", label: "Pink" },
  { value: "neutral", label: "Gray" },
];

function entry(
  key: string,
  tone: CalendarTone,
  title: string,
  changes: Partial<DayEntry> = {},
): DayEntry {
  return { key, tone, title, time: "", label: title, ...changes };
}

const BUSY_DAY: readonly DayEntry[] = [
  entry("desk", "home", "Tidy the desk", { state: "done" }),
  entry("plants", "home", "Water the plants", { state: "postponed" }),
  entry("vacuum", "home", "Vacuum the flat", { state: "declined" }),
  entry("bathroom", "home", "Clean the bathroom", { state: "missed" }),
  entry("strength", "gym", "Strength session", {
    state: "planned",
    time: "07:00",
  }),
  entry("dentist", "sleep", "Dentist", { time: "14:30" }),
  entry("holiday", "neutral", "Armistice Day"),
  entry("dinner", "social", "Dinner with Nora", { time: "19:30" }),
  entry("workout", "gym", "Legs and core", { time: "07:15" }),
  entry("run", "activity", "Run", { time: "18:45" }),
];

function day(
  number: number,
  entries: readonly DayEntry[] = [],
  changes: Partial<CalendarDay> = {},
): CalendarDay {
  const weekday = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][
    (number - 9) % 7
  ];
  return {
    key: `2026-11-${String(number).padStart(2, "0")}`,
    dayNumber: String(number),
    heading: `${weekday ?? ""} ${String(number)}`,
    label: `${String(number)} November`,
    outside: false,
    today: false,
    selected: false,
    holiday: false,
    weight: null,
    entries,
    onOpen: ignore,
    ...changes,
  };
}

const SAMPLE_PERIODS: readonly PeriodEntry[] = [
  {
    key: "stretching",
    tone: "neutral",
    title: "Stretching",
    progress: "2/3",
    standing: "open",
    label: "Stretching, 2 of 3 times, this week",
    onOpen: ignore,
  },
  {
    key: "runs",
    tone: "activity",
    title: "Runs of the week",
    progress: "3/3",
    standing: "done",
    label: "Runs of the week, 3 of 3 times, this week",
    onOpen: ignore,
  },
  {
    key: "reading",
    tone: "learning",
    title: "Weekly reading",
    progress: "25 %",
    standing: "missed",
    label: "Weekly reading, 18 of 70 pages, 25 %, this week",
    onOpen: ignore,
  },
];

const SAMPLE_DAYS: readonly CalendarDay[] = [
  day(9, BUSY_DAY.slice(0, 2), { weight: "101.2 kg" }),
  day(10, BUSY_DAY.slice(2, 5)),
  day(11, BUSY_DAY, { today: true, holiday: true, weight: "100.9 kg" }),
  day(12, BUSY_DAY.slice(4, 6), { selected: true }),
  day(13),
  day(14, BUSY_DAY.slice(8, 10), { weight: "100.6 kg" }),
  day(15, BUSY_DAY.slice(0, 1), { outside: true }),
];

const SAMPLE_WEEK: MonthWeek = {
  key: "2026-11-09",
  label: "week of 9 November",
  days: SAMPLE_DAYS,
  periods: SAMPLE_PERIODS,
};

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const PERIODS_HEADING = "On any day";

export function CalendarSection(): ReactElement {
  const tokensStartingWith = useGuideTokens();
  const [view, setView] = useState<SampleView>("month");
  const [color, setColor] = useState<CalendarTone>("sleep");
  const [visible, setVisible] = useState(true);
  const [shown, setShown] = useState(SAMPLE_SOURCES_SHOWN);
  const [start, setStart] = useState("14:00");
  return (
    <GuideSection
      title="Calendar"
      description="The month and the week as lists: a day names what it holds, a routine with the mark of its state, without an hour grid or an all-day zone. Calendars use the six area color sets and a neutral one."
    >
      <GuideGroup label="View menu · color swatches · calendars of the sidebar, with the add action beside the heading and a pen on each row">
        <div className={styles["row"]}>
          <PillMenu
            label="View"
            value={view}
            options={VIEWS}
            icon={<Icon glyph={CalendarIcon} />}
            onChange={setView}
          />
          <ColorSwatches
            label="Sample color"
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
      <GuideGroup label="Switch · what a calendar shows, each with the color square of its source">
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
      <GuideGroup label="Month grid · a day lists its routines with their state, then events, outings, workouts and runs; the weight beside the day number; +N for what does not fit; the routines done on any day beside each week">
        <div className={styles["monthSample"]}>
          <MonthGrid
            weekdays={WEEKDAYS}
            weeks={[SAMPLE_WEEK]}
            periodsHeading={PERIODS_HEADING}
          />
        </div>
      </GuideGroup>
      <GuideGroup label="Month grid on a phone · one mark per item, hollow while a routine is planned and filled once it is done; the chosen day is listed under the grid">
        <div className={styles["monthSample"]}>
          <MonthGrid
            weekdays={WEEKDAYS}
            weeks={[SAMPLE_WEEK]}
            periodsHeading={PERIODS_HEADING}
            compact
          />
        </div>
      </GuideGroup>
      <GuideGroup label="Week lists · one column per day without an hour grid, the time first on an item that has one; the routines done on any day in a strip above">
        <div className={styles["calendarSample"]}>
          <WeekList
            days={SAMPLE_DAYS}
            periods={SAMPLE_PERIODS}
            periodsHeading={PERIODS_HEADING}
            emptyDay="Nothing"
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

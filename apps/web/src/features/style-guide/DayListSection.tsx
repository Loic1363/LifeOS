import type { ReactElement } from "react";
import { areaNames, englishWording } from "../../style";
import { AreaChip, StatusChip, areaLabels } from "../../ui";
import { OccurrenceActionButtons } from "../plans/OccurrenceActions";
import {
  PLANS_TODAY,
  planPeriod,
  planOccurrence,
  readingGoalPlan,
} from "../plans/plan-samples";
import type { DayList as DayListView } from "../today/day-list";
import type { DayLine } from "../today/day-list-model";
import { DayList } from "../today/DayList";
import { GuideGroup, GuideSection } from "./guide-layout";
import styles from "./style-guide.module.css";

const LIST_WORDS = englishWording.messages.today.list;

const ignore = (): void => undefined;
const saved = (): Promise<void> => Promise.resolve();

const STRETCHING_TIME = planPeriod().toActOn ?? planOccurrence();

const DUE_OCCURRENCE = planOccurrence({
  planId: 8,
  title: "Tidy the room",
  postponeWithin: { from: PLANS_TODAY, to: "2026-11-21" },
});

const READING_OCCURRENCE =
  readingGoalPlan().period?.toActOn ?? planOccurrence();

const RUN_OCCURRENCE = planOccurrence({
  planId: 4,
  category: "running",
  title: "Long run",
  targetKm: 8,
  state: "done",
  doneOn: PLANS_TODAY,
  resolvedBy: "automatic",
  actions: ["decline"],
});

const DECLINED_OCCURRENCE = planOccurrence({
  planId: 9,
  title: "Clean",
  state: "declined",
  resolvedBy: "manual",
  actions: ["reset"],
});

const WEIGHT_PROMPT: DayLine = {
  key: "body",
  mark: "planned",
  markLabel: "Not logged",
  name: "Weight",
  area: "body",
  areaLabel: areaLabels.body,
  value: "Not logged",
  action: { kind: "log", section: "body", label: "Log weight" },
};

const DRINKS_PROMPT: DayLine = {
  key: "drinks",
  mark: "planned",
  markLabel: "Not logged",
  name: "Drinks",
  area: "drinks",
  areaLabel: areaLabels.drinks,
  value: "Not logged",
  action: { kind: "log", section: "drinks", label: "Log drinks" },
};

const MOOD_PROMPT: DayLine = {
  key: "scores",
  mark: "planned",
  markLabel: "Not logged",
  name: "Mood and energy",
  area: "neutral",
  areaLabel: LIST_WORDS.day,
  value: "Not logged",
  action: { kind: "log", section: "scores", label: "Log mood and energy" },
};

const NEXT_PLAN: DayLine = {
  key: "next-plan",
  mark: "upcoming",
  markLabel: "Upcoming",
  name: "Next: Home routine",
  area: "gym",
  areaLabel: areaLabels.gym,
  value: "Tomorrow, 18:30–19:30",
  context: "Thu 19 Nov",
  action: { kind: "plans" },
  uncounted: true,
};

const BUSY_DAY: DayListView = {
  emptyNote: LIST_WORDS.nothingToday,
  groups: [
    {
      key: "todo",
      title: LIST_WORDS.toDoToday,
      count: 3,
      lines: [
        {
          key: "missed",
          mark: "missed",
          markLabel: "Missed",
          name: "Clean the bathroom",
          area: "home",
          areaLabel: LIST_WORDS.home,
          value: "Any time of the day",
          flagged: true,
          context: "Missed",
        },
        {
          key: "due",
          mark: "planned",
          markLabel: "Planned",
          name: DUE_OCCURRENCE.title,
          area: "home",
          areaLabel: LIST_WORDS.home,
          value: "Any time of the day",
          action: { kind: "occurrence", occurrence: DUE_OCCURRENCE },
        },
        WEIGHT_PROMPT,
        NEXT_PLAN,
      ],
    },
    {
      key: "watch",
      title: LIST_WORDS.toWatch,
      count: 3,
      lines: [
        {
          key: "gym-week",
          mark: "watch",
          markLabel: "To watch",
          name: "Gym this week",
          area: "gym",
          areaLabel: areaLabels.gym,
          value: "1 session to go",
          chip: { text: "Ends today", tone: "warning" },
          progress: { fraction: 2 / 3, text: "2 of 3 sessions" },
          context: "2 of 3 sessions",
          action: { kind: "area", area: "gym", label: "Open Gym" },
        },
        {
          key: "running-week",
          mark: "watch",
          markLabel: "To watch",
          name: "Running this week",
          area: "activity",
          areaLabel: areaLabels.activity,
          value: "5.8 km to go",
          chip: { text: "Ends tomorrow", tone: "neutral" },
          progress: { fraction: 0.71, text: "5.8 km to go" },
          action: { kind: "area", area: "activity", label: "Open Activity" },
        },
        {
          key: "stretching",
          mark: "watch",
          markLabel: "To watch",
          name: STRETCHING_TIME.title,
          area: "neutral",
          areaLabel: "Other",
          value: "2 times to go",
          progress: { fraction: 1 / 3, text: "1 of 3 times" },
          context: "1 of 3 times · ends Sun 22 Nov",
          action: { kind: "occurrence", occurrence: STRETCHING_TIME },
        },
        {
          key: "reading",
          mark: "watch",
          markLabel: "To watch",
          name: READING_OCCURRENCE.title,
          area: "learning",
          areaLabel: areaLabels.learning,
          value: "60 pages to go",
          progress: { fraction: 0.4, text: "40 of 100 pages" },
          context: "40 of 100 pages · ends Sun 22 Nov",
          action: { kind: "occurrence", occurrence: READING_OCCURRENCE },
        },
      ],
    },
    {
      key: "done",
      title: LIST_WORDS.done,
      count: 7,
      lines: [
        {
          key: "run",
          mark: "done",
          markLabel: "Done on Wed 18 Nov",
          name: RUN_OCCURRENCE.title,
          area: "activity",
          areaLabel: areaLabels.activity,
          value: "10 km · 5:26 /km",
          chip: { text: "Longest run", tone: "ok" },
          context: "09:30 to 10:24 · routine of 8 km or more",
          action: { kind: "occurrence", occurrence: RUN_OCCURRENCE },
        },
        {
          key: "declined",
          mark: "declined",
          markLabel: "Declined",
          name: DECLINED_OCCURRENCE.title,
          area: "home",
          areaLabel: LIST_WORDS.home,
          value: "Any time of the day",
          context: "Declined",
          action: { kind: "occurrence", occurrence: DECLINED_OCCURRENCE },
        },
        {
          key: "episodes",
          mark: "done",
          markLabel: "Goal reached",
          name: "Weekly episodes",
          area: "learning",
          areaLabel: areaLabels.learning,
          value: "6 of 5 episodes",
          chip: { text: "120 %", tone: "ok" },
          context: "Done on Tue 17 Nov",
        },
        {
          key: "drinks",
          mark: "done",
          markLabel: "Logged",
          name: "Drinks",
          area: "drinks",
          areaLabel: areaLabels.drinks,
          value: "1 beer · 33 cl",
          context: "Water 2.25 L · coffee 2 cups",
          action: { kind: "edit", section: "drinks", label: "Edit drinks" },
        },
        {
          key: "outings",
          mark: "done",
          markLabel: "Logged",
          name: "Outing",
          area: "social",
          areaLabel: areaLabels.social,
          value: "Museum of fine arts",
          context: "10:45 to 12:45 · with Ines",
          action: { kind: "edit", section: "outings", label: "Edit outings" },
        },
        {
          key: "gym",
          mark: "done",
          markLabel: "Logged",
          name: "Workout",
          area: "gym",
          areaLabel: areaLabels.gym,
          value: "Core and legs",
          context: "19:15 · 9 sets · 20 min",
          action: { kind: "edit", section: "gym", label: "Edit workouts" },
        },
        {
          key: "scores",
          mark: "done",
          markLabel: "Logged",
          name: "Mood and energy",
          area: "neutral",
          areaLabel: LIST_WORDS.day,
          value: "Mood 4/5 · Energy 2/5",
          action: {
            kind: "edit",
            section: "scores",
            label: "Edit mood and energy",
          },
        },
      ],
    },
  ],
};

const QUIET_DAY: DayListView = {
  emptyNote: LIST_WORDS.nothingToday,
  groups: [
    {
      key: "todo",
      title: LIST_WORDS.toDoToday,
      count: 3,
      lines: [WEIGHT_PROMPT, DRINKS_PROMPT, MOOD_PROMPT, NEXT_PLAN],
    },
  ],
};

const NOTHING: DayListView = { emptyNote: LIST_WORDS.nothingToday, groups: [] };

const CHIP_AREAS = [...areaNames, "home", "neutral"] as const;

function chipLabel(area: (typeof CHIP_AREAS)[number]): string {
  if (area === "home") {
    return LIST_WORDS.home;
  }
  return area === "neutral" ? LIST_WORDS.day : areaLabels[area];
}

function SampleList({ list }: { list: DayListView }): ReactElement {
  return (
    <DayList
      list={list}
      today={PLANS_TODAY}
      onOpenSection={ignore}
      onOpenArea={ignore}
      onOpenPlans={ignore}
      occurrenceActionsOf={(occurrence, layout) => (
        <OccurrenceActionButtons
          occurrence={occurrence}
          today={PLANS_TODAY}
          layout={layout}
          onAct={saved}
          onStartRoutine={ignore}
        />
      )}
    />
  );
}

export function DayListSection(): ReactElement {
  return (
    <GuideSection
      title="Day list"
      description="The Day section of Today: one sheet, three groups under a tinted bar, every line on the same columns, a watched line with a thin progress track. In a sheet narrower than 960 px a line folds to two rows."
    >
      <GuideGroup label="GroupedList · to do today, to watch, done · mark, name, area chip, value with its chip, context, actions">
        <SampleList list={BUSY_DAY} />
      </GuideGroup>
      <GuideGroup label="GroupedList · a quiet day: what is asked every day, then the next routine">
        <SampleList list={QUIET_DAY} />
      </GuideGroup>
      <GuideGroup label="GroupedList · nothing at all">
        <SampleList list={NOTHING} />
      </GuideGroup>
      <GuideGroup label="AreaChip · the eight areas, home and the neutral day">
        <div className={styles["row"]}>
          {CHIP_AREAS.map((area) => (
            <AreaChip key={area} area={area} label={chipLabel(area)} />
          ))}
        </div>
      </GuideGroup>
      <GuideGroup label="StatusChip · neutral, fine, to watch, problem">
        <div className={styles["row"]}>
          <StatusChip>Ends tomorrow</StatusChip>
          <StatusChip tone="ok">Goal reached</StatusChip>
          <StatusChip tone="warning">Ends today</StatusChip>
          <StatusChip tone="problem">Missed</StatusChip>
        </div>
      </GuideGroup>
    </GuideSection>
  );
}

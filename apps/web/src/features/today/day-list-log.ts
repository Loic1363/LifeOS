import type {
  DayResponse,
  GymDayResponse,
  LearningDayResponse,
} from "@lifeos/contracts";
import { areaLabels } from "../../ui";
import type { EntrySection } from "../daily-entry/EntryPanel";
import {
  drinksTexts,
  learningTexts,
  outingsTexts,
  scoresTexts,
  workoutsTexts,
  type LogTexts,
} from "./day-log-texts";
import {
  areaOf,
  openAreaAction,
  withChip,
  withContext,
  type DayLine,
} from "./day-list-model";
import { LONGEST_RUN_CHIP, type DayRun } from "./day-list-plans";

export const NOT_LOGGED = "Not logged";
export const ESTIMATED_WEIGHT = "Estimated";
export const LOGGED = "Logged";
export const WEIGHT = "Weight";
export const MOOD_AND_ENERGY = "Mood and energy";
export const OUTING = "Outing";
export const OUTINGS = "Outings";
export const RUN = "Run";
export const WORKOUT = "Workout";
export const WORKOUTS = "Workouts";

export interface LoggedSources {
  readonly day: DayResponse;
  readonly learning: LearningDayResponse | undefined;
  readonly gym: GymDayResponse | undefined;
  readonly run: DayRun | null;
  readonly runCount: number;
}

interface Section {
  readonly key: EntrySection;
  readonly name: string;
  readonly area: Parameters<typeof areaOf>[0];
  readonly logs: string;
  readonly edits: string;
}

const BODY: Section = {
  key: "body",
  name: WEIGHT,
  area: "body",
  logs: "Log weight",
  edits: "Edit weight",
};

const DRINKS: Section = {
  key: "drinks",
  name: areaLabels.drinks,
  area: "drinks",
  logs: "Log drinks",
  edits: "Edit drinks",
};

const SCORES: Section = {
  key: "scores",
  name: MOOD_AND_ENERGY,
  area: "neutral",
  logs: "Log mood and energy",
  edits: "Edit mood and energy",
};

const OUTINGS_SECTION: Section = {
  key: "outings",
  name: OUTING,
  area: "social",
  logs: "Log outings",
  edits: "Edit outings",
};

const LEARNING: Section = {
  key: "learning",
  name: areaLabels.learning,
  area: "learning",
  logs: "Log learning",
  edits: "Edit learning",
};

const GYM: Section = {
  key: "gym",
  name: WORKOUT,
  area: "gym",
  logs: "Log workout",
  edits: "Edit workouts",
};

function prompt(section: Section, value = NOT_LOGGED): DayLine {
  return {
    key: section.key,
    mark: "planned",
    markLabel: NOT_LOGGED,
    name: section.name,
    ...areaOf(section.area),
    value,
    action: { kind: "log", section: section.key, label: section.logs },
  };
}

function logged(
  section: Section,
  texts: LogTexts | null,
  name = section.name,
): readonly DayLine[] {
  return texts === null
    ? []
    : [
        {
          key: section.key,
          mark: "done",
          markLabel: LOGGED,
          name,
          ...areaOf(section.area),
          value: texts.value,
          ...withContext(texts.detail),
          action: { kind: "edit", section: section.key, label: section.edits },
        },
      ];
}

export function isWeighed(day: DayResponse): boolean {
  return day.weightKg !== null && !day.weightEstimated;
}

export function promptLines(day: DayResponse): readonly DayLine[] {
  return [
    ...(isWeighed(day)
      ? []
      : [prompt(BODY, day.weightKg === null ? NOT_LOGGED : ESTIMATED_WEIGHT)]),
    ...(drinksTexts(day) === null ? [prompt(DRINKS)] : []),
    ...(scoresTexts(day) === null ? [prompt(SCORES)] : []),
  ];
}

function runLine(run: DayRun | null, runCount: number): readonly DayLine[] {
  return run === null
    ? []
    : [
        {
          key: "run",
          mark: "done",
          markLabel: LOGGED,
          name: runCount === 1 ? RUN : `${String(runCount)} runs`,
          ...areaOf("activity"),
          value: run.texts.value,
          ...withChip(run.isLongest ? LONGEST_RUN_CHIP : undefined),
          ...withContext(run.texts.detail),
          action: openAreaAction("activity"),
        },
      ];
}

export function loggedLines(sources: LoggedSources): readonly DayLine[] {
  const { day, gym } = sources;
  return [
    ...logged(DRINKS, drinksTexts(day)),
    ...logged(
      OUTINGS_SECTION,
      outingsTexts(day),
      day.outings.length > 1 ? OUTINGS : OUTING,
    ),
    ...runLine(sources.run, sources.runCount),
    ...logged(
      GYM,
      workoutsTexts(gym),
      (gym?.workouts.length ?? 0) > 1 ? WORKOUTS : WORKOUT,
    ),
    ...logged(LEARNING, learningTexts(sources.learning)),
    ...logged(SCORES, scoresTexts(day)),
  ];
}

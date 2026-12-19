import type {
  DayResponse,
  GymDayResponse,
  LearningDayResponse,
} from "@lifeos/contracts";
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
import { longestRunChip, type DayRun } from "./day-list-plans";
import type { Wording } from "../../style";

export interface LoggedSources {
  readonly day: DayResponse;
  readonly learning: LearningDayResponse | undefined;
  readonly gym: GymDayResponse | undefined;
  readonly run: DayRun | null;
  readonly runCount: number;
}

type LoggedSection = keyof Wording["messages"]["today"]["list"]["sections"];

const SECTION_AREAS: Readonly<
  Record<LoggedSection, Parameters<typeof areaOf>[0]>
> = {
  body: "body",
  drinks: "drinks",
  scores: "neutral",
  outings: "social",
  learning: "learning",
  gym: "gym",
};

function prompt(
  section: LoggedSection,
  value: string,
  wording: Wording,
): DayLine {
  const words = wording.messages.today.list;
  return {
    key: section,
    mark: "planned",
    markLabel: words.notLogged,
    name: words.sections[section].name,
    ...areaOf(SECTION_AREAS[section], wording),
    value,
    action: {
      kind: "log",
      section,
      label: words.sections[section].logs,
    },
  };
}

function logged(
  section: LoggedSection,
  texts: LogTexts | null,
  name: string,
  wording: Wording,
): readonly DayLine[] {
  const words = wording.messages.today.list;
  return texts === null
    ? []
    : [
        {
          key: section,
          mark: "done",
          markLabel: words.logged,
          name,
          ...areaOf(SECTION_AREAS[section], wording),
          value: texts.value,
          ...withContext(texts.detail),
          action: {
            kind: "edit",
            section,
            label: words.sections[section].edits,
          },
        },
      ];
}

export function isWeighed(day: DayResponse): boolean {
  return day.weightKg !== null && !day.weightEstimated;
}

export function promptLines(
  day: DayResponse,
  wording: Wording,
): readonly DayLine[] {
  const words = wording.messages.today.list;
  return [
    ...(isWeighed(day)
      ? []
      : [
          prompt(
            "body",
            day.weightKg === null ? words.notLogged : words.estimated,
            wording,
          ),
        ]),
    ...(drinksTexts(day, wording) === null
      ? [prompt("drinks", words.notLogged, wording)]
      : []),
    ...(scoresTexts(day, wording) === null
      ? [prompt("scores", words.notLogged, wording)]
      : []),
  ];
}

function runLine(
  run: DayRun | null,
  runCount: number,
  wording: Wording,
): readonly DayLine[] {
  const words = wording.messages.today.list;
  return run === null
    ? []
    : [
        {
          key: "run",
          mark: "done",
          markLabel: words.logged,
          name: runCount === 1 ? words.run : words.runs(runCount),
          ...areaOf("activity", wording),
          value: run.texts.value,
          ...withChip(run.isLongest ? longestRunChip(wording) : undefined),
          ...withContext(run.texts.detail),
          action: openAreaAction("activity", wording),
        },
      ];
}

export function loggedLines(
  sources: LoggedSources,
  wording: Wording,
): readonly DayLine[] {
  const words = wording.messages.today.list;
  const { sections } = words;
  const { day, gym } = sources;
  return [
    ...logged(
      "drinks",
      drinksTexts(day, wording),
      sections.drinks.name,
      wording,
    ),
    ...logged(
      "outings",
      outingsTexts(day, wording),
      day.outings.length > 1 ? words.outings : sections.outings.name,
      wording,
    ),
    ...runLine(sources.run, sources.runCount, wording),
    ...logged(
      "gym",
      workoutsTexts(gym, wording),
      (gym?.workouts.length ?? 0) > 1 ? words.workouts : sections.gym.name,
      wording,
    ),
    ...logged(
      "learning",
      learningTexts(sources.learning, wording),
      sections.learning.name,
      wording,
    ),
    ...logged(
      "scores",
      scoresTexts(day, wording),
      sections.scores.name,
      wording,
    ),
  ];
}

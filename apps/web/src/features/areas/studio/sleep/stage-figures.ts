import type { CalendarDateText, GarminDay } from "@lifeos/contracts";
import { toLocalDate } from "../../../../data";
import type { Wording } from "../../../../style";
import type {
  FigureBox,
  FigureChip,
  KeyFigureProps,
  StageColumn,
  StageName,
} from "../../../../ui";
import { lastDays } from "../../garmin-view";
import { nightText } from "../sleep-figures";
import { shareText, sleptSlots, type SleptFigure } from "./last-night-figures";
import {
  averageValue,
  datedValues,
  highestOf,
  inBedSecondsOf,
  lowestOf,
  recordNights,
  stageOfNight,
  stagesOfNight,
  type RecordWay,
} from "./night-values";
import { NIGHTS_OF_COLUMNS } from "./sleep-columns";

const NO_VALUE = "–";

const RECORD_WAYS: Readonly<Record<StageName, RecordWay>> = {
  deep: "highest",
  rem: "highest",
  light: "highest",
  awake: "lowest",
};

export function stageBoxOf(
  nights: readonly GarminDay[],
  stage: StageName,
  { formats, messages }: Wording,
): FigureBox | undefined {
  const words = messages.studioSleepTabs.stages;
  const values = datedValues(nights, stageOfNight(stage));
  const longest = highestOf(values);
  const shortest = lowestOf(values);
  if (longest === undefined || shortest === undefined) {
    return undefined;
  }
  const day = (date: string): string => formats.formatDate(toLocalDate(date));
  return {
    lead: words.boxLead(nights.length),
    value: words.longest(
      formats.formatDuration(longest.value),
      day(longest.date),
    ),
    detail: words.shortest(
      formats.formatDuration(shortest.value),
      day(shortest.date),
    ),
  };
}

function recordChip(
  history: readonly GarminDay[],
  chosen: CalendarDateText,
  stage: StageName,
  { messages }: Wording,
): readonly FigureChip[] {
  const way = RECORD_WAYS[stage];
  const nights = recordNights(history, chosen, stageOfNight(stage), way);
  const words = messages.studioSleepTabs;
  return nights === null
    ? []
    : [
        {
          text:
            way === "highest" ? words.bestIn(nights) : words.fewestIn(nights),
          tone: "green",
        },
      ];
}

function secondsOn(
  nights: readonly GarminDay[],
  chosen: CalendarDateText,
  stage: StageName,
): { readonly seconds: number | null; readonly total: number } {
  const day = nights.find(({ date }) => date === chosen);
  return {
    seconds: day === undefined ? null : stageOfNight(stage)(day),
    total: day === undefined ? 0 : inBedSecondsOf(day),
  };
}

export function deepFigureOf(
  nights: readonly GarminDay[],
  history: readonly GarminDay[],
  chosen: CalendarDateText,
  wording: Wording,
): Omit<SleptFigure, "line"> & { readonly box: FigureBox | undefined } {
  const words = wording.messages.studioSleepTabs.stages;
  const { seconds, total } = secondsOn(nights, chosen, "deep");
  return {
    slots: sleptSlots(seconds, wording),
    chips: [
      ...recordChip(history, chosen, "deep", wording),
      ...(seconds === null
        ? []
        : [
            {
              text: words.ofTheNight(shareText(seconds, total, wording)),
              tone: "neutral" as const,
            },
          ]),
    ],
    box: stageBoxOf(nights, "deep", wording),
  };
}

export function otherStageFiguresOf(
  nights: readonly GarminDay[],
  history: readonly GarminDay[],
  chosen: CalendarDateText,
  wording: Wording,
): readonly KeyFigureProps[] {
  const { formats, messages } = wording;
  return (["rem", "light", "awake"] as const).map((stage) => {
    const { seconds, total } = secondsOn(nights, chosen, stage);
    const average = averageValue(nights, stageOfNight(stage));
    const share: readonly FigureChip[] =
      seconds === null
        ? []
        : [{ text: shareText(seconds, total, wording), tone: "neutral" }];
    const second: readonly FigureChip[] =
      stage === "rem"
        ? recordChip(history, chosen, stage, wording)
        : average === null
          ? []
          : [
              {
                text: messages.studioSleepTabs.average(
                  formats.formatDuration(average.value),
                  average.count,
                ),
                tone: "neutral",
              },
            ];
    return {
      label: messages.studioSleep.stages[stage],
      value: seconds === null ? NO_VALUE : formats.formatDuration(seconds),
      chips: [...share, ...second],
      box: stageBoxOf(nights, stage, wording),
    };
  });
}

export function stageColumnsOf(
  nights: readonly GarminDay[],
  current: CalendarDateText,
  wording: Wording,
): readonly StageColumn[] {
  const { formats } = wording;
  return lastDays(nights, NIGHTS_OF_COLUMNS).map((day) => {
    const date = toLocalDate(day.date);
    const stages = stagesOfNight(day);
    const deep = stages.find(({ stage }) => stage === "deep")?.seconds;
    return {
      key: day.date,
      title: formats.formatDate(date),
      label: formats.formatDayOfMonth(date),
      share:
        deep === undefined ? "" : shareText(deep, inBedSecondsOf(day), wording),
      stages,
      valueText: nightText(day, wording),
      current: day.date === current,
    };
  });
}

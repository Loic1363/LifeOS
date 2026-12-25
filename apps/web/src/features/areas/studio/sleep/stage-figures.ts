import type { CalendarDateText, GarminDay } from "@lifeos/contracts";
import { toLocalDate } from "../../../../data";
import type { Wording } from "../../../../style";
import type {
  CounterSlot,
  FigureBox,
  RingArc,
  StageColumn,
  StageName,
  StageRingProps,
  StageRow,
  VersusTone,
} from "../../../../ui";
import { lastDays } from "../../garmin-view";
import { nightText, SHORT_NIGHTS, STAGES } from "../sleep-figures";
import { shareText, sleptSlots } from "./last-night-figures";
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
import { comparedShares, judgementOf, sharesOfNight } from "./stage-comparison";

const NO_VALUE = "–";
const MINUS = "−";

const RECORD_WAYS: Readonly<Record<StageName, RecordWay | null>> = {
  deep: "highest",
  rem: "highest",
  light: null,
  awake: "lowest",
};

export const ROW_STAGES = ["rem", "light", "awake"] as const;

export function stageBoxOf(
  nights: readonly GarminDay[],
  stage: StageName,
  { formats, messages }: Wording,
): FigureBox | undefined {
  const words = messages.studioSleepTabs;
  const values = datedValues(nights, stageOfNight(stage));
  const longest = highestOf(values);
  const shortest = lowestOf(values);
  const average = averageValue(nights, stageOfNight(stage));
  if (longest === undefined || shortest === undefined || average === null) {
    return undefined;
  }
  const day = (date: string): string => formats.formatDate(toLocalDate(date));
  return {
    lead: words.stages.boxLead(nights.length),
    value: words.average(formats.formatDuration(average.value), average.count),
    detail: [
      words.stages.longest(
        formats.formatDuration(longest.value),
        day(longest.date),
      ),
      words.stages.shortest(
        formats.formatDuration(shortest.value),
        day(shortest.date),
      ),
    ].join(" · "),
  };
}

function recordText(
  history: readonly GarminDay[],
  chosen: CalendarDateText,
  stage: StageName,
  text: (nights: number) => string,
): string | undefined {
  const way = RECORD_WAYS[stage];
  if (way === null) {
    return undefined;
  }
  const nights = recordNights(history, chosen, stageOfNight(stage), way);
  return nights === null ? undefined : text(nights);
}

function ringSlots(
  seconds: number | null,
  wording: Wording,
): readonly CounterSlot[] {
  return sleptSlots(seconds, wording).map((slot, index) =>
    index === 0 ? slot : { ...slot, unit: "" },
  );
}

export function ringOf(
  nights: readonly GarminDay[],
  history: readonly GarminDay[],
  chosen: CalendarDateText,
  wording: Wording,
): Omit<StageRingProps, "title" | "replayKey"> {
  const { formats, messages } = wording;
  const words = messages.studioSleepTabs.stages;
  const day = nights.find(({ date }) => date === chosen);
  const shares = sharesOfNight(day);
  const deep = shares?.get("deep");
  const arcs: RingArc[] = STAGES.flatMap((stage) => {
    const share = shares?.get(stage);
    if (share === undefined) {
      return [];
    }
    const title = messages.studioSleep.stages[stage];
    const valueText = formats.formatDuration(share.seconds);
    const shareText = formats.formatShare(Math.round(share.share));
    return [
      {
        stage,
        share: share.share,
        title,
        valueText,
        shareText,
        spoken: words.arcPart(title, valueText, shareText),
      },
    ];
  });
  const deepShare =
    deep === undefined
      ? undefined
      : formats.formatShare(Math.round(deep.share));
  return {
    label: words.ringLabel(arcs.map(({ spoken }) => spoken)),
    arcs,
    slots: ringSlots(deep?.seconds ?? null, wording),
    note: deepShare === undefined ? undefined : words.deepShare(deepShare),
    box: stageBoxOf(nights, "deep", wording),
    best: recordText(history, chosen, "deep", messages.studioSleepTabs.bestIn),
    line: deepShare === undefined ? undefined : words.ofTheNight(deepShare),
  };
}

export function versusOf(
  stage: StageName,
  night: number | undefined,
  month: number | undefined,
): { readonly points: number; readonly tone: VersusTone } | null {
  if (night === undefined || month === undefined) {
    return null;
  }
  const points = Math.round(night) - Math.round(month);
  const judgement = judgementOf(stage, points);
  return {
    points,
    tone:
      judgement === "better"
        ? "better"
        : judgement === "worse"
          ? "worse"
          : "plain",
  };
}

const pointsText = (points: number): string =>
  points === 0 ? "0" : `${points > 0 ? "+" : MINUS}${String(Math.abs(points))}`;

export function stageRowsOf(
  nights: readonly GarminDay[],
  history: readonly GarminDay[],
  chosen: CalendarDateText,
  wording: Wording,
): readonly StageRow[] {
  const { formats, messages } = wording;
  const words = messages.studioSleepTabs.stages;
  const night = sharesOfNight(nights.find(({ date }) => date === chosen));
  const month = comparedShares(history, chosen).month;
  const week = lastDays(
    nights.filter(({ date }) => date <= chosen),
    SHORT_NIGHTS,
  );
  return ROW_STAGES.map((stage) => {
    const mine = night?.get(stage);
    const versus = versusOf(
      stage,
      mine?.share,
      month?.shares.get(stage)?.share,
    );
    const label = messages.studioSleep.stages[stage];
    const valueOf = stageOfNight(stage);
    return {
      key: stage,
      stage,
      label,
      value:
        mine === undefined
          ? NO_VALUE
          : formats.formatShortDuration(mine.seconds),
      share:
        mine === undefined
          ? NO_VALUE
          : formats.formatShare(Math.round(mine.share)),
      versus:
        versus === null || month === null
          ? null
          : {
              text: words.versusMonth(pointsText(versus.points), month.nights),
              tone: versus.tone,
            },
      best: recordText(history, chosen, stage, words.rowBest),
      box: stageBoxOf(nights, stage, wording),
      barsLabel: words.lastNightsOf(label, week.length),
      bars: week.map((day) => {
        const seconds = day.sleep === null ? null : valueOf(day);
        return {
          key: day.date,
          title: formats.formatDate(toLocalDate(day.date)),
          seconds,
          valueText:
            seconds === null
              ? messages.studioSleepTabs.notRecorded
              : formats.formatDuration(seconds),
          current: day.date === chosen,
        };
      }),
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

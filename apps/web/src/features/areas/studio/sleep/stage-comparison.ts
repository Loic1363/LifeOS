import type { CalendarDateText, GarminDay } from "@lifeos/contracts";
import { addDays } from "../../../../data";
import type { Wording } from "../../../../style";
import {
  dumbbellScaleTop,
  type DumbbellRow,
  type Judgement,
  type StageName,
} from "../../../../ui";
import { lastDays } from "../../garmin-view";
import { SLEEP_NIGHTS } from "../../sleep-view";
import { SHORT_NIGHTS, STAGES } from "../sleep-figures";
import { averageValue, stageOfNight, stagesOfNight } from "./night-values";

export const COMPARE_PERIODS = ["previous", "week", "month"] as const;

export type ComparePeriod = (typeof COMPARE_PERIODS)[number];

export const DEFAULT_COMPARE_PERIOD: ComparePeriod = "week";

const PERIOD_NIGHTS: Readonly<Record<"week" | "month", number>> = {
  week: SHORT_NIGHTS,
  month: SLEEP_NIGHTS,
};

const LEAST_SCALE_TOP = 70;
const PERCENT = 100;
const NO_VALUE = "–";
const MINUS = "−";

export interface StageShare {
  readonly share: number;
  readonly seconds: number;
}

export type StageShares = ReadonlyMap<StageName, StageShare>;

export interface PeriodShares {
  readonly shares: StageShares;
  readonly nights: number;
}

export function sharesOfNight(day: GarminDay | undefined): StageShares | null {
  const stages = stagesOfNight(day);
  const total = stages.reduce((sum, { seconds }) => sum + seconds, 0);
  if (total <= 0) {
    return null;
  }
  return new Map(
    stages.map(({ stage, seconds }) => [
      stage,
      { share: (seconds / total) * PERCENT, seconds },
    ]),
  );
}

export function sharesOfPeriod(
  days: readonly GarminDay[],
): PeriodShares | null {
  const nights = days.flatMap((day) => {
    const shares = sharesOfNight(day);
    return shares === null ? [] : [shares];
  });
  if (nights.length === 0) {
    return null;
  }
  const shares = new Map(
    STAGES.flatMap((stage) => {
      const shares = nights.flatMap((night) => {
        const share = night.get(stage)?.share;
        return share === undefined ? [] : [share];
      });
      const seconds = averageValue(days, stageOfNight(stage))?.value;
      return shares.length === 0 || seconds === undefined
        ? []
        : [
            [
              stage,
              {
                share:
                  shares.reduce((sum, share) => sum + share, 0) / shares.length,
                seconds,
              },
            ] as const,
          ];
    }),
  );
  return { shares, nights: nights.length };
}

export function comparedShares(
  history: readonly GarminDay[],
  chosen: CalendarDateText,
): Readonly<Record<ComparePeriod, PeriodShares | null>> {
  const upToChosen = history.filter(({ date }) => date <= chosen);
  const previousDate = addDays(chosen, -1);
  const previous = sharesOfNight(
    upToChosen.find(({ date }) => date === previousDate),
  );
  return {
    previous: previous === null ? null : { shares: previous, nights: 1 },
    week: sharesOfPeriod(lastDays(upToChosen, PERIOD_NIGHTS.week)),
    month: sharesOfPeriod(lastDays(upToChosen, PERIOD_NIGHTS.month)),
  };
}

export function judgementOf(stage: StageName, points: number): Judgement {
  if (stage === "light") {
    return "plain";
  }
  if (points === 0) {
    return "even";
  }
  const better = stage === "awake" ? points < 0 : points > 0;
  return better ? "better" : "worse";
}

export function differenceTextOf(points: number, wording: Wording): string {
  if (points === 0) {
    return wording.messages.studioSleepTabs.lastNight.compare.same;
  }
  return `${points > 0 ? "+" : MINUS}${String(Math.abs(points))}`;
}

export interface StageComparison {
  readonly rows: readonly DumbbellRow[];
  readonly scaleTop: number;
}

export function stageComparisonOf(
  history: readonly GarminDay[],
  chosen: CalendarDateText,
  today: CalendarDateText,
  period: ComparePeriod,
  wording: Wording,
): StageComparison {
  const { formats, messages } = wording;
  const words = messages.studioSleepTabs.lastNight.compare;
  const night = sharesOfNight(history.find(({ date }) => date === chosen));
  const periods = comparedShares(history, chosen);
  const compared = periods[period]?.shares;
  const periodName =
    period === "previous"
      ? words.periods.previous.short
      : words.periodNights(periods[period]?.nights ?? PERIOD_NIGHTS[period]);
  const nightName = chosen === today ? words.lastNight : words.thatNight;
  const shareText = (share: StageShare | undefined): string =>
    share === undefined
      ? NO_VALUE
      : formats.formatShare(Math.round(share.share));
  const durationText = (share: StageShare | undefined): string | null =>
    share === undefined ? null : formats.formatShortDuration(share.seconds);
  const everyShare = [
    night,
    ...Object.values(periods).map((each) => each?.shares ?? null),
  ].flatMap((shares) =>
    shares === null ? [] : [...shares.values()].map(({ share }) => share),
  );
  const rows = STAGES.map((stage): DumbbellRow => {
    const mine = night?.get(stage);
    const theirs = compared?.get(stage);
    const points =
      mine === undefined || theirs === undefined
        ? null
        : Math.round(mine.share) - Math.round(theirs.share);
    return {
      key: stage,
      label: messages.studioSleep.stages[stage],
      stage,
      value: mine?.share ?? null,
      valueText: shareText(mine),
      detail: durationText(mine) ?? NO_VALUE,
      compared:
        theirs === undefined || points === null
          ? null
          : {
              value: theirs.share,
              differenceText: differenceTextOf(points, wording),
              judgement: judgementOf(stage, points),
            },
      reading: words.reading(
        periodName,
        shareText(theirs),
        durationText(theirs),
        nightName,
        shareText(mine),
        durationText(mine),
      ),
    };
  });
  return { rows, scaleTop: dumbbellScaleTop(everyShare, LEAST_SCALE_TOP) };
}

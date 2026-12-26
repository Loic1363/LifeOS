import type { CalendarDateText } from "@lifeos/contracts";
import {
  addDays,
  addMonths,
  isoWeekOf,
  monthEndOf,
  monthStartOf,
  toLocalDate,
} from "../../../../data";
import type { Wording } from "../../../../style";
import {
  areaMarkOf,
  type ComparedBar,
  type KeyFigureProps,
  type TimelineRow,
  type ZeroBar,
} from "../../../../ui";
import {
  arrivalOf,
  neededPaceOf,
  remainingKgOf,
  targetOf,
} from "../../body-view";
import { mondaysEndingWith } from "../garmin-tabs/garmin-tab-days";
import {
  NO_VALUE,
  changeText,
  changeValue,
  kgText,
  kgValue,
  tenthsOf,
  wantedSignOf,
  weeksLeftText,
} from "./body-figures";
import type { BodyTabData } from "./body-tabs";
import {
  datesBetween,
  latestWeighInOf,
  trendOn,
  weighInsOf,
  type WeighIns,
} from "./body-trend";

export const PLAN_WEEKS = 14;
export const PLAN_MONTHS = 12;

const PERCENT = 100;
const HUNDREDTHS = 100;
const DAYS_OF_A_WEEK = 7;

export interface JourneyRing {
  readonly fraction: number | null;
  readonly value: string;
  readonly detail: string | undefined;
  readonly reading: string;
}

export function journeyRingOf(
  data: BodyTabData,
  wording: Wording,
): JourneyRing {
  const words = wording.messages.studioBodyTabs.plan;
  const { journey } = data.plan;
  const target = targetOf(data.plan);
  if (
    journey.progress === null ||
    journey.startWeightKg === null ||
    journey.latestWeightKg === null ||
    target === null
  ) {
    return {
      fraction: null,
      value: NO_VALUE,
      detail: words.noJourney,
      reading: words.noJourney,
    };
  }
  const fraction = Math.min(1, Math.max(0, journey.progress));
  const value = wording.formats.formatPercentage(
    Math.round(fraction * PERCENT) / PERCENT,
  );
  const moved = Math.max(
    0,
    (journey.startWeightKg - journey.latestWeightKg) *
      Math.sign(journey.startWeightKg - target),
  );
  const detail = words.lostOfTotal(
    kgValue(moved, wording),
    kgText(Math.abs(journey.startWeightKg - target), wording),
  );
  return { fraction, value, detail, reading: `${value}, ${detail}` };
}

export interface PaceView {
  readonly bars: readonly ComparedBar[];
  readonly line: string;
  readonly summary: string;
}

function paceLineOf(
  current: number,
  needed: number,
  wanted: number,
  wording: Wording,
): string {
  const words = wording.messages.studioBodyTabs.plan;
  const gap = Math.round((current - needed) * wanted * HUNDREDTHS) / HUNDREDTHS;
  const by = wording.formats.formatWeight(Math.abs(gap));
  if (gap === 0) {
    return words.asNeeded;
  }
  return gap > 0 ? words.faster(by) : words.slower(by);
}

export function paceOf(data: BodyTabData, wording: Wording): PaceView {
  const { formats, messages } = wording;
  const words = messages.studioBodyTabs.plan;
  const current = data.plan.trend.kgPerWeek;
  const needed = neededPaceOf(data.plan);
  const neededKg = needed.kind === "pace" ? needed.kgPerWeek : null;
  const largest = Math.max(
    Math.abs(current ?? 0),
    Math.abs(neededKg ?? 0),
    Number.EPSILON,
  );
  const barOf = (
    key: string,
    label: string,
    value: number | null,
    mark: ComparedBar["mark"],
  ): ComparedBar => ({
    key,
    label,
    valueLabel:
      value === null
        ? NO_VALUE
        : formats.weightChangeParts(Math.round(value * HUNDREDTHS) / HUNDREDTHS)
            .value,
    unit: value === null ? "" : messages.studioBodyTabs.tabUnits.kg,
    note: "",
    share: value === null ? 0 : Math.abs(value) / largest,
    mark,
  });
  const wanted = wantedSignOf(data.plan);
  const paceText = (value: number | null): string =>
    value === null
      ? NO_VALUE
      : formats.formatWeeklyWeightChange(
          Math.round(value * HUNDREDTHS) / HUNDREDTHS,
        );
  return {
    summary: words.paceSummary(paceText(current), paceText(neededKg)),
    bars: [
      barOf("current", words.current, current, areaMarkOf(3)),
      barOf("needed", words.needed, neededKg, "neutral"),
    ],
    line:
      current === null
        ? words.notEnough
        : needed.kind === "passed"
          ? messages.studioBodyTabs.datePassed
          : neededKg === null
            ? words.notEnough
            : paceLineOf(
                current,
                neededKg,
                wanted === 0 ? -1 : wanted,
                wording,
              ),
  };
}

export function planFiguresOf(
  data: BodyTabData,
  wording: Wording,
): readonly KeyFigureProps[] {
  const { formats, messages } = wording;
  const words = messages.studioBodyTabs;
  const target = targetOf(data.plan);
  const remaining = target === null ? null : remainingKgOf(data.plan, target);
  const targetDate = data.plan.plan?.targetDate ?? null;
  const arrival = arrivalOf(data.plan);
  return [
    {
      label: words.plan.toGo,
      value: remaining === null ? NO_VALUE : kgValue(remaining, wording),
      unit: remaining === null ? undefined : words.tabUnits.kg,
      note:
        target === null
          ? words.plan.noTarget
          : words.strip.target(kgText(target, wording)),
    },
    {
      label: words.plan.targetDate,
      value:
        targetDate === null
          ? NO_VALUE
          : formats.formatDayMonth(toLocalDate(targetDate)),
      note:
        targetDate === null
          ? words.plan.noTarget
          : weeksLeftText(data.today, targetDate, wording),
    },
    arrival.kind === "date"
      ? {
          label: words.plan.atThisPace,
          value: formats.formatMonth(toLocalDate(arrival.date)),
          note:
            arrival.daysFromTargetDate === null
              ? String(toLocalDate(arrival.date).getFullYear())
              : `${String(toLocalDate(arrival.date).getFullYear())} · ${formats.formatDateDifference(arrival.daysFromTargetDate)}`,
        }
      : {
          label: words.plan.atThisPace,
          value: NO_VALUE,
          note:
            arrival.kind === "none"
              ? words.plan.notEnough
              : words.plan.notAtThisPace,
        },
  ];
}

export function latestTrendIn(
  weighIns: WeighIns,
  from: CalendarDateText,
  to: CalendarDateText,
): number | null {
  const dates = datesBetween(from, to);
  for (let index = dates.length - 1; index >= 0; index -= 1) {
    const date = dates[index];
    if (date !== undefined) {
      const trend = trendOn(weighIns, date);
      if (trend !== null) {
        return trend;
      }
    }
  }
  return null;
}

export interface WeekChange {
  readonly monday: CalendarDateText;
  readonly change: number | null;
  readonly current: boolean;
}

export function weekChangesOf(data: BodyTabData): readonly WeekChange[] {
  const weighIns = weighInsOf(data.weights);
  const mondays = mondaysEndingWith(data.today, PLAN_WEEKS + 1);
  const ends = mondays.map((monday) => {
    const sunday = addDays(monday, DAYS_OF_A_WEEK - 1);
    return latestTrendIn(
      weighIns,
      monday,
      sunday > data.today ? data.today : sunday,
    );
  });
  return mondays.slice(1).map((monday, index) => {
    const end = ends[index + 1] ?? null;
    const before = ends[index] ?? null;
    return {
      monday,
      change: end === null || before === null ? null : end - before,
      current: index === mondays.length - 2,
    };
  });
}

function atNeededPace(
  change: number,
  needed: number | null,
  wanted: number,
): boolean {
  return needed !== null && wanted !== 0 && change * wanted >= needed * wanted;
}

export interface WeeklyBars {
  readonly bars: readonly ZeroBar[];
  readonly summary: string;
  readonly empty: boolean;
}

export function weeklyBarsOf(data: BodyTabData, wording: Wording): WeeklyBars {
  const { formats, messages } = wording;
  const words = messages.studioBodyTabs.plan;
  const needed = neededPaceOf(data.plan);
  const neededKg = needed.kind === "pace" ? needed.kgPerWeek : null;
  const wanted = wantedSignOf(data.plan);
  const weeks = weekChangesOf(data);
  const bars = weeks.map(({ monday, change, current }): ZeroBar => {
    const label = formats.formatWeekNumber(isoWeekOf(monday));
    const rounded = change === null ? null : tenthsOf(change);
    return {
      key: monday,
      title: formats.formatWeekName(isoWeekOf(monday)),
      label,
      value: change,
      valueLabel: rounded === null ? "" : changeValue(rounded, wording),
      valueText:
        change === null
          ? words.noWeek
          : words.weekValue(changeText(change, wording), current),
      strong: change !== null && atNeededPace(change, neededKg, wanted),
      current,
    };
  });
  const present = weeks.filter(({ change }) => change !== null).length;
  return {
    bars,
    summary: present === 0 ? words.noWeekly : words.weeklySummary(present),
    empty: present === 0,
  };
}

export interface MonthChange {
  readonly month: CalendarDateText;
  readonly change: number | null;
}

export function monthChangesOf(data: BodyTabData): readonly MonthChange[] {
  const weighIns = weighInsOf(data.weights);
  const thisMonth = monthStartOf(data.today);
  const months = Array.from({ length: PLAN_MONTHS + 1 }, (_, index) =>
    addMonths(thisMonth, index - PLAN_MONTHS),
  );
  const ends = months.map((month) => {
    const end = monthEndOf(month);
    return latestTrendIn(weighIns, month, end > data.today ? data.today : end);
  });
  return months.slice(1).map((month, index) => {
    const end = ends[index + 1] ?? null;
    const before = ends[index] ?? null;
    return {
      month,
      change: end === null || before === null ? null : end - before,
    };
  });
}

export function planTimelineOf(
  data: BodyTabData,
  wording: Wording,
): readonly TimelineRow[] {
  const { formats, messages } = wording;
  const words = messages.studioBodyTabs.plan;
  const { journey } = data.plan;
  const target = targetOf(data.plan);
  const targetDate = data.plan.plan?.targetDate ?? null;
  const arrival = arrivalOf(data.plan);
  const latest = latestWeighInOf(weighInsOf(data.weights), data.today);
  const dateText = (date: CalendarDateText): string =>
    formats.formatDayMonthYear(toLocalDate(date));
  return [
    {
      key: "start",
      label: words.start,
      date: journey.startDate === null ? NO_VALUE : dateText(journey.startDate),
      value:
        journey.startWeightKg === null
          ? NO_VALUE
          : kgText(journey.startWeightKg, wording),
      kind: "past",
    },
    {
      key: "today",
      label: words.today,
      date: dateText(data.today),
      value: latest === null ? NO_VALUE : kgText(latest.kg, wording),
      kind: "now",
    },
    {
      key: "arrival",
      label: words.atThisPace,
      date:
        arrival.kind === "date"
          ? dateText(arrival.date)
          : arrival.kind === "none"
            ? words.notEnough
            : words.notAtThisPace,
      value:
        arrival.kind === "date" && target !== null
          ? kgText(target, wording)
          : NO_VALUE,
      kind: "ahead",
    },
    {
      key: "target",
      label: words.target,
      date: targetDate === null ? NO_VALUE : dateText(targetDate),
      value: target === null ? NO_VALUE : kgText(target, wording),
      kind: "goal",
    },
  ];
}

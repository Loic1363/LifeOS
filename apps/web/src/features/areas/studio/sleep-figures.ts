import type {
  CalendarDateText,
  GarminDay,
  GarminNight,
} from "@lifeos/contracts";
import { addDays, daysBetween, toLocalDate } from "../../../data";
import type { Wording } from "../../../style";
import type { NightBar, NightSpan, StageName } from "../../../ui";
import { lastDays } from "../garmin-view";
import type { PeriodAverage } from "./recent-averages";

export const STAGES: readonly StageName[] = ["deep", "rem", "light", "awake"];
export const SHORT_NIGHTS = 7;

const NO_VALUE = "–";
const MINUTES_PER_HOUR = 60;
const MINUTES_PER_DAY = 1440;
const LEAST_NIGHTS_FOR_A_BEST = 3;

export function stageSecondsOf(
  night: GarminNight,
  stage: StageName,
): number | null {
  switch (stage) {
    case "deep":
      return night.deepSeconds;
    case "rem":
      return night.remSeconds;
    case "light":
      return night.lightSeconds;
    case "awake":
      return night.awakeSeconds;
  }
}

export const scoreOf = (day: GarminDay): number | null =>
  day.sleep?.score ?? null;

function timeOf(localDateTime: string): string {
  return localDateTime.slice(11, 16);
}

function minutesFrom(day: CalendarDateText, localDateTime: string): number {
  const [hours = 0, minutes = 0] = timeOf(localDateTime).split(":").map(Number);
  return (
    daysBetween(day, localDateTime.slice(0, 10)) * MINUTES_PER_DAY +
    hours * MINUTES_PER_HOUR +
    minutes
  );
}

export function nightSpanOf({ date, sleep }: GarminDay): NightSpan | null {
  if (sleep?.startLocal == null || sleep.endLocal === null) {
    return null;
  }
  const from = minutesFrom(date, sleep.startLocal);
  const to = minutesFrom(date, sleep.endLocal);
  return to > from ? { from, to } : null;
}

function dayMonth(date: CalendarDateText, { formats }: Wording): string {
  return formats.formatDayMonth(toLocalDate(date));
}

export function periodOfNights(
  days: readonly GarminDay[],
  wording: Wording,
): string {
  const first = days[0];
  const last = days.at(-1);
  return first === undefined || last === undefined
    ? ""
    : wording.messages.studioSleep.period(
        days.length,
        dayMonth(first.date, wording),
        dayMonth(last.date, wording),
      );
}

export function nightText(
  day: GarminDay,
  { formats, messages }: Wording,
): string {
  const words = messages.studioSleep;
  const night = day.sleep;
  if (night === null) {
    return words.nights.notRecorded;
  }
  const stages = STAGES.flatMap((stage) => {
    const seconds = stageSecondsOf(night, stage);
    return seconds === null
      ? []
      : [`${words.stages.inText[stage]} ${formats.formatDuration(seconds)}`];
  });
  const times =
    night.startLocal === null || night.endLocal === null
      ? []
      : [words.nights.times(timeOf(night.startLocal), timeOf(night.endLocal))];
  return [
    night.totalSeconds === null
      ? NO_VALUE
      : formats.formatDuration(night.totalSeconds),
    ...(stages.length === 0 ? [] : [stages.join(", ")]),
    ...times,
    night.score === null
      ? words.nights.noScore
      : words.nights.scoreOf(night.score),
  ].join(" · ");
}

export function nightBarsOf(
  days: readonly GarminDay[],
  current: CalendarDateText,
  today: CalendarDateText,
  wording: Wording,
): readonly NightBar[] {
  const { formats, messages } = wording;
  const words = messages.studioSleep.nights;
  return [...days].reverse().map((day) => {
    const night = day.sleep;
    const name = formats.formatDate(toLocalDate(day.date));
    return {
      key: day.date,
      name: day.date === today ? words.lastNight : name,
      title: name,
      score: night?.score == null ? NO_VALUE : String(night.score),
      asleep:
        night?.totalSeconds == null
          ? NO_VALUE
          : formats.formatDuration(night.totalSeconds),
      span: nightSpanOf(day),
      withoutSpan: night === null ? words.notRecorded : words.noTimes,
      stages:
        night === null
          ? []
          : STAGES.flatMap((stage) => {
              const seconds = stageSecondsOf(night, stage);
              return seconds === null ? [] : [{ stage, seconds }];
            }),
      valueText: nightText(day, wording),
      current: day.date === current,
    };
  });
}

export function nightsSummary(
  days: readonly GarminDay[],
  asleep: PeriodAverage | null,
  wording: Wording,
): string {
  const { studioSleep, studioWindow } = wording.messages;
  const period = periodOfNights(days, wording);
  return asleep === null
    ? studioSleep.nights.noDuration(period)
    : studioSleep.nights.summary(
        period,
        wording.formats.formatDuration(asleep.value),
        studioWindow.over.nights(asleep.periods),
      );
}

export function nightsAround(
  days: readonly GarminDay[],
  chosen: CalendarDateText,
  count: number,
): readonly GarminDay[] {
  const recent = lastDays(days, count);
  return recent.some(({ date }) => date === chosen)
    ? recent
    : lastDays(
        days.filter(({ date }) => date <= chosen),
        count,
      );
}

export function bestInNights(
  days: readonly GarminDay[],
  chosen: CalendarDateText,
): number | null {
  const scores = days
    .filter(({ date }) => date <= chosen)
    .map(scoreOf)
    .reverse();
  const score = scores[0];
  if (score == null) {
    return null;
  }
  const matched = scores
    .slice(1)
    .findIndex((earlier) => earlier !== null && earlier >= score);
  const nights = matched === -1 ? scores.length : matched + 1;
  return nights >= LEAST_NIGHTS_FOR_A_BEST ? nights : null;
}

export function nightTitle(
  chosen: CalendarDateText,
  { formats, messages }: Wording,
): string {
  const evening = toLocalDate(addDays(chosen, -1));
  return messages.studioSleep.nightOf(
    `${formats.formatWeekdayInFull(evening)} ${formats.formatDayOfMonth(evening)}`,
    formats.formatDayInFull(toLocalDate(chosen)),
  );
}

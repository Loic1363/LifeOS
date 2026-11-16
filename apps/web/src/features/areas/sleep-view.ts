import {
  CHART_WINDOWS,
  type GarminDay,
  type GarminNight,
} from "@lifeos/contracts";
import { formatDuration } from "../../style";
import type {
  ChartBar,
  ChartLegendItem,
  ChartSegment,
  KpiCardProps,
} from "../../ui";
import { NO_VALUE } from "../today/day-kpis";
import {
  averageOf,
  garminDayBar,
  lastDays,
  periodOfDays,
  presentValues,
} from "./garmin-view";

export const SLEEP_NIGHTS = CHART_WINDOWS.sleepNights;
export const SECONDS_PER_HOUR = 3600;
export const SHORT_AVERAGE_NIGHTS = 7;

export const STAGE_LEGEND: readonly ChartLegendItem[] = [
  { label: "Deep", tone: "strongest" },
  { label: "REM", tone: "strong" },
  { label: "Light", tone: "soft" },
  { label: "Awake", tone: "softest" },
];

export interface SleepView {
  readonly hasData: boolean;
  readonly averages: readonly KpiCardProps[];
  readonly scores: readonly ChartBar[];
  readonly scoreSummary: string;
  readonly stages: readonly ChartBar[];
  readonly stageSummary: string;
}

const scoreOf = (day: GarminDay): number | null => day.sleep?.score ?? null;

function hoursOf(seconds: number | null): number {
  return (seconds ?? 0) / SECONDS_PER_HOUR;
}

function stageSegments(night: GarminNight): readonly ChartSegment[] {
  return [
    { key: "deep", value: hoursOf(night.deepSeconds), tone: "strongest" },
    { key: "rem", value: hoursOf(night.remSeconds), tone: "strong" },
    { key: "light", value: hoursOf(night.lightSeconds), tone: "soft" },
    { key: "awake", value: hoursOf(night.awakeSeconds), tone: "softest" },
  ];
}

function stagesText(night: GarminNight): string {
  const stage = (label: string, seconds: number | null) =>
    seconds === null ? [] : [`${label} ${formatDuration(seconds)}`];
  const total =
    night.totalSeconds === null ? NO_VALUE : formatDuration(night.totalSeconds);
  const stages = [
    ...stage("deep", night.deepSeconds),
    ...stage("REM", night.remSeconds),
    ...stage("light", night.lightSeconds),
    ...stage("awake", night.awakeSeconds),
  ];
  return stages.length === 0 ? total : `${total} · ${stages.join(", ")}`;
}

function stageBar(day: GarminDay): ChartBar {
  const night = day.sleep;
  if (night === null) {
    return garminDayBar(day, 0, "No sleep recorded");
  }
  const segments = stageSegments(night);
  const height = segments.reduce((sum, segment) => sum + segment.value, 0);
  return garminDayBar(day, height, stagesText(night), { segments });
}

function averageCard(days: readonly GarminDay[], nights: number): KpiCardProps {
  const label = `Average score · ${String(nights)} nights`;
  const scores = presentValues(lastDays(days, nights), scoreOf);
  const average = averageOf(scores);
  if (average === null) {
    return { label, value: NO_VALUE, comparison: "No score in these nights" };
  }
  return {
    label,
    value: String(Math.round(average)),
    comparison: `${String(scores.length)} of ${String(nights)} nights scored`,
  };
}

function scoreSummary(days: readonly GarminDay[]): string {
  const scores = presentValues(days, scoreOf);
  const average = averageOf(scores);
  const latest = days.at(-1);
  const latestScore = latest === undefined ? null : scoreOf(latest);
  return [
    average === null
      ? `${periodOfDays(days)}: no sleep score.`
      : `${periodOfDays(days)}: an average score of ${String(Math.round(average))}.`,
    latestScore === null ? "" : `Last night ${String(latestScore)}.`,
  ]
    .filter((part) => part !== "")
    .join(" ");
}

function stageSummary(days: readonly GarminDay[]): string {
  const totals = presentValues(days, (day) => day.sleep?.totalSeconds ?? null);
  const average = averageOf(totals);
  return average === null
    ? `${periodOfDays(days)}: no sleep duration.`
    : `${periodOfDays(days)}: on average ${formatDuration(average)} of sleep a night, split into deep, REM, light and awake time.`;
}

export function sleepView(days: readonly GarminDay[]): SleepView {
  const nights = lastDays(days, SLEEP_NIGHTS);
  return {
    hasData: nights.some((day) => day.sleep !== null),
    averages: [
      averageCard(nights, SHORT_AVERAGE_NIGHTS),
      averageCard(nights, SLEEP_NIGHTS),
    ],
    scores: nights.map((day) => {
      const score = scoreOf(day);
      return score === null
        ? garminDayBar(day, 0, "No score")
        : garminDayBar(day, score, String(score));
    }),
    scoreSummary: scoreSummary(nights),
    stages: nights.map(stageBar),
    stageSummary: stageSummary(nights),
  };
}

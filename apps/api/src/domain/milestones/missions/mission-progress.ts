import type { CalendarDate } from "../../calendar/calendar-date.js";
import type { LifeHistory } from "../life-history.js";
import {
  type DrawnMission,
  type MissionPeriod,
  amountText,
  leadsWithAmount,
} from "./mission.js";
import { MISSION_FAMILY_RULES } from "./mission-families.js";
import {
  evaluationWindow,
  periodKeyOf,
  periodOfKey,
} from "./mission-period.js";

export interface MissionProgress {
  readonly mission: DrawnMission;
  readonly value: number;
  readonly completed: boolean;
  readonly text: string;
}

export interface MissionSource {
  readonly periodKey: string;
  readonly period: MissionPeriod;
  readonly missionId: string;
}

export const DONE_TEXT = "Done";
export const NOT_YET_TEXT = "Not yet";

const SOURCE_SEPARATOR = ":";
const REACHED_MARGIN = 1e-9;
const NUMBER_LOCALE = "en-US";

export function missionSourceId(mission: DrawnMission): string {
  return `${periodKeyOf(mission.period, mission.periodStart)}${SOURCE_SEPARATOR}${mission.missionId}`;
}

export function missionSourceOf(sourceId: string): MissionSource | null {
  const cut = sourceId.indexOf(SOURCE_SEPARATOR);
  if (cut <= 0 || cut === sourceId.length - 1) {
    return null;
  }
  const periodKey = sourceId.slice(0, cut);
  return {
    periodKey,
    period: periodOfKey(periodKey),
    missionId: sourceId.slice(cut + 1),
  };
}

export function missionValue(
  mission: DrawnMission,
  history: LifeHistory,
  missionsStart: CalendarDate,
): number {
  return MISSION_FAMILY_RULES[mission.family].value(
    history,
    mission.parameters,
    evaluationWindow(mission.period, mission.periodStart, missionsStart),
  );
}

export function reachesAmount(value: number, amount: number): boolean {
  return value + REACHED_MARGIN >= amount;
}

function flooredTo(value: number, decimals: number): number {
  const scale = 10 ** decimals;
  return Math.floor(value * scale + REACHED_MARGIN) / scale;
}

function valueText(value: number, decimals: number): string {
  return value.toLocaleString(NUMBER_LOCALE, {
    maximumFractionDigits: decimals,
  });
}

export function progressOf(
  mission: DrawnMission,
  measured: number,
  completed: boolean,
): MissionProgress {
  const { decimals } = MISSION_FAMILY_RULES[mission.family];
  const value = flooredTo(Math.max(0, measured), decimals);
  const reached = valueText(value, decimals);
  const text = completed
    ? DONE_TEXT
    : leadsWithAmount(mission.name, mission.amount)
      ? `${reached} of ${mission.name}`
      : mission.amount === 1
        ? NOT_YET_TEXT
        : `${reached} of ${amountText(mission.amount)}`;
  return { mission, value, completed, text };
}

import type { CalendarDate } from "../../calendar/calendar-date.js";
import {
  ACHIEVEMENT_CATEGORIES,
  type AchievementCategory,
} from "../achievements/achievement.js";
import type { Parameters } from "../achievements/parameters.js";

export const MISSION_PERIODS = ["day", "week"] as const;

export type MissionPeriod = (typeof MISSION_PERIODS)[number];

export const MISSIONS_PER_PERIOD = 3;

export const MISSION_FAMILIES = [
  "repetitions",
  "hold-seconds",
  "gym-sessions",
  "steps",
  "runs",
  "running-distance",
  "episodes",
  "pages-read",
  "new-words",
  "outings",
  "alcohol-free-days",
  "water-litres",
  "water-days",
  "days-logged",
  "nights",
] as const;

export type MissionFamily = (typeof MISSION_FAMILIES)[number];

export const MISSION_GOALS = [
  "weeklyGymSessions",
  "weeklyRunningKm",
  "weeklyAlcoholFreeDays",
  "weeklyEnglishEpisodes",
  "weeklyPagesRead",
  "weeklyOutings",
] as const;

export type MissionGoal = (typeof MISSION_GOALS)[number];

export type MissionAmount =
  | { readonly kind: "fixed"; readonly value: number }
  | { readonly kind: "goal"; readonly goal: MissionGoal };

export const MISSION_CATEGORIES: readonly AchievementCategory[] =
  ACHIEVEMENT_CATEGORIES.filter((category) => category !== "plans");

export interface MissionDefinition {
  readonly id: string;
  readonly period: MissionPeriod;
  readonly category: AchievementCategory;
  readonly name: string;
  readonly family: MissionFamily;
  readonly parameters: Parameters;
  readonly amount: MissionAmount;
  readonly coins: number;
}

export type MissionBonuses = Readonly<Record<MissionPeriod, number>>;

export interface MissionCatalogue {
  readonly bonus: MissionBonuses;
  readonly missions: readonly MissionDefinition[];
}

export interface DrawnMission {
  readonly period: MissionPeriod;
  readonly periodStart: CalendarDate;
  readonly position: number;
  readonly missionId: string;
  readonly category: AchievementCategory;
  readonly family: MissionFamily;
  readonly parameters: Parameters;
  readonly name: string;
  readonly amount: number;
  readonly coins: number;
}

const AMOUNT_PLACE = "{n}";
const PLURAL_PLACE = "{s}";
const NUMBER_LOCALE = "en-US";
const AMOUNT_DECIMALS = 1;

export function amountText(amount: number): string {
  return amount.toLocaleString(NUMBER_LOCALE, {
    maximumFractionDigits: AMOUNT_DECIMALS,
  });
}

export function leadsWithAmount(name: string, amount: number): boolean {
  return name.startsWith(`${amountText(amount)} `);
}

export function missionName(nameTemplate: string, amount: number): string {
  return nameTemplate
    .replaceAll(AMOUNT_PLACE, amountText(amount))
    .replaceAll(PLURAL_PLACE, amount === 1 ? "" : "s");
}

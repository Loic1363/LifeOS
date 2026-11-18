import type { CalendarDate } from "../../calendar/calendar-date.js";
import {
  type Goals,
  WEEKLY_ALCOHOL_FREE_DAYS_DEFAULT,
  WEEKLY_ENGLISH_EPISODES_DEFAULT,
  WEEKLY_GYM_SESSIONS_DEFAULT,
  WEEKLY_OUTINGS_DEFAULT,
  WEEKLY_PAGES_READ_DEFAULT,
} from "../../goals/goals.js";
import type { AchievementCategory } from "../achievements/achievement.js";
import {
  type DrawnMission,
  MISSIONS_PER_PERIOD,
  type MissionDefinition,
  type MissionGoal,
  type MissionPeriod,
  missionName,
} from "./mission.js";
import { periodKeyOf } from "./mission-period.js";

export interface MissionDraw {
  readonly period: MissionPeriod;
  readonly periodStart: CalendarDate;
  readonly definitions: readonly MissionDefinition[];
  readonly previous: readonly DrawnMission[];
  readonly eligible: readonly AchievementCategory[];
  readonly goals: Goals;
}

interface Candidate {
  readonly definition: MissionDefinition;
  readonly amount: number;
  readonly order: number;
}

type Pass = (candidate: Candidate, taken: readonly Candidate[]) => boolean;

const FNV_OFFSET_BASIS = 0x811c9dc5;
const FNV_PRIME = 0x01000193;
const KEY_SEPARATOR = ":";

export function fnv1a(text: string): number {
  let hash = FNV_OFFSET_BASIS;
  for (let index = 0; index < text.length; index += 1) {
    hash = Math.imul(hash ^ text.charCodeAt(index), FNV_PRIME) >>> 0;
  }
  return hash;
}

export function goalAmount(goal: MissionGoal, goals: Goals): number | null {
  switch (goal) {
    case "weeklyGymSessions":
      return goals.weeklyGymSessions ?? WEEKLY_GYM_SESSIONS_DEFAULT;
    case "weeklyRunningKm":
      return goals.weeklyRunningKm;
    case "weeklyAlcoholFreeDays":
      return goals.weeklyAlcoholFreeDays ?? WEEKLY_ALCOHOL_FREE_DAYS_DEFAULT;
    case "weeklyEnglishEpisodes":
      return goals.weeklyEnglishEpisodes ?? WEEKLY_ENGLISH_EPISODES_DEFAULT;
    case "weeklyPagesRead":
      return goals.weeklyPagesRead ?? WEEKLY_PAGES_READ_DEFAULT;
    case "weeklyOutings":
      return goals.weeklyOutings ?? WEEKLY_OUTINGS_DEFAULT;
  }
}

export function resolvedAmount(
  definition: MissionDefinition,
  goals: Goals,
): number | null {
  const amount =
    definition.amount.kind === "fixed"
      ? definition.amount.value
      : goalAmount(definition.amount.goal, goals);
  return amount === null || amount <= 0 ? null : amount;
}

function candidatesOf(draw: MissionDraw): readonly Candidate[] {
  const periodKey = periodKeyOf(draw.period, draw.periodStart);
  const previousIds = draw.previous.map((mission) => mission.missionId);
  return draw.definitions
    .flatMap((definition) => {
      const amount = resolvedAmount(definition, draw.goals);
      return definition.period !== draw.period ||
        !draw.eligible.includes(definition.category) ||
        previousIds.includes(definition.id) ||
        amount === null
        ? []
        : [
            {
              definition,
              amount,
              order: fnv1a(`${periodKey}${KEY_SEPARATOR}${definition.id}`),
            },
          ];
    })
    .sort(
      (left, right) =>
        left.order - right.order ||
        left.definition.id.localeCompare(right.definition.id),
    );
}

function categoriesOf(taken: readonly Candidate[]): readonly string[] {
  return taken.map((candidate) => candidate.definition.category);
}

function taking(
  candidates: readonly Candidate[],
  alreadyTaken: readonly Candidate[],
  pass: Pass,
): readonly Candidate[] {
  return candidates.reduce<readonly Candidate[]>(
    (taken, candidate) =>
      taken.length < MISSIONS_PER_PERIOD &&
      !taken.includes(candidate) &&
      pass(candidate, taken)
        ? [...taken, candidate]
        : taken,
    alreadyTaken,
  );
}

export function drawMissions(draw: MissionDraw): readonly DrawnMission[] {
  const candidates = candidatesOf(draw);
  const previousCategories = draw.previous.map((mission) => mission.category);
  const newCategory: Pass = (candidate, taken) =>
    !categoriesOf(taken).includes(candidate.definition.category);
  const freshCategory: Pass = (candidate, taken) =>
    newCategory(candidate, taken) &&
    !previousCategories.includes(candidate.definition.category);
  const newFamily: Pass = (candidate, taken) =>
    !taken.some(
      (other) => other.definition.family === candidate.definition.family,
    );
  const taken = [freshCategory, newCategory, newFamily].reduce<
    readonly Candidate[]
  >((kept, pass) => taking(candidates, kept, pass), []);
  return taken.map(({ definition, amount }, index) => ({
    period: draw.period,
    periodStart: draw.periodStart,
    position: index + 1,
    missionId: definition.id,
    category: definition.category,
    family: definition.family,
    parameters: definition.parameters,
    name: missionName(definition.name, amount),
    amount,
    coins: definition.coins,
  }));
}

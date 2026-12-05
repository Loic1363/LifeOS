import type { CalendarDate } from "../calendar/calendar-date.js";
import type { DayLog } from "../day/day-log.js";
import type { GarminActivity, GarminSleep } from "../garmin/garmin-records.js";
import type { Goals } from "../goals/goals.js";
import type { DaySets } from "../gym/gym-session.js";
import type { SettledOccurrence } from "../plans/occurrence.js";
import type { LoggedWeight } from "../weight/logged-weight.js";
import { weightPlanOf } from "../weight/weight-plan.js";
import {
  type AlcoholCriterion,
  alcoholCriterion,
  alcoholDaysFrom,
} from "./alcohol-criterion.js";
import {
  type EnglishEpisodesCriterion,
  type EpisodeViewing,
  type WatchedVideo,
  englishEpisodesCriterion,
} from "./english-episodes-criterion.js";
import { type GymCriterion, gymCriterion } from "./gym-criterion.js";
import {
  type HomeUpkeepCriterion,
  homeUpkeepCriterion,
} from "./home-upkeep-criterion.js";
import {
  type OutingsCriterion,
  outingsCriterion,
} from "./outings-criterion.js";
import {
  type BookMarks,
  type ReadingCriterion,
  readingCriterion,
} from "./reading-criterion.js";
import {
  type RunningCriterion,
  runningCriterion,
} from "./running-criterion.js";
import {
  SCORE_MAXIMUM,
  SCORE_PILLAR_MAXIMUM,
  type ScorePillarKey,
  type ScorePillarState,
} from "./score-rules.js";
import { type ScoreWindow, scoreWindowEndingOn } from "./score-window.js";
import { type SleepCriterion, sleepCriterion } from "./sleep-criterion.js";
import {
  type VocabularyCriterion,
  vocabularyCriterion,
} from "./vocabulary-criterion.js";
import {
  type WeightCriterion,
  weightCriterion,
  weightsFrom,
} from "./weight-criterion.js";

export type ScoreCriterion =
  | SleepCriterion
  | AlcoholCriterion
  | RunningCriterion
  | WeightCriterion
  | GymCriterion
  | HomeUpkeepCriterion
  | EnglishEpisodesCriterion
  | ReadingCriterion
  | VocabularyCriterion
  | OutingsCriterion;

export interface ScorePillar {
  readonly key: ScorePillarKey;
  readonly points: number;
  readonly maximum: number;
  readonly state: ScorePillarState;
  readonly criteria: readonly ScoreCriterion[];
}

export interface EvolutionScore {
  readonly date: CalendarDate;
  readonly window: ScoreWindow;
  readonly total: number;
  readonly maximum: number;
  readonly pillars: readonly ScorePillar[];
}

export interface LearningSources {
  readonly viewings: readonly EpisodeViewing[];
  readonly videos: readonly WatchedVideo[];
  readonly books: readonly BookMarks[];
  readonly senseDays: readonly CalendarDate[];
}

export const NO_LEARNING: LearningSources = {
  viewings: [],
  videos: [],
  books: [],
  senseDays: [],
};

export interface ScoreSources {
  readonly days: readonly DayLog[];
  readonly weights: readonly LoggedWeight[];
  readonly sleeps: readonly GarminSleep[];
  readonly activities: readonly GarminActivity[];
  readonly gymDays: readonly DaySets[];
  readonly homeOccurrences: readonly SettledOccurrence[];
  readonly learning: LearningSources;
  readonly goals: Goals;
  readonly weightCountedFrom?: CalendarDate | null;
}

export interface DateSpan {
  readonly from: CalendarDate;
  readonly to: CalendarDate;
}

export interface ScoreSourceSpans {
  readonly days: DateSpan;
  readonly weights: DateSpan;
  readonly garmin: DateSpan;
  readonly gym: DateSpan;
  readonly viewings: DateSpan;
}

export function scoreSourceSpans(
  earliestDate: CalendarDate,
  latestDate: CalendarDate,
): ScoreSourceSpans {
  const earliestWindow = scoreWindowEndingOn(earliestDate);
  return {
    days: { from: alcoholDaysFrom(earliestWindow), to: latestDate },
    weights: { from: weightsFrom(earliestWindow), to: latestDate },
    garmin: { from: earliestWindow.from, to: latestDate },
    gym: { from: earliestWindow.from, to: latestDate },
    viewings: { from: earliestWindow.from, to: latestDate },
  };
}

function sumOf(criteria: readonly ScoreCriterion[]): number {
  return criteria.reduce((total, criterion) => total + criterion.points, 0);
}

function trackedPillar(
  key: ScorePillarKey,
  criteria: readonly ScoreCriterion[],
): ScorePillar {
  return {
    key,
    points: sumOf(criteria),
    maximum: SCORE_PILLAR_MAXIMUM[key],
    state: "tracked",
    criteria,
  };
}

export function evolutionScore(
  sources: ScoreSources,
  date: CalendarDate,
): EvolutionScore {
  const window = scoreWindowEndingOn(date);
  const { days, goals, learning } = sources;
  const pillars = [
    trackedPillar("health", [
      sleepCriterion(sources.sleeps, window),
      alcoholCriterion(days, window, goals),
      runningCriterion(sources.activities, window, goals.weeklyRunningKm),
      weightCriterion(
        sources.weights,
        window,
        weightPlanOf(goals),
        sources.weightCountedFrom ?? null,
      ),
      gymCriterion(sources.gymDays, window, goals.weeklyGymSessions),
      homeUpkeepCriterion(sources.homeOccurrences, window),
    ]),
    trackedPillar("learning", [
      englishEpisodesCriterion(
        learning.viewings,
        learning.videos,
        window,
        goals.weeklyEnglishEpisodes,
      ),
      readingCriterion(learning.books, window, goals.weeklyPagesRead),
      vocabularyCriterion(learning.senseDays, window, goals.weeklyNewSenses),
    ]),
    trackedPillar("social", [
      outingsCriterion(days, window, goals.weeklyOutings),
    ]),
  ];
  return {
    date,
    window,
    total: pillars.reduce((total, pillar) => total + pillar.points, 0),
    maximum: SCORE_MAXIMUM,
    pillars,
  };
}

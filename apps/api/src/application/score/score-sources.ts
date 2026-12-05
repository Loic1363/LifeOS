import type { CalendarDate } from "../../domain/calendar/calendar-date.js";
import { newSenseDays } from "../../domain/learning/new-senses.js";
import { settledHomeOccurrences } from "../../domain/plans/home-upkeep.js";
import {
  type LearningSources,
  type ScoreSourceSpans,
  type ScoreSources,
  scoreSourceSpans,
} from "../../domain/score/evolution-score.js";
import type { DayLogRepository } from "../day-log/day-log-repository.js";
import type { GarminRecordRepository } from "../garmin/garmin-record-repository.js";
import type { GoalsRepository } from "../goals/goals-repository.js";
import type { GymRepository } from "../gym/gym-repository.js";
import type { BookRepository } from "../learning/book-repository.js";
import type { SeriesRepository } from "../learning/series-repository.js";
import type { VideoRepository } from "../learning/video-repository.js";
import type { VocabularyRepository } from "../learning/vocabulary-repository.js";
import type { PlanTimelineSource } from "../plans/current-plan-timelines.js";

export interface ScoreRepositories {
  readonly dayLogs: DayLogRepository;
  readonly garminRecords: GarminRecordRepository;
  readonly goals: GoalsRepository;
  readonly gym: GymRepository;
  readonly series: SeriesRepository;
  readonly videos: VideoRepository;
  readonly books: BookRepository;
  readonly vocabulary: VocabularyRepository;
  readonly plans: PlanTimelineSource;
}

async function loadLearningSources(
  repositories: ScoreRepositories,
  spans: ScoreSourceSpans,
): Promise<LearningSources> {
  const [viewings, videos, books, words] = await Promise.all([
    repositories.series.findViewingsBetween(
      spans.viewings.from,
      spans.viewings.to,
    ),
    repositories.videos.findBetween(spans.viewings.from, spans.viewings.to),
    repositories.books.list(),
    repositories.vocabulary.list(),
  ]);
  return {
    viewings,
    videos,
    books: books.map((book) => book.marks),
    senseDays: newSenseDays(words),
  };
}

export async function loadScoreSources(
  repositories: ScoreRepositories,
  earliestDate: CalendarDate,
  latestDate: CalendarDate,
): Promise<ScoreSources> {
  const spans = scoreSourceSpans(earliestDate, latestDate);
  const { dayLogs, garminRecords } = repositories;
  const [days, weights, sleeps, activities, gymDays, learning, goals, plans] =
    await Promise.all([
      dayLogs.findRange(spans.days.from, spans.days.to),
      dayLogs.listWeights(spans.weights.from, spans.weights.to),
      garminRecords.findSleeps(spans.garmin.from, spans.garmin.to),
      garminRecords.findActivities(spans.garmin.from, spans.garmin.to),
      repositories.gym.countSetsPerDay(spans.gym.from, spans.gym.to),
      loadLearningSources(repositories, spans),
      repositories.goals.load(),
      repositories.plans.timelines(),
    ]);
  return {
    days,
    weights,
    sleeps,
    activities,
    gymDays,
    homeOccurrences: settledHomeOccurrences(plans),
    learning,
    goals,
  };
}

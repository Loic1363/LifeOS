import {
  type CalendarDate,
  addDays,
  compareCalendarDates,
} from "../../domain/calendar/calendar-date.js";
import { defaultEntryDate } from "../../domain/calendar/entry-date.js";
import { DAYS_PER_WEEK } from "../../domain/calendar/iso-week.js";
import {
  isCounted,
  scoreSourcesCountedFrom,
} from "../../domain/fresh-start/counted-history.js";
import { evolutionScore } from "../../domain/score/evolution-score.js";
import {
  scoreChangeReference,
  scoreWeekDates,
} from "../../domain/score/score-history.js";
import { COMPARED_DAYS } from "../../domain/social/outing-day-comparisons.js";
import { periodEndingOn } from "../../domain/social/social-outing.js";
import {
  type SocialOverview,
  socialOverview,
} from "../../domain/social/social-overview.js";
import { SCORE_WEEKS_READ } from "../../domain/social/social-score.js";
import type { Clock } from "../clock.js";
import { requirePastOrPresentDate } from "../day-log/day-date.js";
import {
  NEVER_RESET,
  type TrackingStartReader,
  countedFrom,
} from "../fresh-start/tracking-start-reader.js";
import type { PeopleRepository } from "../people/people-repository.js";
import {
  type ScoreRepositories,
  loadScoreSources,
} from "../score/score-sources.js";

export interface SocialRepositories extends ScoreRepositories {
  readonly people: PeopleRepository;
}

function earlierOf(left: CalendarDate, right: CalendarDate): CalendarDate {
  return compareCalendarDates(left, right) <= 0 ? left : right;
}

function firstOf(dates: readonly CalendarDate[]): CalendarDate | null {
  return dates.reduce<CalendarDate | null>(
    (first, date) => (first === null ? date : earlierOf(first, date)),
    null,
  );
}

export class GetSocialOverview {
  constructor(
    private readonly repositories: SocialRepositories,
    private readonly clock: Clock,
    private readonly trackingStart: TrackingStartReader = NEVER_RESET,
  ) {}

  async execute(dateText?: string): Promise<SocialOverview> {
    const date =
      dateText === undefined
        ? defaultEntryDate(this.clock.now())
        : requirePastOrPresentDate(dateText, this.clock);
    const reference = scoreChangeReference(date);
    const weekDates = scoreWeekDates(
      addDays(date, -(SCORE_WEEKS_READ - 1) * DAYS_PER_WEEK),
      date,
    );
    const earliest = earlierOf(reference, weekDates[0]?.date ?? date);
    const compared = periodEndingOn(date, COMPARED_DAYS);
    const { dayLogs, garminRecords, people } = this.repositories;
    const [loaded, start, loggedDates, outings, days, sleeps] =
      await Promise.all([
        loadScoreSources(this.repositories, earliest, date),
        countedFrom(this.trackingStart),
        dayLogs.listLoggedDates(),
        people.listOutingsThrough(date),
        dayLogs.findRange(compared.from, date),
        garminRecords.findSleeps(compared.from, date),
      ]);
    const sources = scoreSourcesCountedFrom(loaded, start);
    return socialOverview({
      date,
      weeklyGoal: loaded.goals.weeklyOutings,
      countedFrom: start,
      firstLoggedDay: firstOf(loggedDates),
      outings,
      days,
      nights: sleeps.map((sleep) => ({ date: sleep.date, score: sleep.score })),
      score: {
        current: evolutionScore(sources, date),
        earlier: evolutionScore(sources, reference),
        history: weekDates
          .filter((week) => start === null || isCounted(week.date, start))
          .map(({ week, date: weekDate }) => ({
            week,
            date: weekDate,
            score: evolutionScore(sources, weekDate),
          })),
      },
    });
  }
}

import type { CalendarDate } from "../../domain/calendar/calendar-date.js";
import type { LifeHistory } from "../../domain/milestones/life-history.js";
import { birthdayOfProfile } from "../../domain/profile/profile.js";
import { RECORDS_EARLIEST_DATE } from "../../domain/records/records.js";
import type { ProfileRepository } from "../profile/profile-repository.js";
import type { ScoreRepositories } from "../score/score-sources.js";

export type ProfileReader = Pick<ProfileRepository, "load">;

export async function loadLifeHistory(
  repositories: ScoreRepositories,
  profile: ProfileReader,
  today: CalendarDate,
): Promise<LifeHistory> {
  const { dayLogs, garminRecords, gym } = repositories;
  const from = RECORDS_EARLIEST_DATE;
  const [
    days,
    sleeps,
    summaries,
    activities,
    workouts,
    exercises,
    series,
    videos,
    books,
    words,
    goals,
    profileRecord,
    plans,
  ] = await Promise.all([
    dayLogs.findRange(from, today),
    garminRecords.findSleeps(from, today),
    garminRecords.findDailySummaries(from, today),
    garminRecords.findActivities(from, today),
    gym.findWorkoutsUntil(today),
    gym.listExercises(),
    repositories.series.list(),
    repositories.videos.list(),
    repositories.books.list(),
    repositories.vocabulary.list(),
    repositories.goals.load(),
    profile.load(),
    repositories.plans.timelines(),
  ]);
  return {
    days,
    sleeps,
    summaries,
    activities,
    workouts,
    exercises,
    series,
    videos,
    books,
    words,
    plans,
    goals,
    birthday: birthdayOfProfile(profileRecord),
  };
}

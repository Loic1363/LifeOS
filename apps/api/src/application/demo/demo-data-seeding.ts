import {
  type CalendarDate,
  formatCalendarDate,
} from "../../domain/calendar/calendar-date.js";
import { defaultEntryDate } from "../../domain/calendar/entry-date.js";
import type { Goals } from "../../domain/goals/goals.js";
import { DEFAULT_SETTINGS } from "../../domain/settings/settings.js";
import type { CalendarEventRepository } from "../calendars/calendar-event-repository.js";
import type { CalendarRepository } from "../calendars/calendar-repository.js";
import { ManageCalendarEvents } from "../calendars/manage-calendar-events.js";
import type { Clock } from "../clock.js";
import {
  type FreshStartEraser,
  NOTHING_TO_FORGET,
} from "../fresh-start/fresh-start-repository.js";
import type { MilestonesRepository } from "../milestones/milestones-repository.js";
import type { RewardsRepository } from "../milestones/rewards-repository.js";
import type { PlanRepository } from "../plans/plan-repository.js";
import type { ProfileRepository } from "../profile/profile-repository.js";
import type { SettingsRepository } from "../settings/settings-repository.js";
import { ClearDay } from "../day-log/clear-day.js";
import type { DayLogRepository } from "../day-log/day-log-repository.js";
import { ReplaceDay } from "../day-log/replace-day.js";
import type { GarminRecordRepository } from "../garmin/garmin-record-repository.js";
import type { GarminSyncLog } from "../garmin/garmin-sync-log.js";
import { StoreGarminRecords } from "../garmin/store-garmin-records.js";
import type { GoalsRepository } from "../goals/goals-repository.js";
import { ReplaceGoals } from "../goals/replace-goals.js";
import type { GymRepository } from "../gym/gym-repository.js";
import { ManageRoutines } from "../gym/manage-routines.js";
import { ManageWorkouts } from "../gym/manage-workouts.js";
import type { BookRepository } from "../learning/book-repository.js";
import type {
  SeriesRecord,
  SeriesRepository,
} from "../learning/series-repository.js";
import type { VideoRepository } from "../learning/video-repository.js";
import type {
  NewSighting,
  PlaceReference,
  VocabularyRepository,
} from "../learning/vocabulary-repository.js";
import { thumbnailUrlOf } from "../../domain/learning/video.js";
import { normalizeTerm } from "../../domain/learning/vocabulary-term.js";
import type { PlanLink } from "../../domain/plans/plan.js";
import { formatMinuteOfDay } from "../../domain/calendar/time-of-day.js";
import type { DemoCalendar } from "./demo-calendar.js";
import type { DemoGym, DemoGymSet } from "./demo-gym.js";
import type { DemoBook, DemoSeries, DemoVideo } from "./demo-learning.js";
import type { DemoPlan } from "./demo-plans.js";
import type {
  DemoSighting,
  DemoSightingPlace,
  DemoWord,
} from "./demo-vocabulary.js";
import type { DemoData } from "./generate-demo-data.js";

function hasAnyGoal(goals: Goals): boolean {
  return Object.values(goals).some((value) => value !== null);
}

interface DemoLibrary {
  readonly series: SeriesRecord;
  readonly bookIds: ReadonlyMap<string, number>;
  readonly videoIds: ReadonlyMap<string, number>;
}

function placeOf(
  place: DemoSightingPlace,
  { series, bookIds, videoIds }: DemoLibrary,
): PlaceReference {
  if (place.kind === "video") {
    const videoId = videoIds.get(place.youtubeId);
    if (videoId === undefined) {
      throw new Error(
        `The demo vocabulary names an unknown video: ${place.youtubeId}`,
      );
    }
    return { kind: "video", videoId };
  }
  if (place.kind === "book") {
    const bookId = bookIds.get(place.title);
    if (bookId === undefined) {
      throw new Error(
        `The demo vocabulary names an unknown book: ${place.title}`,
      );
    }
    return { kind: "book", bookId, page: place.page };
  }
  const episode = series.episodes.find(
    (candidate) =>
      candidate.season === place.season && candidate.number === place.number,
  );
  if (episode === undefined) {
    throw new Error(
      `The demo series has no episode ${String(place.season)}x${String(place.number)}`,
    );
  }
  return { kind: "episode", episodeId: episode.id };
}

export class DemoDataSeeding {
  private readonly replaceDay: ReplaceDay;
  private readonly clearDay: ClearDay;
  private readonly replaceGoals: ReplaceGoals;
  private readonly storeGarminRecords: StoreGarminRecords;
  private readonly manageCalendarEvents: ManageCalendarEvents;
  private readonly clock: Clock;

  constructor(
    private readonly dayLogs: DayLogRepository,
    private readonly goals: GoalsRepository,
    clock: Clock,
    private readonly garminRecords: GarminRecordRepository,
    private readonly garminSyncLog: GarminSyncLog,
    private readonly calendars: CalendarRepository,
    private readonly calendarEvents: CalendarEventRepository,
    private readonly series: SeriesRepository,
    private readonly books: BookRepository,
    private readonly videos: VideoRepository,
    private readonly vocabulary: VocabularyRepository,
    private readonly gym: GymRepository,
    private readonly milestones: Pick<MilestonesRepository, "removeAll">,
    private readonly rewards: Pick<RewardsRepository, "startOver">,
    private readonly settings: Pick<SettingsRepository, "save">,
    private readonly profile: Pick<ProfileRepository, "save" | "removePhoto">,
    private readonly plans: PlanRepository,
    private readonly freshStart: FreshStartEraser = NOTHING_TO_FORGET,
  ) {
    this.clock = clock;
    this.replaceDay = new ReplaceDay(dayLogs, clock);
    this.clearDay = new ClearDay(dayLogs, clock);
    this.replaceGoals = new ReplaceGoals(goals);
    this.storeGarminRecords = new StoreGarminRecords(garminRecords, clock);
    this.manageCalendarEvents = new ManageCalendarEvents(
      calendarEvents,
      calendars,
    );
  }

  async holdsData(): Promise<boolean> {
    const loggedDates = await this.dayLogs.listLoggedDates();
    return (
      loggedDates.length > 0 ||
      hasAnyGoal(await this.goals.load()) ||
      (await this.garminRecords.holdsRecords()) ||
      (await this.garminSyncLog.latest()) !== null ||
      (await this.calendarEvents.count()) > 0 ||
      (await this.series.list()).length > 0 ||
      (await this.books.list()).length > 0 ||
      (await this.videos.list()).length > 0 ||
      (await this.vocabulary.list()).length > 0 ||
      (await this.gym.holdsRecords()) ||
      (await this.plans.list()).length > 0
    );
  }

  async garminReaches(day: CalendarDate): Promise<boolean> {
    return (await this.garminRecords.findDailySummaries(day, day)).length > 0;
  }

  async replaceEverythingWith(demo: DemoData): Promise<void> {
    await this.freshStart.forgetAll();
    const demoDates = new Set(demo.days.map((day) => day.date));
    const loggedDates = await this.dayLogs.listLoggedDates();
    for (const date of loggedDates.map(formatCalendarDate)) {
      if (!demoDates.has(date)) {
        await this.clearDay.execute(date);
      }
    }
    for (const day of demo.days) {
      await this.replaceDay.execute(day);
    }
    await this.replaceGoals.execute(demo.goals);
    await this.garminSyncLog.removeAll();
    await this.garminRecords.removeAll();
    await this.storeGarminRecords.all(demo.garmin);
    await this.keepOnlyDefaultCalendarWith(demo.calendar);
    await this.vocabulary.removeAll();
    await this.series.removeAll();
    await this.books.removeAll();
    await this.videos.removeAll();
    const series = await this.addSeries(demo.learning.series);
    const bookIds = new Map<string, number>();
    for (const book of demo.learning.books) {
      bookIds.set(book.title, await this.addBook(book));
    }
    const videoIds = new Map<string, number>();
    for (const video of demo.learning.videos) {
      videoIds.set(video.youtubeId, await this.addVideo(video));
    }
    for (const word of demo.vocabulary) {
      await this.addWord(word, { series, bookIds, videoIds });
    }
    await this.replaceGymWith(demo.gym);
    await this.replacePlansWith(demo.plans, series);
    await this.milestones.removeAll();
    await this.rewards.startOver(defaultEntryDate(this.clock.now()));
    await this.settings.save(DEFAULT_SETTINGS);
    await this.profile.save(demo.profile);
    await this.profile.removePhoto();
  }

  private async linkOf(
    plan: DemoPlan,
    series: SeriesRecord,
  ): Promise<PlanLink | null> {
    if (plan.linkName === null) {
      return null;
    }
    if (plan.details.category === "series" && series.name === plan.linkName) {
      return { kind: "series", id: series.id };
    }
    const routine = (await this.gym.listRoutines()).find(
      (candidate) => candidate.name === plan.linkName,
    );
    if (plan.details.category !== "gym" || routine === undefined) {
      throw new Error(`The demo plans name an unknown link: ${plan.linkName}`);
    }
    return { kind: "routine", id: routine.id };
  }

  private async replacePlansWith(
    demo: readonly DemoPlan[],
    series: SeriesRecord,
  ): Promise<void> {
    await this.plans.removeAll();
    for (const plan of demo) {
      const added = await this.plans.add(
        { ...plan.details, link: await this.linkOf(plan, series) },
        plan.activeFrom,
      );
      await this.plans.saveOccurrences(
        plan.occurrences.map((occurrence) => ({
          ...occurrence,
          planId: added.id,
        })),
      );
    }
  }

  private async replaceGymWith(demo: DemoGym): Promise<void> {
    await this.gym.removeAll();
    const exerciseIds = new Map(
      (await this.gym.listExercises()).map((exercise) => [
        exercise.builtInKey,
        exercise.id,
      ]),
    );
    const idOf = ({ exercise }: DemoGymSet): number => {
      const id = exerciseIds.get(exercise);
      if (id === undefined) {
        throw new Error(`The demo gym names an unknown exercise: ${exercise}`);
      }
      return id;
    };
    const routines = new ManageRoutines(this.gym);
    const workouts = new ManageWorkouts(this.gym, this.clock);
    const routineIds = new Map<string, number>();
    for (const routine of demo.routines) {
      const added = await routines.add({
        name: routine.name,
        restSeconds: routine.restSeconds,
        exercises: routine.exercises.map((planned) => ({
          exerciseId: idOf(planned),
          sets: planned.sets,
          reps: planned.reps,
          seconds: planned.seconds,
          weightKg: planned.weightKg,
        })),
      });
      routineIds.set(routine.name, added.routine.id);
    }
    for (const workout of demo.workouts) {
      await workouts.add({
        day: formatCalendarDate(workout.day),
        routineId: routineIds.get(workout.routine) ?? null,
        start: formatMinuteOfDay(workout.startMinute),
        durationSeconds: workout.durationSeconds,
        notes: null,
        sets: workout.sets.map((set) => ({
          exerciseId: idOf(set),
          reps: set.reps,
          seconds: set.seconds,
          weightKg: set.weightKg,
        })),
      });
    }
  }

  private async addWord(demo: DemoWord, library: DemoLibrary): Promise<void> {
    const sightingOf = (sighting: DemoSighting): NewSighting => ({
      place: placeOf(sighting.place, library),
      day: sighting.day,
      line: sighting.line,
      contextNote: sighting.contextNote,
    });
    const [firstSense, ...otherSenses] = demo.senses;
    const [firstSighting, ...otherSightings] = firstSense?.sightings ?? [];
    if (firstSense === undefined || firstSighting === undefined) {
      throw new Error(`The demo word ${demo.term} has no sense or sighting`);
    }
    const added = await this.vocabulary.add({
      term: demo.term,
      normalizedTerm: normalizeTerm(demo.term),
      phonetic: demo.phonetic,
      sourceUrl: null,
      audio: null,
      sense: firstSense,
      sighting: sightingOf(firstSighting),
    });
    await this.addSightings(
      added.senses[0]?.id,
      otherSightings.map(sightingOf),
    );
    for (const sense of otherSenses) {
      await this.addSense(added.id, sense, sense.sightings.map(sightingOf));
    }
  }

  private async addSense(
    wordId: number,
    sense: DemoWord["senses"][number],
    sightings: readonly NewSighting[],
  ): Promise<void> {
    const [firstSighting, ...otherSightings] = sightings;
    if (firstSighting === undefined) {
      throw new Error("A demo sense has no sighting");
    }
    await this.vocabulary.addSense(wordId, sense, firstSighting);
    await this.addSightings(
      (await this.vocabulary.find(wordId))?.senses.at(-1)?.id,
      otherSightings,
    );
  }

  private async addSightings(
    senseId: number | undefined,
    sightings: readonly NewSighting[],
  ): Promise<void> {
    if (senseId === undefined) {
      throw new Error("A demo sense was not stored");
    }
    for (const sighting of sightings) {
      await this.vocabulary.addSighting(senseId, sighting);
    }
  }

  private async addSeries(demo: DemoSeries): Promise<SeriesRecord> {
    const added = await this.series.add({
      tvmazeId: demo.tvmazeId,
      name: demo.name,
      premiered: demo.premiered,
      ended: demo.ended,
      network: demo.network,
      tvmazeUrl: demo.tvmazeUrl,
      episodes: demo.episodes,
      cover: null,
      status: "in_progress",
      takenAt: this.clock.now(),
    });
    for (const viewing of demo.viewings) {
      const episode = added.episodes.find(
        (candidate) =>
          candidate.season === viewing.season &&
          candidate.number === viewing.number,
      );
      if (episode === undefined) {
        throw new Error(
          `The demo series has no episode ${String(viewing.season)}x${String(viewing.number)}`,
        );
      }
      await this.series.addViewing({
        episodeId: episode.id,
        day: viewing.day,
        audioLanguage: viewing.audioLanguage,
        subtitles: viewing.subtitles,
      });
    }
    return added;
  }

  private async addVideo(demo: DemoVideo): Promise<number> {
    const added = await this.videos.add({
      youtubeId: demo.youtubeId,
      title: demo.title,
      channel: demo.channel,
      channelId: demo.channelId,
      durationSeconds: demo.durationSeconds,
      thumbnailUrl: thumbnailUrlOf(demo.youtubeId),
      day: demo.day,
    });
    return added.id;
  }

  private async addBook(demo: DemoBook): Promise<number> {
    const added = await this.books.add({
      title: demo.title,
      authors: demo.authors,
      language: demo.language,
      pageCount: demo.pageCount,
      status: demo.status,
      finishedOn: demo.finishedOn,
      openLibraryWorkKey: null,
      openLibraryEditionKey: null,
      cover: null,
    });
    for (const mark of demo.marks) {
      await this.books.saveMark(added.id, mark);
    }
    return added.id;
  }

  private async keepOnlyDefaultCalendarWith(
    calendar: DemoCalendar,
  ): Promise<void> {
    const kept = await this.calendars.keepOnlyDefault(calendar.details);
    for (const event of calendar.events) {
      await this.manageCalendarEvents.add({ ...event, calendarId: kept.id });
    }
  }
}

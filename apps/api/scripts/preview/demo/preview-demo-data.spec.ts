import { describe, expect, it } from "vitest";
import { DemoDataSeeding } from "../../../src/application/demo/demo-data-seeding.ts";
import { DEMO_DISPLAY_NAME } from "../../../src/application/demo/demo-profile.ts";
import type { DemoPlan } from "../../../src/application/demo/demo-plans.ts";
import { GetPlanDay } from "../../../src/application/plans/get-plan-day.ts";
import { PlanTimelines } from "../../../src/application/plans/plan-timelines.ts";
import {
  type CalendarDate,
  addDays,
  calendarDatesEqual,
  daysBetween,
  formatCalendarDate,
  unsafeCalendarDate,
} from "../../../src/domain/calendar/calendar-date.ts";
import { instantOfLocalTime } from "../../../src/domain/calendar/local-day.ts";
import { eventOccurrences } from "../../../src/domain/calendars/event-occurrences.ts";
import { createEventDetails } from "../../../src/domain/calendars/event.ts";
import { occurrencesWithin } from "../../../src/domain/calendars/occurrence.ts";
import { DEFAULT_CALENDAR } from "../../../src/domain/calendars/user-calendar.ts";
import { alcoholUnits } from "../../../src/domain/day/day-totals.ts";
import { createDrinkServings } from "../../../src/domain/day/drink-serving.ts";
import { createGoals } from "../../../src/domain/goals/goals.ts";
import { createProfile } from "../../../src/domain/profile/profile.ts";
import {
  type OccurrenceState,
  type PlanOccurrence,
  byDueDate,
  isOneTimeOfAPeriod,
} from "../../../src/domain/plans/occurrence.ts";
import { NO_EVIDENCE } from "../../../src/domain/plans/plan-evidence.ts";
import {
  type PeriodFacts,
  periodsIn,
  periodsOf,
} from "../../../src/domain/plans/plan-periods.ts";
import type { PlanRhythm } from "../../../src/domain/plans/plan-rhythm.ts";
import { planTimeline } from "../../../src/domain/plans/plan-timeline.ts";
import {
  FakeCalendarEventRepository,
  FakeCalendarRepository,
} from "../../../test/fake-calendar-repositories.ts";
import { FakeDayLogRepository } from "../../../test/fake-day-log-repository.ts";
import { FakeGarminRecordRepository } from "../../../test/fake-garmin-records.ts";
import { FakeGarminSyncLog } from "../../../test/fake-garmin-sync-log.ts";
import { FakeGoalsRepository } from "../../../test/fake-goals-repository.ts";
import { FakeGymRepository } from "../../../test/fake-gym-repository.ts";
import { createFakeLearningStore } from "../../../test/fake-learning-repositories.ts";
import { FakeMilestonesRepository } from "../../../test/fake-milestones-repository.ts";
import { FakePlanRepository } from "../../../test/fake-plan-repository.ts";
import { FakeProfileRepository } from "../../../test/fake-profile-repository.ts";
import { FakeRewardsRepository } from "../../../test/fake-rewards-repository.ts";
import { FakeSettingsRepository } from "../../../test/fake-settings-repository.ts";
import { FixedClock } from "../../../test/fixed-clock.ts";
import {
  thumbnailUrlOf,
  validateVideo,
} from "../../../src/domain/learning/video.ts";
import {
  PREVIEW_BIRTHDAY,
  PREVIEW_BIRTHDAY_IN_DAYS,
  PREVIEW_DAY_OFF,
  PREVIEW_TRIP,
  generatePreviewCalendar,
} from "./preview-calendar.ts";
import { generatePreviewData } from "./preview-demo-data.ts";
import { REWATCHED_VIDEO } from "./preview-learning.ts";
import {
  LAST_DRINK_DAYS_AGO,
  START_WEIGHT_KG,
  TODAY_WEIGHT_KG,
} from "./preview-days.ts";
import { HIKE_STEPS } from "./preview-garmin.ts";
import { PREVIEW_DAYS } from "./preview-period.ts";
import {
  BATHROOM_PLAN,
  DEEP_CLEAN_PLAN,
  DESK_PLAN,
  EPISODES_PLAN,
  EVENING_RUN_PLAN,
  LONG_RUN_PLAN,
  PLANTS_PLAN,
  PLAN_HISTORY_DAYS,
  PREVIEW_PLAN_NAMES,
  READING_PLAN,
  SHEETS_PLAN,
  STRENGTH_PLAN,
  STRETCHING_PLAN,
  VACUUM_PLAN,
  WEEKLY_RUNS_PLAN,
} from "./preview-plans.ts";

const TODAY = unsafeCalendarDate(2026, 12, 3);
const OTHER_TODAYS = [
  unsafeCalendarDate(2026, 11, 30),
  unsafeCalendarDate(2027, 3, 1),
  unsafeCalendarDate(2028, 2, 29),
];
const PREVIEW = generatePreviewData(TODAY);
const EVENING_OF_TODAY = instantOfLocalTime(TODAY, 21 * 60);

function daysAgo(count: number): string {
  return formatCalendarDate(addDays(TODAY, -count));
}

function unitsOf(drinks: Parameters<typeof createDrinkServings>[0]): number {
  const servings = createDrinkServings(drinks);
  if (!servings.ok) {
    throw new Error("invalid drinks");
  }
  return alcoholUnits(servings.value);
}

function planNamed(name: string): DemoPlan {
  const plan = PREVIEW.plans.find(
    (candidate) => candidate.details.name === name,
  );
  if (plan === undefined) {
    throw new Error(`no plan ${name}`);
  }
  return plan;
}

function occurrencesOf(name: string): readonly PlanOccurrence[] {
  return [...planNamed(name).occurrences].sort(byDueDate);
}

function stateCounts(
  occurrences: readonly PlanOccurrence[],
): Partial<Record<OccurrenceState, number>> {
  const counts: Partial<Record<OccurrenceState, number>> = {};
  for (const occurrence of occurrences) {
    counts[occurrence.state] = (counts[occurrence.state] ?? 0) + 1;
  }
  return counts;
}

function timelineToday(
  name: string,
  daysAhead: number,
): readonly PlanOccurrence[] {
  const plan = planNamed(name);
  return planTimeline({
    plan: {
      id: 0,
      ...plan.details,
      link: null,
      activeFrom: plan.activeFrom,
      pausedOn: null,
      archivedOn: null,
    },
    stored: plan.occurrences,
    evidence: NO_EVIDENCE,
    today: TODAY,
    until: addDays(TODAY, daysAhead),
    historyFrom: null,
  });
}

function toldTime(occurrence: PlanOccurrence): string {
  const on = occurrence.doneOn ?? occurrence.declinedOn;
  return `${formatCalendarDate(occurrence.dueOn)} ${occurrence.state}${on === null ? "" : ` on ${formatCalendarDate(on)}`}`;
}

function toldPeriod(period: PeriodFacts): string {
  return `${formatCalendarDate(period.from)} to ${formatCalendarDate(period.to)}: ${String(period.amount)} of ${String(period.target)} ${period.unit}, ${period.standing}`;
}

function rhythmText(rhythm: PlanRhythm): string {
  if (rhythm.kind === "weekdays") {
    return `on the weekdays ${rhythm.weekdays.join(", ")}`;
  }
  const every =
    rhythm.period === "month"
      ? "a month"
      : rhythm.everyWeeks === 1
        ? "a week"
        : `every ${String(rhythm.everyWeeks)} weeks`;
  return `${String(rhythm.amount)} ${rhythm.unit} ${every}`;
}

async function seededPreview() {
  const calendarEvents = new FakeCalendarEventRepository();
  const calendars = new FakeCalendarRepository(calendarEvents);
  const learning = createFakeLearningStore();
  const dayLogs = new FakeDayLogRepository();
  const gym = new FakeGymRepository();
  const garminRecords = new FakeGarminRecordRepository();
  const plans = new FakePlanRepository();
  const clock = new FixedClock(EVENING_OF_TODAY);
  const profile = new FakeProfileRepository({
    displayName: "Somebody else",
    birthDate: null,
    heightCm: null,
  });
  const seeding = new DemoDataSeeding(
    dayLogs,
    new FakeGoalsRepository(),
    clock,
    garminRecords,
    new FakeGarminSyncLog(),
    calendars,
    calendarEvents,
    learning.series,
    learning.books,
    learning.videos,
    learning.vocabulary,
    gym,
    new FakeMilestonesRepository(),
    new FakeRewardsRepository(),
    new FakeSettingsRepository(),
    profile,
    plans,
  );
  await seeding.replaceEverythingWith(PREVIEW);
  const timelines = new PlanTimelines(plans, {
    gym,
    garminRecords,
    series: learning.series,
    books: learning.books,
  });
  return {
    seeding,
    clock,
    dayLogs,
    learning,
    calendars,
    calendarEvents,
    plans,
    timelines,
    profile,
  };
}

describe("the preview demo data", () => {
  it("is the same for the same day, and moves with the day", () => {
    expect(generatePreviewData(TODAY)).toEqual(PREVIEW);
    expect(JSON.stringify(generatePreviewData(TODAY))).toBe(
      JSON.stringify(PREVIEW),
    );
    for (const today of OTHER_TODAYS) {
      const other = generatePreviewData(today);
      expect(generatePreviewData(today)).toEqual(other);
      expect(other.days[0]?.date).toBe(
        formatCalendarDate(addDays(today, -(PREVIEW_DAYS - 1))),
      );
      expect(other.days.at(-1)?.date).toBe(formatCalendarDate(today));
      expect(other.days.at(-1)?.weightKg).toBe(TODAY_WEIGHT_KG);
    }
  });

  it("covers the last 120 days, ending today", () => {
    expect(PREVIEW.days[0]?.date).toBe(daysAgo(PREVIEW_DAYS - 1));
    expect(PREVIEW.days.at(-1)?.date).toBe(formatCalendarDate(TODAY));
    expect(PREVIEW.garmin.dailySummaries).toHaveLength(PREVIEW_DAYS);
    expect(PREVIEW.garmin.sleeps).toHaveLength(PREVIEW_DAYS);
    expect(PREVIEW.days.length).toBeGreaterThan(PREVIEW_DAYS * 0.9);
  });

  it("brings the weight gently down to just above 100 kg", () => {
    const weights = PREVIEW.days.flatMap((day) =>
      day.weightKg === null ? [] : [day.weightKg],
    );
    expect(weights.at(-1)).toBe(TODAY_WEIGHT_KG);
    expect(Math.max(...weights)).toBeLessThanOrEqual(START_WEIGHT_KG + 0.5);
    expect(Math.min(...weights)).toBeGreaterThan(100);
    const firstMonth = weights.slice(0, 25);
    const lastMonth = weights.slice(-25);
    const mean = (values: readonly number[]) =>
      values.reduce((sum, value) => sum + value, 0) / values.length;
    expect(mean(firstMonth) - mean(lastMonth)).toBeGreaterThan(2);
  });

  it("ends with an alcohol-free stretch that started after a timed last drink", () => {
    const lastDrinkDay = PREVIEW.days.find(
      (day) => day.date === daysAgo(LAST_DRINK_DAYS_AGO),
    );
    expect(lastDrinkDay?.drinkTimes.beer).toHaveLength(2);
    const later = PREVIEW.days.filter(
      (day) => day.date > daysAgo(LAST_DRINK_DAYS_AGO),
    );
    expect(later.length).toBeGreaterThan(0);
    expect(later.every((day) => unitsOf(day.drinks) === 0)).toBe(true);
    const earlier = PREVIEW.days.filter(
      (day) => day.date < daysAgo(LAST_DRINK_DAYS_AGO),
    );
    expect(
      earlier.filter((day) => unitsOf(day.drinks) > 0).length,
    ).toBeGreaterThan(15);
  });

  it("holds sleep, steps, runs, gym sessions and a standout day of steps", () => {
    expect(PREVIEW.garmin.sleeps.every((sleep) => (sleep.score ?? 0) > 0)).toBe(
      true,
    );
    expect(
      Math.max(...PREVIEW.garmin.dailySummaries.map((day) => day.steps ?? 0)),
    ).toBe(HIKE_STEPS);
    expect(PREVIEW.garmin.activities.length).toBeGreaterThan(35);
    expect(
      PREVIEW.garmin.activities.some((run) => run.name === "Long run"),
    ).toBe(true);
    expect(PREVIEW.gym.workouts.length).toBeGreaterThan(35);
    expect(
      calendarDatesEqual(PREVIEW.gym.workouts.at(-1)?.day ?? TODAY, TODAY),
    ).toBe(true);
    expect(
      PREVIEW.garmin.activities.some(
        (run) => run.startLocal.slice(0, 10) === formatCalendarDate(TODAY),
      ),
    ).toBe(false);
  });

  it("watches and reads today, and sights words in what was watched or read", () => {
    const viewings = PREVIEW.learning.series.viewings;
    expect(viewings.length).toBeLessThanOrEqual(
      PREVIEW.learning.series.episodes.length,
    );
    expect(calendarDatesEqual(viewings.at(-1)?.day ?? TODAY, TODAY)).toBe(true);
    expect(
      PREVIEW.learning.books.some((book) =>
        book.marks.some((mark) => calendarDatesEqual(mark.day, TODAY)),
      ),
    ).toBe(true);
    expect(PREVIEW.vocabulary.length).toBeGreaterThan(10);
  });

  it("watches ten fictional videos of four fictional channels over the 120 days, one of them twice", () => {
    const { videos } = PREVIEW.learning;

    expect(videos).toHaveLength(10);
    expect(new Set(videos.map((video) => video.channel)).size).toBe(4);
    expect(new Set(videos.map((video) => video.youtubeId)).size).toBe(9);
    expect(
      videos.filter((video) => video.youtubeId === REWATCHED_VIDEO),
    ).toHaveLength(2);
    for (const video of videos) {
      expect(video.youtubeId).toMatch(/^LfOSprev\d{3}$/);
      expect(
        validateVideo({
          ...video,
          thumbnailUrl: thumbnailUrlOf(video.youtubeId),
        }).ok,
      ).toBe(true);
      expect(daysBetween(video.day, TODAY)).toBeGreaterThanOrEqual(0);
      expect(daysBetween(video.day, TODAY)).toBeLessThan(PREVIEW_DAYS);
    }
    expect(calendarDatesEqual(videos.at(-1)?.day ?? TODAY, TODAY)).toBe(true);
    expect(videos.some((video) => video.channelId === null)).toBe(true);
  });

  it("sights words in three of the videos, on the day each was watched", () => {
    const inVideos = PREVIEW.vocabulary.flatMap((word) =>
      word.senses.flatMap((sense) =>
        sense.sightings.flatMap((sighting) =>
          sighting.place.kind === "video" ? [sighting] : [],
        ),
      ),
    );

    expect(inVideos).toHaveLength(5);
    expect(
      new Set(
        inVideos.map((sighting) =>
          sighting.place.kind === "video" ? sighting.place.youtubeId : "",
        ),
      ).size,
    ).toBe(3);
    for (const sighting of inVideos) {
      expect(
        PREVIEW.learning.videos.some(
          (video) =>
            sighting.place.kind === "video" &&
            video.youtubeId === sighting.place.youtubeId &&
            calendarDatesEqual(video.day, sighting.day),
        ),
      ).toBe(true);
    }
  });

  it("has valid goals with a weight plan that started 120 days ago", () => {
    const goals = createGoals(PREVIEW.goals);
    expect(goals.ok).toBe(true);
    expect(PREVIEW.goals.planStartDate).toBe(daysAgo(PREVIEW_DAYS - 1));
  });

  it("holds thirteen plans: seven on fixed days and six frequencies, one of them in the category other", () => {
    expect(PREVIEW.plans).toHaveLength(13);
    expect(PREVIEW.plans.map((plan) => plan.details.name)).toEqual(
      PREVIEW_PLAN_NAMES,
    );
    expect(
      PREVIEW.plans.map((plan) => [
        plan.details.name,
        plan.details.category,
        rhythmText(plan.details.rhythm),
      ]),
    ).toEqual([
      [VACUUM_PLAN, "home", "on the weekdays 4"],
      [PLANTS_PLAN, "home", "on the weekdays 3, 7"],
      [BATHROOM_PLAN, "home", "on the weekdays 3"],
      [SHEETS_PLAN, "home", "1 times every 2 weeks"],
      [DESK_PLAN, "home", "on the weekdays 1, 2, 3, 4, 5, 6, 7"],
      [STRETCHING_PLAN, "other", "3 times a week"],
      [DEEP_CLEAN_PLAN, "home", "1 times a month"],
      [STRENGTH_PLAN, "gym", "on the weekdays 2, 4, 7"],
      [EVENING_RUN_PLAN, "running", "on the weekdays 1, 4"],
      [LONG_RUN_PLAN, "running", "on the weekdays 6"],
      [WEEKLY_RUNS_PLAN, "running", "3 times a week"],
      [READING_PLAN, "reading", "70 pages a week"],
      [EPISODES_PLAN, "series", "3 episodes a week"],
    ]);
    expect(
      PREVIEW.plans
        .filter((plan) => plan.occurrences.length === 0)
        .map((plan) => plan.details.category),
    ).toEqual(["gym", "running", "running", "running", "reading", "series"]);
  });

  it("puts the plans on fixed days in every state today and in the last days", () => {
    const today = formatCalendarDate(TODAY);
    const onDay = (name: string, date: string) =>
      occurrencesOf(name).find(
        (occurrence) => formatCalendarDate(occurrence.dueOn) === date,
      );

    expect(onDay(VACUUM_PLAN, today)?.state).toBe("declined");
    expect(onDay(VACUUM_PLAN, daysAgo(49))?.state).toBe("declined");
    expect(onDay(VACUUM_PLAN, daysAgo(77))?.state).toBe("missed");
    expect(stateCounts(occurrencesOf(VACUUM_PLAN))).toEqual({
      done: 14,
      declined: 2,
      missed: 1,
    });

    const postponed = onDay(PLANTS_PLAN, daysAgo(1));
    expect(postponed?.state).toBe("postponed");
    expect(postponed && formatCalendarDate(postponed.plannedOn)).toBe(today);
    expect(onDay(PLANTS_PLAN, daysAgo(39))?.state).toBe("declined");
    expect(stateCounts(occurrencesOf(PLANTS_PLAN))).toEqual({
      done: 30,
      declined: 1,
      postponed: 1,
    });

    expect(onDay(BATHROOM_PLAN, daysAgo(1))?.state).toBe("missed");
    expect(onDay(BATHROOM_PLAN, daysAgo(57))?.state).toBe("missed");
    expect(stateCounts(occurrencesOf(BATHROOM_PLAN))).toEqual({
      done: 14,
      missed: 2,
    });
    const nextBathroom = timelineToday(BATHROOM_PLAN, 7).find(
      (occurrence) => occurrence.state === "planned",
    );
    expect(nextBathroom && formatCalendarDate(nextBathroom.dueOn)).toBe(
      formatCalendarDate(addDays(TODAY, 6)),
    );

    expect(onDay(DESK_PLAN, today)?.state).toBe("done");
    const desk = stateCounts(occurrencesOf(DESK_PLAN));
    expect(occurrencesOf(DESK_PLAN)).toHaveLength(PLAN_HISTORY_DAYS + 1);
    expect((desk.done ?? 0) + (desk.declined ?? 0) + (desk.missed ?? 0)).toBe(
      PLAN_HISTORY_DAYS + 1,
    );
    expect(desk.done).toBeGreaterThan(80);
    expect(desk.declined).toBeGreaterThan(0);
    expect(desk.missed).toBeGreaterThan(0);
  });

  it("changes the sheets once in each past fortnight, and leaves the time of the fortnight of today open", () => {
    expect(occurrencesOf(SHEETS_PLAN).map(toldTime)).toEqual([
      `${daysAgo(100)} done on ${daysAgo(100)}`,
      `2026-09-07 done on ${daysAgo(86)}`,
      `2026-09-21 done on ${daysAgo(72)}`,
      `2026-10-05 done on ${daysAgo(58)}`,
      `2026-10-19 done on ${daysAgo(44)}`,
      `2026-11-02 done on ${daysAgo(30)}`,
      `2026-11-16 done on ${daysAgo(16)}`,
    ]);

    const timeline = timelineToday(SHEETS_PLAN, 0);
    const open = timeline.find((occurrence) => occurrence.state === "planned");
    expect(open && toldTime(open)).toBe("2026-11-30 planned");
    expect(open && formatCalendarDate(open.plannedOn)).toBe("2026-12-13");
    expect(periodsIn(timeline).map(toldPeriod).slice(-2)).toEqual([
      "2026-11-16 to 2026-11-29: 1 of 1 times, done",
      "2026-11-30 to 2026-12-13: 0 of 1 times, open",
    ]);
  });

  it("deep cleans in the three months that have a step, misses the month without one and leaves the month of today open", () => {
    expect(occurrencesOf(DEEP_CLEAN_PLAN).map(toldTime)).toEqual([
      `${daysAgo(100)} done on ${daysAgo(100)}`,
      `2026-09-01 done on ${daysAgo(70)}`,
      `2026-10-01 done on ${daysAgo(38)}`,
      "2026-11-01 missed",
    ]);
    expect(
      periodsIn(timelineToday(DEEP_CLEAN_PLAN, 0)).map(toldPeriod),
    ).toEqual([
      "2026-08-25 to 2026-08-31: 1 of 1 times, done",
      "2026-09-01 to 2026-09-30: 1 of 1 times, done",
      "2026-10-01 to 2026-10-31: 1 of 1 times, done",
      "2026-11-01 to 2026-11-30: 0 of 1 times, missed",
      "2026-12-01 to 2026-12-31: 0 of 1 times, open",
    ]);
  });

  it("stretches three times in each week, with times done, declined and missed, and the week of today still open", () => {
    const stretching = occurrencesOf(STRETCHING_PLAN);
    const counts = stateCounts(stretching);
    const timesPerWeek = new Map<string, number>();
    for (const time of stretching) {
      const week = formatCalendarDate(time.windowEnd);
      timesPerWeek.set(week, (timesPerWeek.get(week) ?? 0) + 1);
      const settled = time.doneOn ?? time.declinedOn;
      expect(isOneTimeOfAPeriod(time)).toBe(true);
      expect(
        settled === null ||
          (formatCalendarDate(settled) >=
            formatCalendarDate(time.windowStart) &&
            formatCalendarDate(settled) <= formatCalendarDate(time.windowEnd)),
      ).toBe(true);
    }
    const [firstWeek, ...fullWeeks] = [...timesPerWeek.entries()];
    const thisWeek = fullWeeks.pop();

    expect(firstWeek).toEqual(["2026-08-16", 2]);
    expect(fullWeeks).toHaveLength(15);
    expect(fullWeeks.every(([, times]) => times === 3)).toBe(true);
    expect(thisWeek).toEqual(["2026-12-06", 2]);
    expect(Object.keys(counts).sort()).toEqual(["declined", "done", "missed"]);
    expect(counts.done).toBeGreaterThan(20);
    expect(counts.missed).toBeGreaterThan(5);
    expect(
      stretching
        .filter((time) => time.state === "missed")
        .every(
          (time) =>
            formatCalendarDate(time.windowEnd) < formatCalendarDate(TODAY),
        ),
    ).toBe(true);
    expect(
      periodsIn(timelineToday(STRETCHING_PLAN, 0)).map(toldPeriod).at(-1),
    ).toBe("2026-11-30 to 2026-12-06: 2 of 3 times, open");
  });

  it("holds ten events from 24 days back to 17 days ahead, with a day off 12 days back, a yearly birthday in 5 days and a trip of two days", () => {
    const { details, events } = PREVIEW.calendar;
    const inDays = (days: number) => formatCalendarDate(addDays(TODAY, days));

    expect(details).toEqual(DEFAULT_CALENDAR);
    expect(events).toHaveLength(10);
    expect(
      events.map((event) => [
        event.title,
        event.startDate,
        event.endDate,
        event.allDay,
        event.recurrence?.frequency ?? null,
      ]),
    ).toEqual([
      ["Parents visiting", inDays(-24), inDays(-23), true, null],
      ["Team lunch", inDays(-16), inDays(-16), false, null],
      [PREVIEW_DAY_OFF, inDays(-12), inDays(-12), true, null],
      ["Dentist", inDays(-9), inDays(-9), false, null],
      ["Dinner with Nora", inDays(-3), inDays(-3), false, null],
      ["Car inspection", inDays(2), inDays(2), false, null],
      [PREVIEW_BIRTHDAY, "1991-12-08", "1991-12-08", true, "yearly"],
      [PREVIEW_TRIP, inDays(9), inDays(10), true, null],
      ["Haircut", inDays(12), inDays(12), false, null],
      ["Concert", inDays(17), inDays(17), false, null],
    ]);
  });

  it("gives events the calendar accepts, each shown once in the weeks around today, the birthday again every year", () => {
    const shownBetween = (
      today: CalendarDate,
      fromDays: number,
      toDays: number,
    ) => {
      const from = addDays(today, fromDays);
      const to = addDays(today, toDays);
      return occurrencesWithin(
        generatePreviewCalendar(today).events.flatMap((draft, position) => {
          const event = createEventDetails({ ...draft, calendarId: 1 });
          if (!event.ok) {
            throw new Error(`The preview event ${draft.title} is invalid`);
          }
          return eventOccurrences(
            { ...event.value, id: position + 1 },
            from,
            to,
          );
        }),
        from,
        to,
      ).map((occurrence) => occurrence.title);
    };

    expect(shownBetween(TODAY, -24, 17)).toEqual([
      "Parents visiting",
      "Team lunch",
      PREVIEW_DAY_OFF,
      "Dentist",
      "Dinner with Nora",
      "Car inspection",
      PREVIEW_BIRTHDAY,
      PREVIEW_TRIP,
      "Haircut",
      "Concert",
    ]);
    expect(shownBetween(TODAY, 365 + 5, 365 + 5)).toEqual([PREVIEW_BIRTHDAY]);
    for (const today of OTHER_TODAYS) {
      expect(
        shownBetween(today, PREVIEW_BIRTHDAY_IN_DAYS, PREVIEW_BIRTHDAY_IN_DAYS),
      ).toEqual([PREVIEW_BIRTHDAY]);
      expect(shownBetween(today, -24, 17)).toHaveLength(10);
    }
  });

  it("is accepted as a whole by the application services that store it", async () => {
    const { seeding, dayLogs, learning, calendars, calendarEvents, plans } =
      await seededPreview();

    expect(await seeding.holdsData()).toBe(true);
    expect(await dayLogs.listLoggedDates()).toHaveLength(PREVIEW.days.length);
    expect(await learning.videos.list()).toHaveLength(10);
    const words = await learning.vocabulary.list();
    expect(words).toHaveLength(PREVIEW.vocabulary.length);
    expect(
      words.flatMap((word) =>
        word.senses.flatMap((sense) =>
          sense.sightings.filter((sighting) => sighting.place.kind === "video"),
        ),
      ),
    ).toHaveLength(5);
    expect((await plans.list()).map((plan) => plan.name)).toEqual(
      PREVIEW_PLAN_NAMES,
    );
    expect(
      (await calendars.list()).map((calendar) => [
        calendar.name,
        calendar.eventCount,
      ]),
    ).toEqual([["My calendar", 10]]);
    expect(await calendarEvents.count()).toBe(10);
  });

  it('names the profile "Alex", a fictional name, without a birth date or a height', () => {
    expect(DEMO_DISPLAY_NAME).toBe("Alex");
    expect(PREVIEW.profile).toEqual({
      displayName: "Alex",
      birthDate: null,
      heightCm: null,
    });
    expect(
      createProfile({ ...PREVIEW.profile, birthDate: null }, TODAY).ok,
    ).toBe(true);
  });

  it('stores the profile named "Alex" in place of the name it found', async () => {
    const { profile } = await seededPreview();

    expect((await profile.load()).displayName).toBe("Alex");
  });

  it("shows today a done, a planned, a declined and a postponed plan, and every frequency through its period", async () => {
    const { clock, timelines } = await seededPreview();

    const view = await new GetPlanDay(timelines, clock).execute();

    expect(
      view.items.map((item) => [
        item.occurrence.snapshot.title,
        item.occurrence.state,
        formatCalendarDate(item.occurrence.dueOn),
      ]),
    ).toEqual([
      [STRENGTH_PLAN, "done", "2026-12-03"],
      [EVENING_RUN_PLAN, "planned", "2026-12-03"],
      [DESK_PLAN, "done", "2026-12-03"],
      [VACUUM_PLAN, "declined", "2026-12-03"],
      [PLANTS_PLAN, "postponed", "2026-12-02"],
    ]);
    expect(
      view.periods.map(({ period }) => [
        period.title,
        formatCalendarDate(period.from),
        formatCalendarDate(period.to),
        period.target,
        period.standing,
      ]),
    ).toEqual([
      [SHEETS_PLAN, "2026-11-30", "2026-12-13", 1, "open"],
      [STRETCHING_PLAN, "2026-11-30", "2026-12-06", 3, "open"],
      [DEEP_CLEAN_PLAN, "2026-12-01", "2026-12-31", 1, "open"],
      [WEEKLY_RUNS_PLAN, "2026-11-30", "2026-12-06", 3, "open"],
      [READING_PLAN, "2026-11-30", "2026-12-06", 70, "open"],
      [EPISODES_PLAN, "2026-11-30", "2026-12-06", 3, "open"],
    ]);
    expect(
      (await new GetPlanDay(timelines, clock).execute(daysAgo(1))).items.map(
        (item) => [item.occurrence.snapshot.title, item.occurrence.state],
      ),
    ).toEqual([
      [BATHROOM_PLAN, "missed"],
      [DESK_PLAN, "done"],
    ]);
  });

  it("validates the plans that follow the data, on fixed days and by frequency, with done and missed ones", async () => {
    const { timelines } = await seededPreview();
    const loaded = await timelines.load(TODAY, TODAY);
    const stateOf = (name: string) => {
      const state = loaded.states.find(({ plan }) => plan.name === name);
      if (state === undefined) {
        throw new Error(`no seeded plan ${name}`);
      }
      return state;
    };
    const standings = (name: string) => {
      const counts = { done: 0, missed: 0, declined: 0, open: 0 };
      for (const period of periodsOf(stateOf(name))) {
        counts[period.standing] += 1;
      }
      return counts;
    };

    for (const name of [STRENGTH_PLAN, EVENING_RUN_PLAN, LONG_RUN_PLAN]) {
      const counts = stateCounts(stateOf(name).timeline);
      expect(stateOf(name).stored).toEqual([]);
      expect(counts.done).toBeGreaterThan(5);
      expect(counts.missed).toBeGreaterThan(0);
    }
    expect(
      stateCounts(stateOf(WEEKLY_RUNS_PLAN).timeline).done,
    ).toBeGreaterThan(30);
    for (const name of [WEEKLY_RUNS_PLAN, READING_PLAN, EPISODES_PLAN]) {
      const counts = standings(name);
      expect(counts.done).toBeGreaterThan(0);
      expect(counts.missed).toBeGreaterThan(0);
      expect(counts.open).toBe(1);
      expect(counts.done + counts.missed + counts.open).toBe(17);
    }
    expect(stateOf(EPISODES_PLAN).plan.link).toEqual({ kind: "series", id: 1 });
  });
});

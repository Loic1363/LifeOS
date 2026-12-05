import { FakePlanRepository } from "../../../test/fake-plan-repository.js";
import { describe, expect, it } from "vitest";
import {
  FakeCalendarEventRepository,
  FakeCalendarRepository,
} from "../../../test/fake-calendar-repositories.js";
import { FakeDayLogRepository } from "../../../test/fake-day-log-repository.js";
import { FakeGarminRecordRepository } from "../../../test/fake-garmin-records.js";
import { FakeGarminSyncLog } from "../../../test/fake-garmin-sync-log.js";
import { FakeGoalsRepository } from "../../../test/fake-goals-repository.js";
import { FakeGymRepository } from "../../../test/fake-gym-repository.js";
import { FakeMilestonesRepository } from "../../../test/fake-milestones-repository.js";
import { FakeProfileRepository } from "../../../test/fake-profile-repository.js";
import { FakeRewardsRepository } from "../../../test/fake-rewards-repository.js";
import { FakeSettingsRepository } from "../../../test/fake-settings-repository.js";
import { createFakeLearningStore } from "../../../test/fake-learning-repositories.js";
import { FixedClock } from "../../../test/fixed-clock.js";
import {
  addDays,
  compareCalendarDates,
  formatCalendarDate,
  unsafeCalendarDate,
} from "../../domain/calendar/calendar-date.js";
import { isoWeekday } from "../../domain/calendar/iso-week.js";
import { BUILT_IN_EXERCISES } from "../../domain/gym/exercise.js";
import { sessionDays, setsPerDay } from "../../domain/gym/gym-session.js";
import { DemoDataSeeding } from "./demo-data-seeding.js";
import {
  DEMO_CORE_ROUTINE,
  DEMO_GYM_ROUTINES,
  DEMO_GYM_WEEKS,
  DEMO_HOME_ROUTINE,
  generateDemoGym,
} from "./demo-gym.js";
import { generateDemoData } from "./generate-demo-data.js";

const TODAY = unsafeCalendarDate(2026, 11, 15);
const NOW = new Date("2026-11-15T18:00:00Z");
const BUILT_IN_KEYS = BUILT_IN_EXERCISES.map((exercise) => exercise.key);

function seedingWith(gym: FakeGymRepository): DemoDataSeeding {
  const calendarEvents = new FakeCalendarEventRepository();
  const learning = createFakeLearningStore();
  return new DemoDataSeeding(
    new FakeDayLogRepository(),
    new FakeGoalsRepository(),
    new FixedClock(NOW),
    new FakeGarminRecordRepository(),
    new FakeGarminSyncLog(),
    new FakeCalendarRepository(calendarEvents),
    calendarEvents,
    learning.series,
    learning.books,
    learning.videos,
    learning.vocabulary,
    gym,
    new FakeMilestonesRepository(),
    new FakeRewardsRepository(),
    new FakeSettingsRepository(),
    new FakeProfileRepository(),
    new FakePlanRepository(),
  );
}

describe("generateDemoGym", () => {
  const demo = generateDemoGym(TODAY);

  it("gives the same workouts for the same day", () => {
    expect(generateDemoGym(TODAY)).toEqual(demo);
  });

  it("plans the typical home routine and a second one, with built-in exercises only", () => {
    expect(DEMO_GYM_ROUTINES.map((routine) => routine.name)).toEqual([
      DEMO_HOME_ROUTINE,
      DEMO_CORE_ROUTINE,
    ]);
    expect(
      DEMO_GYM_ROUTINES[0]?.exercises.map(
        ({ exercise, sets, reps, weightKg }) => [
          exercise,
          sets,
          reps,
          weightKg,
        ],
      ),
    ).toEqual([
      ["pushUp", 3, 8, null],
      ["crunch", 3, 10, null],
      ["dumbbellBicepsCurl", 3, 10, 10],
    ]);
    for (const routine of DEMO_GYM_ROUTINES) {
      for (const planned of routine.exercises) {
        expect(BUILT_IN_KEYS).toContain(planned.exercise);
      }
    }
  });

  it("spreads the workouts over the last twelve weeks, never after today", () => {
    const earliest = addDays(TODAY, -(DEMO_GYM_WEEKS * 7 - 1));

    expect(demo.workouts.length).toBeGreaterThan(20);
    for (const workout of demo.workouts) {
      expect(
        compareCalendarDates(workout.day, earliest),
      ).toBeGreaterThanOrEqual(0);
      expect(compareCalendarDates(workout.day, TODAY)).toBeLessThanOrEqual(0);
    }
  });

  it("trains on Mondays, Wednesdays and Fridays, and on some Sundays", () => {
    const weekdays = new Set(
      demo.workouts.map((workout) => isoWeekday(workout.day)),
    );

    expect([...weekdays].sort()).toEqual([1, 3, 5, 7]);
  });

  it("holds at most one workout a day, in the evening, of twelve to twenty-one minutes", () => {
    const days = new Set(
      demo.workouts.map((workout) => formatCalendarDate(workout.day)),
    );

    expect(days.size).toBe(demo.workouts.length);
    for (const workout of demo.workouts) {
      expect(workout.startMinute).toBeGreaterThanOrEqual(18 * 60);
      expect(workout.startMinute).toBeLessThanOrEqual(19 * 60 + 30);
      expect(workout.durationSeconds).toBeGreaterThanOrEqual(12 * 60);
      expect(workout.durationSeconds).toBeLessThanOrEqual(21 * 60);
    }
  });

  it("moves from 8 kg to 10 kg dumbbells four weeks before today", () => {
    const curlWeights = (from: number, to: number) =>
      new Set(
        demo.workouts
          .filter(
            (workout) =>
              compareCalendarDates(workout.day, addDays(TODAY, from)) >= 0 &&
              compareCalendarDates(workout.day, addDays(TODAY, to)) <= 0,
          )
          .flatMap((workout) => workout.sets)
          .filter((set) => set.exercise === "dumbbellBicepsCurl")
          .map((set) => set.weightKg),
      );

    expect([...curlWeights(-83, -28)]).toEqual([8]);
    expect([...curlWeights(-27, 0)]).toEqual([10]);
  });
});

describe("DemoDataSeeding and the gym", () => {
  it("holds data once a routine, a workout or a custom exercise exists", async () => {
    const gym = new FakeGymRepository();
    const seeding = seedingWith(gym);

    expect(await seeding.holdsData()).toBe(false);
    await gym.addExercise({
      name: "Bench press",
      measure: "reps",
      load: "weighted",
    });
    expect(await seeding.holdsData()).toBe(true);
  });

  it("writes the routines and the workouts, replacing what was there and keeping the built-in exercises", async () => {
    const gym = new FakeGymRepository();
    const seeding = seedingWith(gym);
    const custom = await gym.addExercise({
      name: "Bench press",
      measure: "reps",
      load: "weighted",
    });
    await gym.addWorkout({
      day: TODAY,
      routineId: null,
      startMinute: null,
      durationSeconds: null,
      notes: null,
      sets: [{ exerciseId: custom.id, reps: 5, seconds: null, weightKg: 60 }],
    });
    const demo = generateDemoData(TODAY);

    await seeding.replaceEverythingWith(demo);
    await seeding.replaceEverythingWith(demo);

    const routines = await gym.listRoutines();
    const workouts = gym.allWorkouts();
    expect(routines.map((routine) => routine.name)).toEqual([
      DEMO_HOME_ROUTINE,
      DEMO_CORE_ROUTINE,
    ]);
    expect(workouts).toHaveLength(demo.gym.workouts.length);
    expect(workouts.every((workout) => workout.routineId !== null)).toBe(true);
    expect(
      (await gym.listExercises()).map((exercise) => exercise.builtInKey),
    ).toEqual(BUILT_IN_KEYS);
    expect(routines[0]?.lastWorkoutDay).not.toBeNull();
  });

  it("makes gym sessions in most of the last weeks", async () => {
    const gym = new FakeGymRepository();
    await seedingWith(gym).replaceEverythingWith(generateDemoData(TODAY));

    const sessions = sessionDays(setsPerDay(gym.allWorkouts()));

    expect(sessions.length).toBeGreaterThan(18);
    expect(sessions.length).toBeLessThanOrEqual(gym.allWorkouts().length);
  });
});

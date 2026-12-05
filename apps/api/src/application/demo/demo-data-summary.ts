import type { GoalsDraft } from "../../domain/goals/goals.js";
import type { DemoData } from "./generate-demo-data.js";

export interface DatedWeight {
  readonly date: string;
  readonly weightKg: number;
}

export interface DemoDataSummary {
  readonly daysWritten: number;
  readonly firstDate: string;
  readonly lastDate: string;
  readonly firstWeight: DatedWeight;
  readonly lastWeight: DatedWeight;
  readonly goals: GoalsDraft;
  readonly garmin: {
    readonly dailySummaries: number;
    readonly nights: number;
    readonly runs: number;
  };
  readonly calendar: {
    readonly name: string;
    readonly events: number;
  };
  readonly learning: {
    readonly series: string;
    readonly episodes: number;
    readonly viewings: number;
    readonly books: number;
    readonly videos: number;
  };
  readonly vocabulary: {
    readonly words: number;
    readonly senses: number;
    readonly sightings: number;
  };
  readonly gym: {
    readonly routines: number;
    readonly workouts: number;
    readonly sets: number;
  };
  readonly plans: {
    readonly plans: number;
    readonly occurrences: number;
  };
}

function weightsOf(demo: DemoData): readonly DatedWeight[] {
  return demo.days.flatMap((day) =>
    day.weightKg === null ? [] : [{ date: day.date, weightKg: day.weightKg }],
  );
}

function required<T>(value: T | undefined, what: string): T {
  if (value === undefined) {
    throw new Error(`The demo data has no ${what}`);
  }
  return value;
}

export function summarizeDemoData(demo: DemoData): DemoDataSummary {
  const weights = weightsOf(demo);
  const senses = demo.vocabulary.flatMap((word) => word.senses);
  return {
    daysWritten: demo.days.length,
    firstDate: required(demo.days[0], "day").date,
    lastDate: required(demo.days.at(-1), "day").date,
    firstWeight: required(weights[0], "weight"),
    lastWeight: required(weights.at(-1), "weight"),
    goals: demo.goals,
    garmin: {
      dailySummaries: demo.garmin.dailySummaries.length,
      nights: demo.garmin.sleeps.length,
      runs: demo.garmin.activities.length,
    },
    calendar: {
      name: demo.calendar.details.name,
      events: demo.calendar.events.length,
    },
    learning: {
      series: demo.learning.series.name,
      episodes: demo.learning.series.episodes.length,
      viewings: demo.learning.series.viewings.length,
      books: demo.learning.books.length,
      videos: demo.learning.videos.length,
    },
    vocabulary: {
      words: demo.vocabulary.length,
      senses: senses.length,
      sightings: senses.reduce((sum, sense) => sum + sense.sightings.length, 0),
    },
    gym: {
      routines: demo.gym.routines.length,
      workouts: demo.gym.workouts.length,
      sets: demo.gym.workouts.reduce(
        (sum, workout) => sum + workout.sets.length,
        0,
      ),
    },
    plans: {
      plans: demo.plans.length,
      occurrences: demo.plans.reduce(
        (sum, plan) => sum + plan.occurrences.length,
        0,
      ),
    },
  };
}

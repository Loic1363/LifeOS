import { type RecordsResponse, recordsResponseSchema } from "@lifeos/contracts";
import { formatCalendarDate } from "../../domain/calendar/calendar-date.js";
import type {
  BestRunningWeekRecord,
  BestSleepRecord,
  LongestRunRecord,
  LowestWeightRecord,
  MostGymSessionsRecord,
  MostStepsRecord,
  Records,
} from "../../domain/records/records.js";
import { quantityValue, weightValue } from "../precision/response-precision.js";

function longestRunFields(record: LongestRunRecord | null): unknown {
  return record === null
    ? null
    : {
        activityId: record.activityId,
        date: formatCalendarDate(record.date),
        distanceM: quantityValue(record.distanceM),
      };
}

function bestSleepFields(record: BestSleepRecord | null): unknown {
  return record === null
    ? null
    : { date: formatCalendarDate(record.date), score: record.score };
}

function lowestWeightFields(record: LowestWeightRecord | null): unknown {
  return record === null
    ? null
    : {
        date: formatCalendarDate(record.date),
        weightKg: weightValue(record.weightKg),
      };
}

function mostStepsFields(record: MostStepsRecord | null): unknown {
  return record === null
    ? null
    : { date: formatCalendarDate(record.date), steps: record.steps };
}

function bestRunningWeekFields(record: BestRunningWeekRecord | null): unknown {
  return record === null
    ? null
    : {
        date: formatCalendarDate(record.date),
        distanceM: quantityValue(record.distanceM),
      };
}

function mostGymSessionsFields(record: MostGymSessionsRecord | null): unknown {
  return record === null
    ? null
    : { date: formatCalendarDate(record.date), sessions: record.sessions };
}

export function toRecordsResponse(records: Records): RecordsResponse {
  return recordsResponseSchema.parse({
    longestRun: longestRunFields(records.longestRun),
    bestSleep: bestSleepFields(records.bestSleep),
    longestStreak: records.longestStreak,
    lowestWeight: lowestWeightFields(records.lowestWeight),
    mostSteps: mostStepsFields(records.mostSteps),
    bestRunningWeek: bestRunningWeekFields(records.bestRunningWeek),
    mostGymSessions: mostGymSessionsFields(records.mostGymSessions),
  });
}

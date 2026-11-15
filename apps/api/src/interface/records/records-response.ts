import { type RecordsResponse, recordsResponseSchema } from "@lifeos/contracts";
import { formatCalendarDate } from "../../domain/calendar/calendar-date.js";
import type {
  BestSleepRecord,
  LongestRunRecord,
  Records,
} from "../../domain/records/records.js";
import { quantityValue } from "../precision/response-precision.js";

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

export function toRecordsResponse(records: Records): RecordsResponse {
  return recordsResponseSchema.parse({
    longestRun: longestRunFields(records.longestRun),
    bestSleep: bestSleepFields(records.bestSleep),
    longestStreak: records.longestStreak,
  });
}

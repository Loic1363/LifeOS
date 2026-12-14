import { type RoadDayResponse, roadDayResponseSchema } from "@lifeos/contracts";
import type {
  RoadDay,
  RoadPeriods,
} from "../../application/road/get-road-day.js";
import { formatCalendarDate } from "../../domain/calendar/calendar-date.js";
import { formatIsoWeek } from "../../domain/calendar/iso-week.js";
import { formatMonth } from "../../domain/road/road-periods.js";

function periodsOf(periods: RoadPeriods) {
  return {
    week: {
      isoWeek: formatIsoWeek(periods.week.isoWeek),
      days: periods.week.days.map((day) => ({
        date: formatCalendarDate(day.date),
        distanceMeters: day.distanceMeters,
        durationSeconds: day.durationSeconds,
      })),
    },
    month: {
      month: formatMonth(periods.month.month),
      distanceMeters: periods.month.distanceMeters,
      durationSeconds: periods.month.durationSeconds,
    },
    year: periods.year,
  };
}

function answerOf(day: RoadDay): unknown {
  const date = formatCalendarDate(day.date);
  switch (day.state) {
    case "not_configured":
      return { state: day.state, date };
    case "unavailable":
      return { state: day.state, date, reason: day.failure };
    case "empty":
      return {
        state: day.state,
        date,
        source: day.source,
        ...periodsOf(day.periods),
      };
    case "ready":
      return {
        state: day.state,
        date,
        source: day.source,
        day: day.day,
        track: {
          lines: day.lines.map((line) =>
            line.map((point) => [point.latitude, point.longitude]),
          ),
        },
        stops: day.stops.map((stop) => ({
          name: stop.name,
          named: stop.named,
          arrivedAt: stop.arrivedAt.toISOString(),
          leftAt: stop.leftAt.toISOString(),
          latitude: stop.coordinates?.latitude ?? null,
          longitude: stop.coordinates?.longitude ?? null,
        })),
        cities: day.cities,
        ...periodsOf(day.periods),
      };
  }
}

export function toRoadDayResponse(day: RoadDay): RoadDayResponse {
  return roadDayResponseSchema.parse(answerOf(day));
}

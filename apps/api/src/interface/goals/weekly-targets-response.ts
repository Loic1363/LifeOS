import {
  type WeeklyTargetsResponse,
  weeklyTargetsResponseSchema,
} from "@lifeos/contracts";
import { formatCalendarDate } from "../../domain/calendar/calendar-date.js";
import { formatIsoWeek } from "../../domain/calendar/iso-week.js";
import type { WeeklyTargets } from "../../domain/goals/weekly-targets.js";
import { quantityValue } from "../precision/response-precision.js";

export function toWeeklyTargetsResponse(
  targets: WeeklyTargets,
): WeeklyTargetsResponse {
  return weeklyTargetsResponseSchema.parse({
    isoWeek: formatIsoWeek(targets.week),
    from: formatCalendarDate(targets.from),
    to: formatCalendarDate(targets.to),
    through: formatCalendarDate(targets.through),
    targets: targets.targets.map((target) => ({
      key: target.key,
      amount: quantityValue(target.amount),
      target: quantityValue(target.target),
    })),
    drinks: targets.drinks,
  });
}

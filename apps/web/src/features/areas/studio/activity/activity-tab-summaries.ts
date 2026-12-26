import type { Wording } from "../../../../style";
import type { TabBar } from "../../../../ui";
import {
  byDateOf,
  datesEndingOn,
  readSteps,
  readingsOn,
} from "../garmin-tabs/garmin-tab-days";
import type { ActivityTab, ActivityTabData } from "./activity-tabs";
import { currentWeekOf, goalOf, isAtGoal, kilometresOf } from "./running-view";
import {
  STEP_DAYS,
  STEP_REFERENCE,
  stepsTextOf,
  todayStepsOf,
} from "./steps-view";

export interface GarminTabSummary {
  readonly value: string;
  readonly unit: string;
  readonly bars: readonly TabBar[];
  readonly floor?: number | undefined;
}

const NO_VALUE = "–";

export function activityTabSummaryOf(
  tab: ActivityTab,
  data: ActivityTabData,
  wording: Wording,
): GarminTabSummary {
  const { formats, messages } = wording;
  const words = messages.studioActivityTabs.tabUnits;
  switch (tab) {
    case "steps": {
      const steps = todayStepsOf(data);
      return {
        value: steps === null ? NO_VALUE : stepsTextOf(steps, wording),
        unit: words.stepsToday,
        bars: readingsOn(
          byDateOf(data.days),
          datesEndingOn(data.today, STEP_DAYS),
          readSteps,
        ).map(({ date, value }) => ({
          key: date,
          value: value ?? 0,
          strong: value !== null && value >= STEP_REFERENCE,
        })),
      };
    }
    case "running": {
      const goal = goalOf(data);
      const kilometres = kilometresOf(currentWeekOf(data)?.distanceM ?? 0);
      return {
        value: formats.kilometresParts(kilometres).value,
        unit:
          goal === null
            ? words.kilometres
            : words.ofGoal(formats.formatKilometres(goal)),
        bars: data.weeks.map((week) => ({
          key: week.isoWeek,
          value: kilometresOf(week.distanceM),
          strong: isAtGoal(week, goal),
        })),
      };
    }
  }
}

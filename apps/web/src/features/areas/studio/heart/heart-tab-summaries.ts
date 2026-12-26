import { addDays } from "../../../../data";
import type { Wording } from "../../../../style";
import type { GarminTabSummary } from "../activity/activity-tab-summaries";
import {
  byDateOf,
  datesEndingOn,
  presentReadings,
  readResting,
  readStress,
  readingsOn,
  stressLevelOf,
} from "../garmin-tabs/garmin-tab-days";
import { BATTERY_DAYS, FULL_CHARGE, batteryOn } from "./body-battery-view";
import type { HeartTab, HeartTabData } from "./heart-tabs";
import { restingNowOf } from "./resting-view";
import { STRESS_DAYS, yesterdayOf, yesterdayStressOf } from "./stress-view";

const NO_VALUE = "–";
const MINI_DAYS = 30;
const RESTING_FLOOR_MARGIN = 3;

export function heartTabSummaryOf(
  tab: HeartTab,
  data: HeartTabData,
  wording: Wording,
): GarminTabSummary {
  const { formats, messages } = wording;
  const words = messages.studioHeartTabs.tabUnits;
  const byDate = byDateOf(data.days);
  switch (tab) {
    case "resting": {
      const { latest } = restingNowOf(data);
      const readings = readingsOn(
        byDate,
        datesEndingOn(data.today, MINI_DAYS),
        readResting,
      );
      const values = presentReadings(readings).map(({ value }) => value);
      return {
        value: latest === null ? NO_VALUE : formats.formatFigure(latest.value),
        unit: words.bpm,
        bars: readings.map(({ date, value }) => ({
          key: date,
          value: value ?? 0,
          strong: latest !== null && date === latest.date,
        })),
        floor:
          values.length === 0
            ? undefined
            : Math.max(0, Math.min(...values) - RESTING_FLOOR_MARGIN),
      };
    }
    case "stress": {
      const stress = yesterdayStressOf(data);
      return {
        value: stress === null ? NO_VALUE : String(stress),
        unit: words.yesterday,
        bars: readingsOn(
          byDate,
          datesEndingOn(yesterdayOf(data), STRESS_DAYS),
          readStress,
        ).map(({ date, value }) => ({
          key: date,
          value: value ?? 0,
          strong: value !== null && stressLevelOf(value) === "rest",
        })),
      };
    }
    case "body-battery": {
      const today = batteryOn(data, data.today);
      const yesterday = batteryOn(data, addDays(data.today, -1));
      return {
        value: today.high === null ? NO_VALUE : String(today.high),
        unit:
          yesterday.low === null
            ? words.high
            : words.lowYesterday(yesterday.low),
        bars: datesEndingOn(data.today, BATTERY_DAYS).map((date) => {
          const { high, low } = batteryOn(data, date);
          return {
            key: date,
            value: high ?? 0,
            low: high === null ? 0 : (low ?? 0),
            strong: high !== null && high >= FULL_CHARGE,
          };
        }),
      };
    }
  }
}

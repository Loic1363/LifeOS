import type { Wording } from "../../../../style";
import type { BarRole, TabBar } from "../../../../ui";
import { remainingKgOf, targetOf } from "../../body-view";
import { datesEndingOn } from "../garmin-tabs/garmin-tab-days";
import { NO_VALUE, changeValue, headlineTextOf, kgValue } from "./body-figures";
import type { BodyTab, BodyTabData } from "./body-tabs";
import { latestWeighInOf, trendOn, weighInsOf } from "./body-trend";
import { weekBarRoleOf, weekChangesOf } from "./plan-tab-view";
import {
  morningPairsOf,
  weekdayBarRoleOf,
  weekdayDifferencesOf,
} from "./patterns-view";

export const MINI_TREND_DAYS = 60;
const TREND_FLOOR_MARGIN_KG = 0.5;

export interface BodyTabSummary {
  readonly value: string;
  readonly unit: string;
  readonly bars: readonly TabBar[];
  readonly floor?: number | undefined;
  readonly centered: boolean;
}

function barOfRole(key: string, value: number | null, role: BarRole): TabBar {
  return { key, value: value ?? 0, strong: role === "accent", role };
}

export function bodyTabSummaryOf(
  tab: BodyTab,
  data: BodyTabData,
  wording: Wording,
): BodyTabSummary {
  const words = wording.messages.studioBodyTabs;
  switch (tab) {
    case "weight": {
      const weighIns = weighInsOf(data.weights);
      const latest = latestWeighInOf(weighIns, data.today);
      const trends = datesEndingOn(data.today, MINI_TREND_DAYS).map((date) => ({
        date,
        trend: trendOn(weighIns, date),
      }));
      const values = trends.flatMap(({ trend }) =>
        trend === null ? [] : [trend],
      );
      return {
        value: latest === null ? NO_VALUE : kgValue(latest.kg, wording),
        unit: words.tabUnits.kg,
        bars: trends.map(({ date, trend }) => ({
          key: date,
          value: trend ?? 0,
          strong: true,
          role: "accent",
        })),
        floor:
          values.length === 0
            ? undefined
            : Math.max(0, Math.min(...values) - TREND_FLOOR_MARGIN_KG),
        centered: false,
      };
    }
    case "plan": {
      const target = targetOf(data.plan);
      const remaining =
        target === null ? null : remainingKgOf(data.plan, target);
      return {
        value: remaining === null ? NO_VALUE : kgValue(remaining, wording),
        unit:
          data.plan.headline === null || data.plan.plan === null
            ? words.noPlan
            : headlineTextOf(data.plan.headline.code, wording),
        bars: weekChangesOf(data).map(({ monday, change }) =>
          barOfRole(monday, change, weekBarRoleOf(change, data.plan)),
        ),
        centered: true,
      };
    }
    case "patterns": {
      const pairs = morningPairsOf(data);
      const mean = pairs.afterDrinks.mean;
      return {
        value:
          !pairs.enough || mean === null
            ? NO_VALUE
            : changeValue(mean, wording),
        unit: pairs.enough
          ? words.tabUnits.afterDrinks
          : words.tabUnits.noPairs,
        bars: weekdayDifferencesOf(data).map(({ weekday, mean: difference }) =>
          barOfRole(String(weekday), difference, weekdayBarRoleOf(difference)),
        ),
        centered: true,
      };
    }
  }
}

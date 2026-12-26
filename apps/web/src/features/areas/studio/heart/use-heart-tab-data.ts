import { INSIGHT_HISTORY_DAYS } from "@lifeos/contracts";
import { useMemo } from "react";
import { daysEndingOn, useDefaultDay, useGarminDays } from "../../../../data";
import type { GarminTabLoad } from "../activity/use-activity-tab-data";
import type { HeartTabData } from "./heart-tabs";

export function useHeartTabData(): GarminTabLoad<HeartTabData> {
  const defaultDay = useDefaultDay();
  const today = defaultDay.data?.date;
  const days = useGarminDays(
    today === undefined ? undefined : daysEndingOn(today, INSIGHT_HISTORY_DAYS),
  );
  const loaded = days.data?.days;
  const data = useMemo(
    (): HeartTabData | undefined =>
      today === undefined || loaded === undefined
        ? undefined
        : { today, days: loaded },
    [today, loaded],
  );
  return {
    today,
    data,
    recorded:
      data?.days.some(
        (day) =>
          day.restingHeartRate !== null ||
          day.averageStress !== null ||
          day.bodyBatteryHighest !== null,
      ) === true,
    queries: [defaultDay, days],
  };
}

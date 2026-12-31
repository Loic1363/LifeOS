import {
  STATISTICS_AREA_OF_SERIES,
  type StatisticsSeriesKey,
} from "@lifeos/contracts";
import { seriesToneColor, type SeriesTone } from "../../../style";

export function seriesToneOf(key: StatisticsSeriesKey): SeriesTone {
  return STATISTICS_AREA_OF_SERIES[key];
}

export function seriesColorOf(key: StatisticsSeriesKey): string {
  return seriesToneColor(seriesToneOf(key));
}

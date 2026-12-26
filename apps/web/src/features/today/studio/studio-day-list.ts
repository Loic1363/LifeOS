import type { CalendarDateText } from "@lifeos/contracts";
import type { Wording } from "../../../style";
import {
  atlasDayList,
  isShownInAtlas,
  type AtlasDayListView,
} from "../atlas/atlas-day-list";
import type { DayList } from "../day-list";
import type { DayLine } from "../day-list-model";

export const PROMPTS_KEPT_ON_STUDIO_TODAY: ReadonlySet<string> = new Set([
  "drinks",
  "scores",
]);

export function isShownOnStudioToday(line: DayLine): boolean {
  return (
    isShownInAtlas(line) ||
    (PROMPTS_KEPT_ON_STUDIO_TODAY.has(line.key) && line.action?.kind === "log")
  );
}

export function studioDayList(
  list: DayList,
  day: CalendarDateText,
  today: CalendarDateText | undefined,
  wording: Wording,
): AtlasDayListView {
  const view = atlasDayList(list, day, wording, isShownOnStudioToday);
  return day === today
    ? { ...view, heading: wording.messages.studioToday.list.heading }
    : view;
}

export function isRoutineLine(line: DayLine): boolean {
  return line.action?.kind === "occurrence";
}

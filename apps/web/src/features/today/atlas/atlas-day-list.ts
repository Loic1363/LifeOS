import type { CalendarDateText } from "@lifeos/contracts";
import { isoWeekdayOf } from "../../../data";
import { formatPlanWeekday } from "../../../style";
import type { DayList } from "../day-list";
import { GYM_WEEK_KEY, RUNNING_WEEK_KEY } from "../day-list-goals";
import type { DayLine, DayListGroup } from "../day-list-model";

export const TO_DO = "To do";
export const TO_WATCH = "To watch";
export const CLOSED = "Closed";
export const NOTHING_TO_DO = "nothing to do";
export const PLAN_A_ROUTINE = "Plan a routine";

export type AtlasGroupKey = "todo" | "watch" | "closed";

export type AtlasLineLayout = "aligned" | "stacked" | "folded";

export interface AtlasDayGroup {
  readonly key: AtlasGroupKey;
  readonly title: string;
  readonly lines: readonly DayLine[];
}

export interface AtlasDayListView {
  readonly heading: string;
  readonly counts: string;
  readonly groups: readonly AtlasDayGroup[];
  readonly emptyNote: string | null;
}

export const SHOWN_ELSEWHERE: ReadonlySet<string> = new Set([
  "drinks",
  "scores",
  "gym",
  "learning",
  GYM_WEEK_KEY,
  RUNNING_WEEK_KEY,
]);

const GROUP_OF_TONE: Readonly<Record<DayListGroup["key"], AtlasGroupKey>> = {
  todo: "todo",
  watch: "watch",
  done: "closed",
};

const TITLES: Readonly<Record<AtlasGroupKey, string>> = {
  todo: TO_DO,
  watch: TO_WATCH,
  closed: CLOSED,
};

export function isShownElsewhere(line: DayLine): boolean {
  return SHOWN_ELSEWHERE.has(line.key);
}

function countOf(group: AtlasDayGroup | undefined): number {
  return (group?.lines ?? []).filter((line) => line.uncounted !== true).length;
}

export function countsText(groups: readonly AtlasDayGroup[]): string {
  const find = (key: AtlasGroupKey) =>
    groups.find((group) => group.key === key);
  const todo = countOf(find("todo"));
  const watch = countOf(find("watch"));
  const closed = countOf(find("closed"));
  return [
    todo === 0 ? NOTHING_TO_DO : `${String(todo)} to do`,
    ...(watch === 0 ? [] : [`${String(watch)} to watch`]),
    ...(closed === 0 ? [] : [`${String(closed)} closed`]),
  ].join(", ");
}

export function weekdayName(day: CalendarDateText): string {
  return formatPlanWeekday(isoWeekdayOf(day));
}

export function atlasDayList(
  list: DayList,
  day: CalendarDateText,
): AtlasDayListView {
  const groups = list.groups.flatMap((group): readonly AtlasDayGroup[] => {
    const lines = group.lines.filter((line) => !isShownElsewhere(line));
    const key = GROUP_OF_TONE[group.key];
    return lines.length === 0 ? [] : [{ key, title: TITLES[key], lines }];
  });
  return {
    heading: weekdayName(day),
    counts: countsText(groups),
    groups,
    emptyNote: groups.length === 0 ? list.emptyNote : null,
  };
}

export function detailOf(line: DayLine): string {
  return line.context === undefined
    ? line.value
    : `${line.value}, ${line.context}`;
}

export function atlasLineLayoutAt(
  width: number,
  limits: {
    readonly groupedListAligned: number;
    readonly atlasListCompact: number;
  },
): AtlasLineLayout {
  if (width === 0 || width >= limits.groupedListAligned) {
    return "aligned";
  }
  return width >= limits.atlasListCompact ? "stacked" : "folded";
}

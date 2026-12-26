import type { CalendarDateText } from "@lifeos/contracts";
import { isoWeekdayOf } from "../../../data";
import { formatCapitalized, type Wording } from "../../../style";
import type { DayList } from "../day-list";
import { GYM_WEEK_KEY, RUNNING_WEEK_KEY } from "../day-list-goals";
import type { DayLine, DayListGroup } from "../day-list-model";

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

export function isShownElsewhere(line: DayLine): boolean {
  return SHOWN_ELSEWHERE.has(line.key);
}

function countOf(group: AtlasDayGroup | undefined): number {
  return (group?.lines ?? []).filter((line) => line.uncounted !== true).length;
}

export function countsText(
  groups: readonly AtlasDayGroup[],
  wording: Wording,
): string {
  const words = wording.messages.today.list;
  const find = (key: AtlasGroupKey) =>
    groups.find((group) => group.key === key);
  const todo = countOf(find("todo"));
  const watch = countOf(find("watch"));
  const closed = countOf(find("closed"));
  return [
    todo === 0 ? words.nothingToDo : words.toDoCount(todo),
    ...(watch === 0 ? [] : [words.toWatchCount(watch)]),
    ...(closed === 0 ? [] : [words.closedCount(closed)]),
  ].join(", ");
}

export function weekdayName(day: CalendarDateText, wording: Wording): string {
  const { formatPlanWeekday } = wording.formats;
  return formatCapitalized(formatPlanWeekday(isoWeekdayOf(day)));
}

export function isShownInAtlas(line: DayLine): boolean {
  return !isShownElsewhere(line);
}

export function atlasDayList(
  list: DayList,
  day: CalendarDateText,
  wording: Wording,
  isShown: (line: DayLine) => boolean = isShownInAtlas,
): AtlasDayListView {
  const words = wording.messages.today.list;
  const titles: Readonly<Record<AtlasGroupKey, string>> = {
    todo: words.toDo,
    watch: words.toWatch,
    closed: words.closed,
  };
  const groups = list.groups.flatMap((group): readonly AtlasDayGroup[] => {
    const lines = group.lines.filter(isShown);
    const key = GROUP_OF_TONE[group.key];
    return lines.length === 0 ? [] : [{ key, title: titles[key], lines }];
  });
  return {
    heading: weekdayName(day, wording),
    counts: countsText(groups, wording),
    groups,
    emptyNote: groups.length === 0 ? list.emptyNote : null,
  };
}

export function detailOf(line: DayLine, wording: Wording): string {
  const words = wording.messages.today.list;
  return line.context === undefined
    ? line.value
    : `${line.value}${words.contextSeparator}${line.context}`;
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

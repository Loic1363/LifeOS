import type { CalendarDateText, RecordsResponse } from "@lifeos/contracts";
import type { Wording } from "../../../style";
import type { HighlightItem, HighlightsFit } from "../../../ui";
import { recordDate, recordHighlights } from "../milestone";
import type { HeroSpan } from "./source-hero";

export const ONE_COLUMN_RECORDS = 2;

export const WEAKEST_RECORDS_SHOWN = {
  gymSessionsInBestWeek: 3,
  bestRunningWeekM: 5000,
} as const;

interface DatedHighlight {
  readonly date: CalendarDateText;
  readonly item: HighlightItem;
}

export interface SourceRecords {
  readonly highlights: readonly HighlightItem[];
  readonly fit: HighlightsFit;
}

function shared(
  records: RecordsResponse,
  today: CalendarDateText | undefined,
  wording: Wording,
): readonly DatedHighlight[] {
  const titles = wording.messages.today.milestone.shortTitles;
  const highlights = recordHighlights(records, today, wording);
  const dated: readonly [string, CalendarDateText | undefined][] = [
    ["longest-run", records.longestRun?.date],
    ["best-sleep", records.bestSleep?.date],
  ];
  return dated.flatMap(([key, date]) => {
    const item = highlights.find((highlight) => highlight.key === key);
    return item === undefined || date === undefined
      ? []
      : [
          {
            date,
            item:
              key === "best-sleep"
                ? { ...item, title: titles.bestSleep }
                : item,
          },
        ];
  });
}

function added(
  records: RecordsResponse,
  today: CalendarDateText | undefined,
  wording: Wording,
): readonly DatedHighlight[] {
  const { formatDistance, formatWeight, stepsParts } = wording.formats;
  const titles = wording.messages.today.milestone.shortTitles;
  const { lowestWeight, mostSteps, bestRunningWeek, mostGymSessions } = records;
  const candidates: readonly (DatedHighlight | null)[] = [
    lowestWeight === null || lowestWeight.date === today
      ? null
      : {
          date: lowestWeight.date,
          item: {
            key: "lowest-weight",
            marker: "body",
            title: titles.lowestWeight,
            value: formatWeight(lowestWeight.weightKg),
            detail: recordDate(lowestWeight.date, today, wording),
          },
        },
    mostSteps === null
      ? null
      : {
          date: mostSteps.date,
          item: {
            key: "most-steps",
            marker: "activity",
            title: titles.mostSteps,
            value: stepsParts(mostSteps.steps).value,
            detail: recordDate(mostSteps.date, today, wording),
          },
        },
    bestRunningWeek === null ||
    bestRunningWeek.distanceM < WEAKEST_RECORDS_SHOWN.bestRunningWeekM
      ? null
      : {
          date: bestRunningWeek.date,
          item: {
            key: "best-running-week",
            marker: "activity",
            title: titles.bestRunningWeek,
            value: formatDistance(bestRunningWeek.distanceM),
            detail: recordDate(bestRunningWeek.date, today, wording),
          },
        },
    mostGymSessions === null ||
    mostGymSessions.sessions < WEAKEST_RECORDS_SHOWN.gymSessionsInBestWeek
      ? null
      : {
          date: mostGymSessions.date,
          item: {
            key: "most-gym-sessions",
            marker: "gym",
            title: titles.mostGymSessions,
            value: String(mostGymSessions.sessions),
            detail: recordDate(mostGymSessions.date, today, wording),
          },
        },
  ];
  return candidates.flatMap((candidate) =>
    candidate === null ? [] : [candidate],
  );
}

export function sourceRecordHighlights(
  records: RecordsResponse | undefined,
  today: CalendarDateText | undefined,
  wording: Wording,
): readonly HighlightItem[] {
  if (records === undefined) {
    return [];
  }
  return [...shared(records, today, wording), ...added(records, today, wording)]
    .map((entry, order) => ({ ...entry, order }))
    .sort((left, right) =>
      left.date === right.date
        ? left.order - right.order
        : right.date.localeCompare(left.date),
    )
    .map((entry) => entry.item);
}

export function sourceRecords(
  records: RecordsResponse | undefined,
  today: CalendarDateText | undefined,
  span: HeroSpan,
  wording: Wording,
): SourceRecords {
  const highlights = sourceRecordHighlights(records, today, wording);
  return span === "wide"
    ? { highlights, fit: "space" }
    : { highlights: highlights.slice(0, ONE_COLUMN_RECORDS), fit: "all" };
}

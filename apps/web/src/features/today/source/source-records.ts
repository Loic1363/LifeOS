import type { CalendarDateText, RecordsResponse } from "@lifeos/contracts";
import { formatDistance, formatWeight, stepsParts } from "../../../style";
import type { HighlightItem, HighlightsFit } from "../../../ui";
import { recordDate, recordHighlights } from "../milestone";
import type { HeroSpan } from "./source-hero";

export const ONE_COLUMN_RECORDS = 2;

export const WEAKEST_RECORDS_SHOWN = {
  gymSessionsInBestWeek: 3,
  bestRunningWeekM: 5000,
} as const;

export const RECORD_TITLES = {
  bestSleep: "Best sleep, 30 nights",
  lowestWeight: "Lowest weight",
  mostSteps: "Most steps in a day",
  bestRunningWeek: "Best running week",
  mostGymSessions: "Gym sessions, best week",
} as const;

const SHORTER_TITLES: Readonly<Record<string, string>> = {
  "best-sleep": RECORD_TITLES.bestSleep,
};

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
): readonly DatedHighlight[] {
  const highlights = recordHighlights(records, today);
  const dated: readonly [string, CalendarDateText | undefined][] = [
    ["longest-run", records.longestRun?.date],
    ["best-sleep", records.bestSleep?.date],
  ];
  return dated.flatMap(([key, date]) => {
    const item = highlights.find((highlight) => highlight.key === key);
    return item === undefined || date === undefined
      ? []
      : [{ date, item: { ...item, title: SHORTER_TITLES[key] ?? item.title } }];
  });
}

function added(
  records: RecordsResponse,
  today: CalendarDateText | undefined,
): readonly DatedHighlight[] {
  const { lowestWeight, mostSteps, bestRunningWeek, mostGymSessions } = records;
  const candidates: readonly (DatedHighlight | null)[] = [
    lowestWeight === null || lowestWeight.date === today
      ? null
      : {
          date: lowestWeight.date,
          item: {
            key: "lowest-weight",
            marker: "body",
            title: RECORD_TITLES.lowestWeight,
            value: formatWeight(lowestWeight.weightKg),
            detail: recordDate(lowestWeight.date, today),
          },
        },
    mostSteps === null
      ? null
      : {
          date: mostSteps.date,
          item: {
            key: "most-steps",
            marker: "activity",
            title: RECORD_TITLES.mostSteps,
            value: stepsParts(mostSteps.steps).value,
            detail: recordDate(mostSteps.date, today),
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
            title: RECORD_TITLES.bestRunningWeek,
            value: formatDistance(bestRunningWeek.distanceM),
            detail: recordDate(bestRunningWeek.date, today),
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
            title: RECORD_TITLES.mostGymSessions,
            value: String(mostGymSessions.sessions),
            detail: recordDate(mostGymSessions.date, today),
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
): readonly HighlightItem[] {
  if (records === undefined) {
    return [];
  }
  return [...shared(records, today), ...added(records, today)]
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
): SourceRecords {
  const highlights = sourceRecordHighlights(records, today);
  return span === "wide"
    ? { highlights, fit: "space" }
    : { highlights: highlights.slice(0, ONE_COLUMN_RECORDS), fit: "all" };
}

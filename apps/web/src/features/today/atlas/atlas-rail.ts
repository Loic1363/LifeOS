import type { CalendarDateText, RecordsResponse } from "@lifeos/contracts";
import type { HighlightItem } from "../../../ui";
import { NO_VALUE } from "../day-kpis";
import {
  ONE_COLUMN_RECORDS,
  sourceRecordHighlights,
} from "../source/source-records";
import type { AtlasFrameSpan } from "./atlas-frame";

export const RECORDS_LABEL = "Records";
export const NO_RECORD = "No record yet";
export const MOST_RECORDS_SHOWN = 6;

export type AtlasRecords =
  | { readonly state: "listed"; readonly items: readonly HighlightItem[] }
  | { readonly state: "empty"; readonly message: string };

export function atlasRecords(
  records: RecordsResponse | undefined,
  today: CalendarDateText | undefined,
  span: AtlasFrameSpan,
): AtlasRecords {
  if (records === undefined) {
    return { state: "empty", message: NO_VALUE };
  }
  const items = sourceRecordHighlights(records, today).slice(
    0,
    span === "split" ? MOST_RECORDS_SHOWN : ONE_COLUMN_RECORDS,
  );
  return items.length === 0
    ? { state: "empty", message: NO_RECORD }
    : { state: "listed", items };
}

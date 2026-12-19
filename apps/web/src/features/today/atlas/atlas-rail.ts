import type { CalendarDateText, RecordsResponse } from "@lifeos/contracts";
import type { HighlightItem } from "../../../ui";
import { NO_VALUE } from "../day-kpis";
import {
  ONE_COLUMN_RECORDS,
  sourceRecordHighlights,
} from "../source/source-records";
import type { AtlasFrameSpan } from "./atlas-frame";
import type { Wording } from "../../../style";

export const MOST_RECORDS_SHOWN = 6;

export type AtlasRecords =
  | { readonly state: "listed"; readonly items: readonly HighlightItem[] }
  | { readonly state: "empty"; readonly message: string };

export function atlasRecords(
  records: RecordsResponse | undefined,
  today: CalendarDateText | undefined,
  span: AtlasFrameSpan,
  wording: Wording,
): AtlasRecords {
  const words = wording.messages.today.milestone;
  if (records === undefined) {
    return { state: "empty", message: NO_VALUE };
  }
  const items = sourceRecordHighlights(records, today, wording).slice(
    0,
    span === "split" ? MOST_RECORDS_SHOWN : ONE_COLUMN_RECORDS,
  );
  return items.length === 0
    ? { state: "empty", message: words.noRecord }
    : { state: "listed", items };
}

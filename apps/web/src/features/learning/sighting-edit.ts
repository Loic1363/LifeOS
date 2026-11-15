import type {
  CalendarDateText,
  Sighting,
  SightingUpdateInput,
} from "@lifeos/contracts";

export interface SightingEditDraft {
  readonly day: CalendarDateText;
  readonly line: string;
  readonly contextNote: string;
  readonly page: string;
}

function textOrNull(text: string): string | null {
  const trimmed = text.trim();
  return trimmed === "" ? null : trimmed;
}

export function draftOfSighting(sighting: Sighting): SightingEditDraft {
  const { place } = sighting;
  return {
    day: sighting.day,
    line: sighting.line ?? "",
    contextNote: sighting.contextNote ?? "",
    page:
      place.kind === "book" && place.page !== null ? String(place.page) : "",
  };
}

export function sightingUpdateOf(
  sighting: Sighting,
  draft: SightingEditDraft,
): SightingUpdateInput {
  const page = draft.page.trim();
  return {
    day: draft.day,
    line: textOrNull(draft.line),
    contextNote: textOrNull(draft.contextNote),
    page: sighting.place.kind === "book" && page !== "" ? Number(page) : null,
  };
}

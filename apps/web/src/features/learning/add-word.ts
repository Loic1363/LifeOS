import {
  BOOK_PAGE_COUNT_MAX,
  type CalendarDateText,
  type LookupSense,
  type PartOfSpeech,
  type Sense,
  type SenseInput,
  type SenseSource,
  type SenseUpdateInput,
  type SightingInput,
  type WordDetail,
} from "@lifeos/contracts";
import type { Wording } from "../../style";

export type WordPlace =
  | {
      readonly kind: "episode";
      readonly episodeId: number;
      readonly title: string;
    }
  | { readonly kind: "book"; readonly bookId: number; readonly title: string }
  | {
      readonly kind: "video";
      readonly videoId: number;
      readonly title: string;
    };

export interface SenseDraft {
  readonly partOfSpeech: PartOfSpeech;
  readonly definition: string;
  readonly translation: string;
  readonly example: string;
  readonly ownNote: string;
  readonly source: SenseSource;
}

export interface SightingDraft {
  readonly page: string;
  readonly day: CalendarDateText | undefined;
  readonly line: string;
  readonly contextNote: string;
}

export const DICTIONARY_PREVIEW_LENGTH = 6;

const PAGE_TEXT = /^[1-9]\d{0,4}$/;

function textOrNull(text: string): string | null {
  const trimmed = text.trim();
  return trimmed === "" ? null : trimmed;
}

export function draftOfLookupSense(sense: LookupSense): SenseDraft {
  return {
    partOfSpeech: sense.partOfSpeech,
    definition: sense.definition,
    translation: sense.translation ?? "",
    example: sense.example ?? "",
    ownNote: "",
    source: "dictionary",
  };
}

export function ownDraftFor(
  term: string,
  suggestion: string | null,
): SenseDraft {
  return {
    partOfSpeech: term.trim().includes(" ") ? "phrase" : "noun",
    definition: "",
    translation: suggestion ?? "",
    example: "",
    ownNote: "",
    source: "own",
  };
}

export function draftOfSense(sense: Sense): SenseDraft {
  return {
    partOfSpeech: sense.partOfSpeech,
    definition: sense.definition ?? "",
    translation: sense.translation ?? "",
    example: sense.example ?? "",
    ownNote: sense.ownNote ?? "",
    source: sense.source,
  };
}

export function draftProblem(
  draft: SenseDraft,
  wording: Wording,
): string | null {
  const words = wording.messages.entry.words;
  return textOrNull(draft.translation) === null &&
    textOrNull(draft.ownNote) === null
    ? words.meaningMissing
    : null;
}

export function senseUpdateOf(draft: SenseDraft): SenseUpdateInput {
  return {
    partOfSpeech: draft.partOfSpeech,
    definition: textOrNull(draft.definition),
    translation: textOrNull(draft.translation),
    example: textOrNull(draft.example),
    ownNote: textOrNull(draft.ownNote),
  };
}

export function senseInputOf(draft: SenseDraft): SenseInput {
  return { ...senseUpdateOf(draft), source: draft.source };
}

export function isPageText(text: string): boolean {
  return text === "" || PAGE_TEXT.test(text);
}

export function pageProblem(
  place: Pick<WordPlace, "kind">,
  page: string,
  wording: Wording,
): string | null {
  const words = wording.messages.entry.words;
  if (place.kind !== "book" || page.trim() === "") {
    return null;
  }
  return PAGE_TEXT.test(page.trim()) &&
    Number(page.trim()) <= BOOK_PAGE_COUNT_MAX
    ? null
    : words.pageInvalid(BOOK_PAGE_COUNT_MAX);
}

function placeInputOf(place: WordPlace, page: string): SightingInput["place"] {
  if (place.kind === "episode") {
    return { kind: "episode", episodeId: place.episodeId };
  }
  if (place.kind === "video") {
    return { kind: "video", videoId: place.videoId };
  }
  return {
    kind: "book",
    bookId: place.bookId,
    page: page.trim() === "" ? null : Number(page.trim()),
  };
}

export function sightingInputOf(
  place: WordPlace,
  draft: SightingDraft,
): SightingInput {
  return {
    place: placeInputOf(place, draft.page),
    ...(draft.day === undefined ? {} : { day: draft.day }),
    line: textOrNull(draft.line),
    contextNote: textOrNull(draft.contextNote),
  };
}

export function sensesNotStored(
  offered: readonly LookupSense[],
  word: WordDetail | null,
): readonly LookupSense[] {
  const stored = new Set(
    (word?.senses ?? []).flatMap((sense) =>
      sense.definition === null ? [] : [sense.definition],
    ),
  );
  return offered.filter((sense) => !stored.has(sense.definition));
}

export function isAnotherForm(typed: string, headword: string): boolean {
  return typed.trim().toLowerCase() !== headword.trim().toLowerCase();
}

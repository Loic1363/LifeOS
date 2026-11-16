import {
  OUTINGS_PER_DAY_MAX,
  OUTING_PEOPLE_MAX,
  PERSON_NAME_MAX_LENGTH,
  type Outing,
  type OutingInput,
} from "@lifeos/contracts";
import {
  formatOutingDetail,
  formatOutingsSummary,
  formatPeopleList,
} from "../../style";
import { foldName, namesOf } from "../../ui";

export interface OutingDraft {
  readonly key: number;
  readonly description: string;
  readonly savedDescription: string;
  readonly start: string;
  readonly end: string;
  readonly people: string;
  readonly completedPeople: string;
}

export interface SentOutings {
  readonly outings: readonly OutingInput[];
  readonly outingKeys: readonly number[];
}

export const DESCRIPTION_NEEDED = "Add a description to save the outing";
export const START_NEEDED = "Add a start time to save the end";
export const SAME_AS_START = "Must differ from the start";
export const SAME_AS_END = "Must differ from the end";
export const TOO_MANY_PEOPLE = `At most ${String(OUTING_PEOPLE_MAX)} people on an outing`;
export const NAME_TOO_LONG = `A name has at most ${String(PERSON_NAME_MAX_LENGTH)} characters`;
export const NEW_OUTING_TITLE = "New outing";

export function outingDraftsOf(outings: readonly Outing[]): OutingDraft[] {
  return outings.map((outing, index) => ({
    key: index,
    description: outing.description,
    savedDescription: outing.description,
    start: outing.start ?? "",
    end: outing.end ?? "",
    people: formatPeopleList(outing.people),
    completedPeople: formatPeopleList(outing.people),
  }));
}

export function canAddOuting(outings: readonly OutingDraft[]): boolean {
  return outings.length < OUTINGS_PER_DAY_MAX;
}

export function newOuting(outings: readonly OutingDraft[]): OutingDraft {
  const highestKey = outings.reduce(
    (highest, outing) => Math.max(highest, outing.key),
    -1,
  );
  return {
    key: highestKey + 1,
    description: "",
    savedDescription: "",
    start: "",
    end: "",
    people: "",
    completedPeople: "",
  };
}

export function withPeopleTyped(
  outing: OutingDraft,
  people: string,
  completedNames?: string,
): OutingDraft {
  return {
    ...outing,
    people,
    completedPeople: completedNames ?? outing.completedPeople,
  };
}

export function describedAs(
  outing: OutingDraft,
  description: string,
): OutingDraft {
  return {
    ...outing,
    description,
    savedDescription:
      description.trim() === "" ? outing.savedDescription : description,
  };
}

function sentDescription(outing: OutingDraft): string {
  return outing.description.trim() === ""
    ? outing.savedDescription
    : outing.description;
}

function isSent(outing: OutingDraft): boolean {
  return sentDescription(outing).trim() !== "";
}

export function isBlankOuting(outing: OutingDraft): boolean {
  return (
    !isSent(outing) &&
    outing.start === "" &&
    outing.end === "" &&
    outing.people.trim() === ""
  );
}

export function isOutingHeldBack(outing: OutingDraft): boolean {
  return outing.description.trim() === "";
}

export function isEndHeldBack(outing: OutingDraft): boolean {
  return outing.end !== "" && outing.start === "";
}

export function outingEndsNextDay(outing: OutingDraft): boolean {
  return outing.start !== "" && outing.end !== "" && outing.end < outing.start;
}

export function peopleIssue(outing: OutingDraft): string | undefined {
  const names = namesOf(outing.people);
  if (names.some((name) => name.length > PERSON_NAME_MAX_LENGTH)) {
    return NAME_TOO_LONG;
  }
  return names.length > OUTING_PEOPLE_MAX ? TOO_MANY_PEOPLE : undefined;
}

function sentPeople(outing: OutingDraft): string[] {
  return namesOf(outing.completedPeople)
    .filter((name) => name.length <= PERSON_NAME_MAX_LENGTH)
    .slice(0, OUTING_PEOPLE_MAX);
}

export function withOuting(
  outings: readonly OutingDraft[],
  changed: OutingDraft,
): readonly OutingDraft[] {
  return outings.map((outing) =>
    outing.key === changed.key ? changed : outing,
  );
}

export function withoutOuting(
  outings: readonly OutingDraft[],
  key: number,
): readonly OutingDraft[] {
  return outings.filter((outing) => outing.key !== key);
}

export function toSentOutings(outings: readonly OutingDraft[]): SentOutings {
  const kept = outings.filter(isSent);
  return {
    outings: kept.map((outing) => ({
      description: sentDescription(outing),
      start: outing.start === "" ? null : outing.start,
      end: outing.end === "" || isEndHeldBack(outing) ? null : outing.end,
      people: sentPeople(outing),
    })),
    outingKeys: kept.map((outing) => outing.key),
  };
}

export function peopleOf(outings: readonly OutingDraft[]): readonly string[] {
  const seen = new Set<string>();
  return outings
    .filter(isSent)
    .flatMap(sentPeople)
    .filter((name) => {
      const folded = foldName(name);
      if (seen.has(folded)) {
        return false;
      }
      seen.add(folded);
      return true;
    });
}

export function outingsSummary(outings: readonly OutingDraft[]): string {
  return formatOutingsSummary(outings.filter(isSent).length, peopleOf(outings));
}

export function outingTitle(outing: OutingDraft): string {
  const description = outing.description.trim();
  return description === "" ? NEW_OUTING_TITLE : description;
}

export function outingDetail(outing: OutingDraft): string | null {
  return formatOutingDetail({
    description: outing.description,
    start: outing.start === "" ? null : outing.start,
    end: outing.end === "" || isEndHeldBack(outing) ? null : outing.end,
    endsNextDay: outingEndsNextDay(outing),
    people: namesOf(outing.completedPeople),
  });
}

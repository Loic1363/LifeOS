import type { DaySummary, PersonSeen } from "@lifeos/contracts";
import { toLocalDate } from "../../data";
import { formatDate, formatOutingDetail, formatPersonSeen } from "../../style";
import type { RecordListItem } from "../../ui";

export const SOCIAL_DAYS = 90;
export const PEOPLE_SEEN_DAYS = 30;

export interface PersonSeenRow {
  readonly key: string;
  readonly text: string;
}

export function outingRows(
  days: readonly DaySummary[],
): readonly RecordListItem[] {
  return [...days]
    .sort((left, right) => right.date.localeCompare(left.date))
    .flatMap((day) =>
      day.outings.map((outing, index) => {
        const detail = formatOutingDetail(outing);
        return {
          key: `${day.date}-${String(index)}`,
          lead: formatDate(toLocalDate(day.date)),
          title: outing.description,
          ...(detail === null ? {} : { detail }),
        };
      }),
    );
}

export function peopleSeenRows(
  people: readonly PersonSeen[],
): readonly PersonSeenRow[] {
  return people.map((person) => ({
    key: person.name,
    text: formatPersonSeen(person.name, person.outings),
  }));
}
